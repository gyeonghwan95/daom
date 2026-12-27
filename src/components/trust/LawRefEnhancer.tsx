"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal, flushSync } from "react-dom";
import { trackCtaEvent } from "@/lib/admin-ops/track-client";
import { LAW_REF_BY_ID, LAW_TEXTS, lawUrl, matchLawRef, pairsInSentence, toneRuns, type LawPair, type LawRef } from "@/lib/law-refs";
import { isLinkHeavy, readBlock, reducedMotion, textRange } from "@/lib/readability/body-dom";
import { splitSentences, type KeySentence } from "@/lib/readability/key-lines";

/** 한 페이지에 붙이는 근거 표시 수 — 글을 어지럽히지 않게 */
const MAX_REFS = 4;
const TONES = 4;
const highlightName = (tone: number) => `law-tone-${tone + 1}`;

/** 근거 표시를 붙이지 않는 곳: 누르는 요소 안, 입력 상자, 머리글·바닥글, 사진 위 글씨, 직접 꾸민 상호작용 부품 */
const SKIP =
  "a, button, label, summary, form, nav, header, footer, aside, dialog, figure, [popover], thead, .pointer-events-none, .doc-check, .doc-scene, .inline-deadline, .consult-wizard, .credential, .registry-map, .registry-change, .privacy-path, [data-no-law-ref]";

type Lens = { ref: LawRef; pairs: LawPair[]; side: "right" | "left" | "below"; style: CSSProperties };

/** 누른 단추가 말하는 문장 — 문단 글자에서 다시 찾는다(그사이 밑줄·날짜 칩이 붙어도 어긋나지 않게) */
function sentenceOf(button: HTMLElement): { block: HTMLElement; sentence: KeySentence; pieces: ReturnType<typeof readBlock>["pieces"] } | null {
  const block = button.parentElement;
  const ref = LAW_REF_BY_ID[button.dataset.lawRef ?? ""];
  if (!block || !ref) return null;
  const { text, pieces } = readBlock(block);
  const sentences = splitSentences(text);
  const index = matchLawRef(sentences.map((s) => s.text), new Set(), [ref])?.index ?? -1;
  return { block, pieces, sentence: sentences[index] ?? { text, start: 0, end: text.length } };
}

/**
 * 조문 대조 렌즈(2026-12-25 A②) — 본문 기한·절차 문장 끝 "근거 · 민법 제1019조"를 누르면 조문 원문이 문장 옆에 겹쳐 열리고,
 * 문장과 조문에 함께 나오는 말이 같은 색으로 이어진다(색을 구분하기 어려워도 알 수 있게 밑줄 모양도 짝마다 다르다).
 *
 * - 원문은 저장소에 받아 둔 조문(src/data/law-texts.json)만 쓴다. 원문이 없는 조문은 단추를 만들지 않는다. 풀이는 덧붙이지 않는다.
 * - 서버 HTML의 본문 글자는 그대로 둔다. 문장 쪽 색은 CSS Custom Highlight API라 글자를 감싸지 않는다.
 * - 창을 막는 모달이 아니다: 옆에 둔 채 글을 계속 읽을 수 있고, 바깥 누르기·Esc·닫기로 닫는다.
 *   자리: 문장 오른쪽 → 왼쪽(목차 위) → 문장 아래. 휴대폰은 늘 아래.
 */
export function LawRefEnhancer() {
  const pathname = usePathname();
  const lensRef = useRef<HTMLDivElement>(null);
  const [lens, setLens] = useState<Lens | null>(null);

  // 페이지가 바뀔 때마다 본문을 다시 훑는다
  useEffect(() => {
    const root = document.getElementById("main-content");
    if (!root) return;
    let observer: IntersectionObserver | null = null;
    let added: HTMLButtonElement[] = [];

    const run = () => {
      root.querySelectorAll(".law-ref").forEach((node) => node.remove());
      const used = new Set<string>();
      added = [];
      const blocks = root.querySelectorAll<HTMLElement>("p, li, dd, td, .faq-accordion__body");
      for (const el of blocks) {
        if (added.length >= MAX_REFS) break;
        if (el.closest(SKIP)) continue;
        // 안에 문단·목록이 또 있으면 그 안쪽에서 붙인다
        if (el.querySelector("p, li, ul, ol, table, dl, dd")) continue;
        if (el.offsetParent === null && !el.closest("details")) continue;
        // 링크 목록 항목("… 사례 →")처럼 글자 대부분이 링크인 줄은 본문 문장이 아니다
        if (isLinkHeavy(el)) continue;
        const ref = matchLawRef(splitSentences(readBlock(el).text).map((s) => s.text), used)?.ref;
        if (!ref) continue;
        // 표시(✓)와 글자를 나란히 놓는 목록 줄은 글자 칸 안에 붙인다 — 바깥에 붙이면 단추가 옆 칸으로 밀려 늘어난다
        let host = el;
        if (/flex|grid/.test(getComputedStyle(el).display)) {
          const cell = [...el.children].find((child) => (child.textContent ?? "").trim().length * 2 > (el.textContent ?? "").trim().length);
          if (!(cell instanceof HTMLElement)) continue;
          host = cell;
        }
        used.add(ref.id);
        used.add(`${ref.law}|${ref.jo}`);

        const button = document.createElement("button");
        button.type = "button";
        button.className = "law-ref";
        button.dataset.lawRef = ref.id;
        button.setAttribute("aria-haspopup", "dialog");
        button.setAttribute("aria-expanded", "false");
        button.setAttribute("aria-label", `조문 원문 나란히 보기: ${ref.law} ${LAW_TEXTS[ref.texts[0]].article}`);
        button.innerHTML =
          '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.6 2.6 4v3.6c0 3.3 2.3 6 5.4 6.8 3.1-.8 5.4-3.5 5.4-6.8V4L8 1.6Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="m5.6 8 1.7 1.7 3.2-3.3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        const label = document.createElement("span");
        label.textContent = `근거 · ${ref.law} ${ref.jo}`;
        button.append(label);
        host.append(button);
        added.push(button);
      }

      if (!added.length || typeof IntersectionObserver === "undefined") {
        added.forEach((button) => button.classList.add("is-in"));
        return;
      }
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add("is-in");
            observer?.unobserve(entry.target);
          }
        },
        { rootMargin: "0px 0px -12% 0px" },
      );
      added.forEach((button) => observer?.observe(button));
    };

    // 화면 준비·페이지 전환 효과가 끝난 뒤에 붙인다
    const timer = window.setTimeout(run, 500);
    return () => {
      window.clearTimeout(timer);
      observer?.disconnect();
      added.forEach((button) => button.remove());
    };
  }, [pathname]);

  useEffect(() => {
    const registry = typeof CSS !== "undefined" && "highlights" in CSS ? CSS.highlights : null;
    let active: HTMLButtonElement | null = null;
    let closing = 0;

    const clearTones = () => {
      for (let i = 0; i < TONES; i += 1) registry?.delete(highlightName(i));
    };

    const close = (restoreFocus = false) => {
      if (!active) return;
      const button = active;
      active = null;
      button.classList.remove("is-anchor");
      button.setAttribute("aria-expanded", "false");
      clearTones();
      const card = lensRef.current;
      if (card) card.dataset.state = "closed";
      window.clearTimeout(closing);
      closing = window.setTimeout(() => setLens(null), reducedMotion() ? 0 : 180);
      if (restoreFocus) button.focus({ preventScroll: true });
    };

    /** 문장 옆 자리 — 문서 좌표라 스크롤하면 글과 함께 움직인다 */
    const place = (block: HTMLElement, range: Range | null, button: HTMLElement): Pick<Lens, "side" | "style"> => {
      const vw = document.documentElement.clientWidth;
      const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const width = Math.min(23 * rem, vw - 1.5 * rem);
      const gap = 1.1 * rem;
      const area = block.getBoundingClientRect();
      const text = range?.getBoundingClientRect() ?? area;
      const wide = vw >= 64 * rem;
      const pageX = window.scrollX;
      const pageY = window.scrollY;
      if (wide && vw - area.right >= width + gap + 2.2 * rem) {
        return { side: "right", style: { top: text.top + pageY - 14, left: area.right + gap + pageX, width } };
      }
      // 왼쪽은 들여쓴 목록이 아니라 글 칸의 끝을 기준으로 — 옆 소제목이나 목록 기호를 가리지 않게. 조금 모자라면 카드를 좁힌다
      const column = block.closest("section, article")?.getBoundingClientRect().left ?? area.left;
      const edge = Math.min(area.left, column);
      const narrow = Math.min(width, edge - gap - 0.75 * rem);
      if (wide && narrow >= 19 * rem) {
        return { side: "left", style: { top: text.top + pageY - 14, left: edge - gap - narrow + pageX, width: narrow } };
      }
      const mark = button.getBoundingClientRect();
      const left = Math.min(vw - width - 0.75 * rem, Math.max(0.75 * rem, wide ? mark.left - 1.5 * rem : (vw - width) / 2));
      const nose = Math.min(width - 1.5 * rem, Math.max(1.5 * rem, mark.left + mark.width / 2 - left));
      return {
        side: "below",
        style: { top: Math.max(text.bottom, mark.bottom) + pageY + 12, left: left + pageX, width, ["--lens-x" as string]: `${Math.round(nose)}px` },
      };
    };

    /** 카드가 화면 밖으로 나가면 문장이 가려지지 않는 만큼만 화면을 움직인다 */
    const settle = (side: Lens["side"], range: Range | null) => {
      const card = lensRef.current;
      if (!card) return;
      const header = document.querySelector("header")?.getBoundingClientRect().bottom ?? 64;
      const floor = window.innerHeight - (window.innerWidth < 1024 ? 104 : 20);
      const rect = card.getBoundingClientRect();
      if (side !== "below") {
        const shift = Math.max(Math.max(0, header) + 12 - rect.top, Math.min(0, floor - rect.bottom));
        if (shift) card.style.top = `${rect.top + window.scrollY + shift}px`;
        return;
      }
      const over = rect.bottom - floor;
      if (over <= 0) return;
      const room = (range?.getBoundingClientRect().top ?? rect.top) - Math.max(0, header) - 16;
      window.scrollBy({ top: Math.max(0, Math.min(over, room)), behavior: reducedMotion() ? "instant" : "smooth" });
    };

    const open = (button: HTMLButtonElement, keyboard: boolean) => {
      const ref = LAW_REF_BY_ID[button.dataset.lawRef ?? ""];
      const at = sentenceOf(button);
      if (!ref || !at) return;
      close();
      window.clearTimeout(closing);
      const pairs = pairsInSentence(ref, at.sentence.text).slice(0, TONES);
      const range = textRange(at.pieces, at.sentence.start, at.sentence.end);
      if (registry) {
        pairs.forEach((pair, tone) => {
          const ranges = [...at.sentence.text.matchAll(new RegExp(pair.say.source, "g"))]
            .map((m) => textRange(at.pieces, at.sentence.start + m.index, at.sentence.start + m.index + m[0].length))
            .filter((r): r is Range => r !== null);
          const highlight = new Highlight(...ranges);
          highlight.priority = 5;
          registry.set(highlightName(tone), highlight);
        });
      }
      active = button;
      button.classList.add("is-anchor");
      button.setAttribute("aria-expanded", "true");
      const spot = place(at.block, range, button);
      flushSync(() => setLens({ ref, pairs, ...spot }));
      const card = lensRef.current;
      if (card) {
        settle(spot.side, range);
        void card.offsetWidth;
        card.dataset.state = "open";
        if (keyboard) card.focus({ preventScroll: true });
      }
      trackCtaEvent("law-ref");
    };

    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (target?.closest(".law-lens__close")) {
        close(true);
        return;
      }
      const button = target?.closest<HTMLButtonElement>("button.law-ref");
      if (!button) return;
      if (button === active) close();
      else open(button, event.detail === 0);
    };
    const onDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (!active || lensRef.current?.contains(target) || target?.closest("button.law-ref")) return;
      close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && active) close(true);
    };
    const onResize = () => {
      // 휴대폰 주소창이 접히는 높이 변화는 넘기고, 너비가 바뀔 때만 닫는다
      if (window.innerWidth !== width) close();
      width = window.innerWidth;
    };
    let width = window.innerWidth;
    document.addEventListener("click", onClick);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      window.clearTimeout(closing);
      clearTones();
      setLens(null);
    };
  }, [pathname]);

  if (!lens) return null;

  return createPortal(
    <div
      ref={lensRef}
      className="law-lens"
      data-side={lens.side}
      style={lens.style}
      role="dialog"
      aria-label={`${lens.ref.law} ${LAW_TEXTS[lens.ref.texts[0]].article} 원문`}
      tabIndex={-1}
    >
      <button type="button" className="law-lens__close" aria-label="조문 닫기">
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="m4 4 8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      </button>
      <div className="law-lens__body scroll-quiet">
        {lens.ref.texts.map((id) => {
          const text = LAW_TEXTS[id];
          return (
            <section key={id} className="law-lens__article">
              <p className="law-lens__title">
                {text.law} {text.article}
                <span className="law-lens__heading">({text.heading})</span>
              </p>
              {text.paragraphs.map((paragraph) => (
                <p key={paragraph} className="law-lens__text">
                  {toneRuns(paragraph, lens.pairs).map((run, i) =>
                    run.tone === null ? (
                      run.text
                    ) : (
                      <mark key={i} className="law-lens__mark" data-tone={run.tone + 1}>
                        {run.text}
                      </mark>
                    ),
                  )}
                </p>
              ))}
              <p className="law-lens__source">
                출처: 국가법령정보센터 · {text.effective.replaceAll("-", ".")} 시행 · {text.checked.replaceAll("-", ".")} 확인{" "}
                <a href={lawUrl(text.law, text.jo)} target="_blank" rel="noopener noreferrer">
                  원문 페이지
                  <span className="sr-only"> (새 창)</span>
                </a>
              </p>
            </section>
          );
        })}
      </div>
    </div>,
    document.body,
  );
}
