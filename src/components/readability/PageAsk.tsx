"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { askGroups, bestSentence, isGoodMatch, scoreText } from "@/lib/readability/page-ask";

/**
 * 이 글에서 묻기 — "아버지 집에 대출 있으면?"처럼 쓰면 이 페이지에서 답이 있는 문단 세 곳을 고르고,
 * 누르면 그 문단으로 부드럽게 이동해 답 문장을 금빛으로 칠하고 둘레 문단은 잠시 흐려진다.
 * 서버로 아무것도 보내지 않는다(이 페이지 글만 브라우저에서 본다).
 *
 * - variant="toc": 데스크톱 왼쪽 목차 맨 위(목차는 브라우저에서만 그려지는 고정 패널이라 본문이 밀리지 않는다).
 * - variant="inline": 휴대폰 첫 화면 요약 아래. 서버 HTML에는 높이만 잡아 둔 빈 자리(글자 없음)라 그린 뒤에도 밀리지 않는다.
 */

const BLOCKS = "p, li, dd, td, .faq-accordion__body, details";
const SKIP =
  "nav, header:not(.readability-hero), footer, aside, dialog, form, figure, [popover], .case-file, .heir-tree, .consult-wizard, .inline-deadline, .doc-check, .page-ask, .my-case-chip, .law-ref, [data-no-page-ask]";
const HIGHLIGHT = "daom-answer";

type Hit = { block: HTMLElement; score: number; snippet: string; start: number; end: number; section: string };

const subscribeNoop = () => () => {};

function headerOffset(): number {
  const html = document.documentElement;
  const raw = getComputedStyle(html).getPropertyValue("--header-height").trim();
  const value = Number.parseFloat(raw);
  if (!Number.isFinite(value)) return 64;
  return raw.endsWith("rem") ? value * (Number.parseFloat(getComputedStyle(html).fontSize) || 16) : value;
}

function sectionTitle(block: HTMLElement): string {
  const section = block.closest("section");
  const heading = section?.querySelector("h2, h3");
  return heading?.textContent?.trim().slice(0, 24) ?? "";
}

function candidates(root: HTMLElement): { block: HTMLElement; text: string; scoreText: string }[] {
  const out: { block: HTMLElement; text: string; scoreText: string }[] = [];
  for (const el of root.querySelectorAll<HTMLElement>(BLOCKS)) {
    if (el.closest(SKIP)) continue;
    if (el.tagName === "DETAILS") {
      // 접힌 질문: 질문 글을 더 무겁게 보고, 답은 펼친 본문으로
      const body = el.querySelector<HTMLElement>(".faq-accordion__body") ?? el.querySelector<HTMLElement>(":scope > :not(summary)");
      const question = el.querySelector("summary")?.textContent ?? "";
      if (!body) continue;
      const answer = body.textContent ?? "";
      out.push({ block: body, text: answer, scoreText: `${question} ${question} ${answer}` });
      continue;
    }
    if (el.closest("details") || el.matches(".faq-accordion__body")) continue;
    if (el.querySelector("p, li, ul, ol, table")) continue;
    const text = el.textContent ?? "";
    if (text.trim().length < 12) continue;
    // 링크 목록(관련 글·FAQ 바로가기)은 답이 아니다 — 글자 절반 이상이 링크면 뺀다
    let linkChars = 0;
    el.querySelectorAll("a").forEach((anchor) => {
      linkChars += anchor.textContent?.length ?? 0;
    });
    if (el.closest("a") || linkChars > text.length * 0.5) continue;
    out.push({ block: el, text, scoreText: text });
  }
  return out;
}

function rangeFor(block: HTMLElement, start: number, end: number): Range | null {
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  let offset = 0;
  const range = document.createRange();
  let started = false;
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    const len = node.length;
    if (!started && start < offset + len) {
      range.setStart(node, Math.max(0, start - offset));
      started = true;
    }
    if (started && end <= offset + len) {
      range.setEnd(node, Math.max(0, end - offset));
      return range;
    }
    offset += len;
  }
  return started ? range : null;
}

export function PageAsk({ variant }: { variant: "toc" | "inline" }) {
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const uid = useId();
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<Hit[] | null>(null);
  /** 데스크톱 목차: 단추 한 줄 → 누르면 목차 오른쪽에 입력칸·결과 카드 */
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);
  const timers = useRef<number[]>([]);
  const boxRef = useRef<HTMLDivElement>(null);

  // 목차 단추로 연 카드 — 단추 오른쪽에 붙고, 바깥을 누르거나 Esc면 닫는다
  useEffect(() => {
    if (variant !== "toc" || !open) return;
    const place = () => {
      const opener = openerRef.current?.getBoundingClientRect();
      const box = boxRef.current;
      if (!opener || !box) return;
      box.style.setProperty("--ask-top", `${Math.round(opener.top)}px`);
      box.style.setProperty("--ask-left", `${Math.round(opener.right + 14)}px`);
    };
    place();
    inputRef.current?.focus();
    const onDown = (event: PointerEvent) => {
      if (!boxRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      openerRef.current?.focus();
    };
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, { passive: true });
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place);
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [variant, open]);

  useEffect(() => {
    const list = timers.current;
    return () => {
      list.forEach((t) => window.clearTimeout(t));
      document.getElementById("main-content")?.classList.remove("is-asking", "ask-settle");
      if (typeof CSS !== "undefined" && "highlights" in CSS) CSS.highlights.delete(HIGHLIGHT);
    };
  }, []);

  const search = (value: string) => {
    const root = document.getElementById("main-content");
    const groups = askGroups(value);
    if (!root || !groups.length) {
      setHits(value.trim().length >= 2 ? [] : null);
      return;
    }
    const ranked = candidates(root)
      .map((c) => ({ c, r: scoreText(c.scoreText, groups) }))
      .filter(({ r }) => isGoodMatch(r, groups))
      .sort((a, b) => b.r.score - a.r.score)
      .slice(0, 3)
      .map(({ c, r }) => {
        const s = bestSentence(c.text, groups);
        const snippet = s.text.length > 74 ? `${s.text.slice(0, 72)}…` : s.text;
        return { block: c.block, score: r.score, snippet, start: s.start, end: s.end, section: sectionTitle(c.block) };
      });
    setHits(ranked);
  };

  const jump = (hit: Hit) => {
    const root = document.getElementById("main-content");
    if (!root) return;
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    const details = hit.block.closest("details");
    if (details && !details.open) details.open = true;
    const rect = hit.block.getBoundingClientRect();
    const top = rect.top + window.scrollY - Math.max(headerOffset() + 24, window.innerHeight * 0.32 - rect.height / 2);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: Math.max(0, top), behavior: reduced ? "instant" : "smooth" });

    root.querySelectorAll(".is-ask-target").forEach((el) => el.classList.remove("is-ask-target"));
    hit.block.classList.add("is-ask-target");
    root.classList.remove("ask-settle");
    root.classList.add("is-asking");
    if (typeof CSS !== "undefined" && "highlights" in CSS) {
      const range = rangeFor(hit.block, hit.start, hit.end);
      if (range) CSS.highlights.set(HIGHLIGHT, new Highlight(range));
    }
    timers.current.push(
      window.setTimeout(() => {
        root.classList.add("ask-settle");
        root.classList.remove("is-asking");
      }, 2600),
      window.setTimeout(() => root.classList.remove("ask-settle"), 3300),
      window.setTimeout(() => {
        hit.block.classList.remove("is-ask-target");
        if (typeof CSS !== "undefined" && "highlights" in CSS) CSS.highlights.delete(HIGHLIGHT);
      }, 9000),
    );
    if (variant === "toc") setOpen(false);
    hit.block.setAttribute("tabindex", "-1");
    hit.block.focus({ preventScroll: true });
  };

  if (!mounted) return null;

  const form = (
    <form
      role="search"
      className="page-ask__form"
      onSubmit={(event) => {
        event.preventDefault();
        search(query);
      }}
    >
      <label htmlFor={`${uid}-q`} className="page-ask__label">
        이 글에서 묻기
      </label>
      <div className="page-ask__field">
        <span className="page-ask__mark" aria-hidden="true" />
        <input
          ref={inputRef}
          id={`${uid}-q`}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          className="page-ask__input"
          placeholder="예: 아버지 집에 대출이 있으면?"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            if (!event.target.value.trim()) setHits(null);
          }}
          aria-describedby={hits ? `${uid}-r` : undefined}
        />
        <button type="submit" className="page-ask__go" aria-label="이 글에서 찾기">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M8.5 3.5a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm4 9 4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </form>
  );

  const results = hits ? (
    <div id={`${uid}-r`} className="page-ask__results" aria-live="polite">
      {hits.length ? (
        <>
          <p className="page-ask__count">이 글에서 찾은 곳 {hits.length}</p>
          <ol className="page-ask__list">
            {hits.map((hit, index) => (
              <li key={index}>
                <button type="button" className="page-ask__hit" onClick={() => jump(hit)}>
                  {hit.section ? <span className="page-ask__section">{hit.section}</span> : null}
                  <span className="page-ask__snippet">{hit.snippet}</span>
                </button>
              </li>
            ))}
          </ol>
        </>
      ) : (
        <p className="page-ask__empty">이 글에는 딱 맞는 문단이 없습니다. 다른 말로 물어보시거나 위 검색에서 찾아보세요.</p>
      )}
    </div>
  ) : null;

  if (variant === "toc") {
    return (
      <div ref={boxRef} className="page-ask page-ask--toc">
        <button
          ref={openerRef}
          type="button"
          className="page-ask__opener"
          aria-expanded={open}
          aria-controls={`${uid}-pop`}
          onClick={() => setOpen((v) => !v)}
        >
          <span className="page-ask__mark" aria-hidden="true" />
          이 글에서 묻기
        </button>
        {open ? (
          <div id={`${uid}-pop`} className="page-ask__pop">
            {form}
            {results}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div ref={boxRef} className="page-ask page-ask--inline">
      {form}
      {results}
    </div>
  );
}
