"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { trackCtaEvent } from "@/lib/admin-ops/track-client";
import {
  clearMySituations,
  getServerMySituations,
  readMySituations,
  subscribeMySituations,
  toggleMySituation,
} from "@/lib/my-situation/memory";
import { setPageSituations } from "@/lib/my-situation/page";
import { MY_SITUATIONS, situationsOfColumn, situationsOfRow, situationsOfSentence, type MySituationId } from "@/lib/my-situation/options";
import { BODY_SKIP, bodyBlocks, readBlock, reducedMotion, revealInPanel, sentenceRange, unwrap } from "@/lib/readability/body-dom";
import { splitSentences } from "@/lib/readability/key-lines";

/**
 * 내 상황 고르기(2026-12-25 A① + B④) — 고르면 본문의 조건 문장("미성년 상속인이 있는 경우…")과 표의 행이 그분 것만 진해진다.
 *
 * - 이 글에 실제로 그 상황을 말하는 문장·표 줄이 있는 것만 칩으로 보인다. 하나도 없으면 칸 자체가 나오지 않는다.
 * - 맞는 조건 문장은 붓펜 밑줄이 굵어지고, 다른 상황의 조건 문장은 글자색이 한 단계 옅어진다(투명도가 아니라 색 — 읽을 수 있는 대비 유지).
 *   놓치면 불이익이 있는 붉은 밑줄 문장과, 어느 상황인지 가릴 수 없는 조건 문장은 옅게 하지 않는다.
 * - 고른 것이 이 글에 하나도 없으면 아무것도 옅게 하지 않는다. 고른 것은 다른 글로 옮겨도 이어진다(my-situation/memory).
 * - 표는 줄 이름이 맞으면 그 줄을, 칸 제목이 맞으면 그 세로 칸을 형광펜처럼 칠하고, 옆으로 미는 표는 그 칸이 보이게 처음 위치를 맞춘다.
 *
 * 문장 감싸기는 핵심 밑줄(280ms) 뒤, 내 기준 날짜 표시(650ms, 글자 위치를 기억한다) 앞에 끝낸다.
 */

const WAIT = 420;
const MAX_CHIPS = 6;

type Target = { el: HTMLElement; ids: MySituationId[]; kind: "line" | "row"; keep: boolean };
type Found = { host: HTMLElement; targets: Target[]; chips: { id: MySituationId; label: string; count: number }[] };

/** 칸을 끼워 넣어도 배치가 깨지지 않는 자리 — 세로로 쌓이는 부모가 나올 때까지 올라간다 */
function flowAnchor(heading: HTMLElement, root: HTMLElement): HTMLElement {
  let el: HTMLElement = heading.closest<HTMLElement>("section") ?? heading;
  if (!root.contains(el)) el = heading;
  while (el.parentElement && el.parentElement !== root) {
    const style = getComputedStyle(el.parentElement);
    const stacked =
      style.display === "block" ||
      (style.display === "flex" && style.flexDirection === "column") ||
      (style.display === "grid" && style.gridTemplateColumns.split(" ").length < 2);
    if (stacked && el.parentElement.tagName !== "HEADER") break;
    el = el.parentElement;
  }
  return el;
}

/** 화면 아래쪽에 있는 첫 소제목 앞 — 이미 보고 있는 글이 밀리지 않게 */
function findSpot(root: HTMLElement): HTMLElement | null {
  const heads = [...root.querySelectorAll<HTMLElement>("h2")].filter(
    (h) => h.offsetParent !== null && !h.closest("aside, nav, dialog, footer, header.readability-hero, .case-file, .key-recap, details"),
  );
  const head = heads.find((h) => flowAnchor(h, root).getBoundingClientRect().top > window.innerHeight) ?? null;
  return head ? flowAnchor(head, root) : null;
}

function collect(root: HTMLElement): { targets: Target[]; wrapped: HTMLElement[] } {
  const targets: Target[] = [];
  const wrapped: HTMLElement[] = [];
  for (const block of bodyBlocks(root)) {
    const data = readBlock(block);
    const own: Target[] = [];
    // 뒤 문장부터 감싸야 앞 문장의 글자 위치가 그대로 남는다
    for (const sentence of splitSentences(data.text).reverse()) {
      const ids = situationsOfSentence(sentence.text);
      if (!ids.length) continue;
      const range = sentenceRange(data.pieces, sentence);
      if (!range) continue;
      const keyLine = range.startContainer.parentElement?.closest<HTMLElement>(".key-line");
      if (keyLine) {
        own.push({ el: keyLine, ids, kind: "line", keep: keyLine.dataset.kind === "risk" });
        continue;
      }
      const span = document.createElement("span");
      span.className = "cond-line";
      try {
        range.surroundContents(span);
      } catch {
        continue;
      }
      wrapped.push(span);
      own.push({ el: span, ids, kind: "line", keep: false });
    }
    targets.push(...own.reverse());
  }

  const outside = BODY_SKIP.replace("table, ", "");
  for (const table of root.querySelectorAll<HTMLTableElement>("table")) {
    if (table.closest(outside) || table.offsetParent === null) continue;
    const rows = [...table.rows];
    const head = table.tHead?.rows[0] ?? null;
    for (const row of rows) {
      if (row.parentElement?.tagName === "THEAD" || !row.cells[0]) continue;
      const ids = situationsOfRow(row.cells[0].textContent ?? "");
      if (ids.length) targets.push({ el: row, ids, kind: "row", keep: true });
    }
    // "매수인 | 매도인"처럼 칸 제목이 상황인 표 — 그 세로 칸 전체
    [...(head?.cells ?? [])].slice(1).forEach((cell, i) => {
      const ids = situationsOfColumn(cell.textContent ?? "");
      if (!ids.length) return;
      for (const row of rows) {
        const target = row.cells[i + 1];
        if (target && row.cells.length === head?.cells.length) targets.push({ el: target, ids, kind: "row", keep: true });
      }
    });
  }
  return { targets, wrapped };
}

/** 표 하나에서 센 줄 수(세로 칸은 칸 제목 하나로 센다) */
const isCounted = (target: Target) => target.kind === "line" || target.el.tagName === "TR" || Boolean(target.el.closest("thead"));

/** 옆으로 미는 표 — 칠한 줄의 이름이나 칠한 세로 칸이 보이게 처음 위치를 맞춘다 */
function bringIntoTable(el: HTMLElement) {
  const box = el.closest<HTMLElement>(".scroll-table, [class*='overflow-x']");
  if (!box) return;
  if (el.tagName === "TR") {
    box.scrollLeft = 0;
  } else if (box.scrollWidth > box.clientWidth + 4) {
    const cell = el.getBoundingClientRect();
    const frame = box.getBoundingClientRect();
    if (cell.left < frame.left || cell.right > frame.right) box.scrollLeft += cell.left - frame.left - Math.max(0, (frame.width - cell.width) / 2);
  }
  if (box.scrollHeight > box.clientHeight + 4) {
    const row = el.getBoundingClientRect();
    const frame = box.getBoundingClientRect();
    if (row.top < frame.top || row.bottom > frame.bottom) box.scrollTop += row.top - frame.top - frame.height / 3;
  }
}

export function MySituationFocus() {
  const pathname = usePathname();
  const selected = useSyncExternalStore(subscribeMySituations, readMySituations, getServerMySituations);
  const [found, setFound] = useState<Found | null>(null);
  const callTimer = useRef(0);

  useEffect(() => {
    const root = document.getElementById("main-content");
    if (!root) return;
    let host: HTMLElement | null = null;
    let wrapped: HTMLElement[] = [];
    let targets: Target[] = [];
    const timer = window.setTimeout(() => {
      const spot = findSpot(root);
      if (!spot) return;
      ({ targets, wrapped } = collect(root));
      const chips = MY_SITUATIONS.map(({ id, label }) => ({
        id,
        label,
        count: targets.filter((target) => isCounted(target) && target.ids.includes(id)).length,
      })).filter((chip) => chip.count > 0);
      if (!chips.length) return;
      // 상담 창에서도 이 글의 상황을 이어서 고를 수 있게
      setPageSituations(
        pathname,
        [...chips].sort((a, b) => b.count - a.count).slice(0, MAX_CHIPS).map((chip) => chip.id),
      );
      host = document.createElement("div");
      host.className = "my-situation-slot";
      spot.before(host);
      setFound({ host, targets, chips });
    }, WAIT);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(callTimer.current);
      setFound(null);
      host?.remove();
      targets.forEach(({ el }) => el.removeAttribute("data-cond-state"));
      wrapped.forEach(unwrap);
    };
  }, [pathname]);

  const matched = found ? found.targets.filter((target) => target.ids.some((id) => selected.includes(id))) : [];

  // 고른 상황에 맞춰 문장·표 줄에 표시만 바꾼다(글자는 그대로)
  useEffect(() => {
    if (!found) return;
    const isMatch = (target: Target) => target.ids.some((id) => selected.includes(id));
    const any = found.targets.some(isMatch);
    for (const target of found.targets) {
      if (any && isMatch(target)) target.el.dataset.condState = "match";
      else if (any && !target.keep) target.el.dataset.condState = "other";
      else delete target.el.dataset.condState;
    }
    if (!any) return;
    const boxes = new Set<Element | null>();
    for (const target of found.targets) {
      if (target.kind !== "row" || !isMatch(target)) continue;
      const table = target.el.closest("table");
      if (boxes.has(table)) continue;
      boxes.add(table);
      bringIntoTable(target.el);
    }
  }, [found, selected]);

  if (!found) return null;

  const lineCount = matched.filter((target) => target.kind === "line").length;
  const rowCount = matched.filter((target) => target.kind === "row" && isCounted(target)).length;
  // 자주 나오는 것부터 여섯 개, 고른 것은 순서와 상관없이 늘 보인다
  const top = [...found.chips].sort((a, b) => b.count - a.count).slice(0, MAX_CHIPS);
  const chips = found.chips.filter((chip) => top.includes(chip) || selected.includes(chip.id));

  const jump = () => {
    const first = matched[0]?.el;
    if (!first) return;
    revealInPanel(first);
    first.scrollIntoView({ block: "center", behavior: reducedMotion() ? "instant" : "smooth" });
    first.classList.remove("is-called");
    void first.offsetWidth;
    first.classList.add("is-called");
    window.clearTimeout(callTimer.current);
    callTimer.current = window.setTimeout(() => first.classList.remove("is-called"), 1900);
  };

  return createPortal(
    <aside className="my-situation" aria-label="내 상황 고르기">
      <p className="my-situation__title">내 상황을 고르면 해당하는 문장이 진해집니다</p>
      <ul className="my-situation__chips">
        {chips.map((chip) => (
          <li key={chip.id}>
            <button
              type="button"
              className="my-situation__chip"
              aria-pressed={selected.includes(chip.id)}
              onClick={() => {
                if (!selected.includes(chip.id)) trackCtaEvent("my-situation");
                toggleMySituation(chip.id);
              }}
            >
              <span className="my-situation__check" aria-hidden="true" />
              {chip.label}
            </button>
          </li>
        ))}
      </ul>
      <div className="my-situation__foot">
        <p className="my-situation__status" aria-live="polite">
          {!selected.length
            ? "여러 개를 고를 수 있고, 다른 글로 옮겨도 이어집니다."
            : matched.length
              ? `${[lineCount ? `문장 ${lineCount}곳` : "", rowCount ? `표 ${rowCount}곳` : ""].filter(Boolean).join(" · ")}을 진하게 표시했습니다.`
              : "앞서 고르신 상황을 따로 다룬 문장이 이 글에는 없어, 모두 그대로 보여 드립니다."}
        </p>
        {matched.length ? (
          <button type="button" className="my-situation__link" onClick={jump}>
            첫 번째 보기
          </button>
        ) : null}
        {selected.length ? (
          <button type="button" className="my-situation__link" onClick={clearMySituations}>
            선택 지우기
          </button>
        ) : null}
      </div>
    </aside>,
    found.host,
  );
}
