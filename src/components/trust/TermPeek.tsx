"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import type { GlossaryPeekTerm } from "@/lib/glossary/peek-data";
import { createPeekCard } from "@/lib/ux/peek-card";

/**
 * 법률 용어 미리보기 카드 — 본문에 처음 나오는 "한정승인·근저당·임차권등기명령" 같은 용어에 금빛 점선을 긋고,
 * 마우스를 올리거나(데스크톱) 누르면(휴대폰) 그 단어 위에 한 줄 뜻 카드가 펼쳐진다. 카드에서 용어 페이지로 이어진다.
 *
 * - 서버 HTML 글자는 그대로다. 화면 준비 뒤 글자 노드를 나눠 그 용어만 <button>으로 감싼다(글자·순서 동일).
 * - 용어 목록(33개)은 처음 불러오는 묶음에 없다 — 화면이 한가해진 뒤 따로 불러온다.
 * - 한 페이지에 용어마다 처음 한 번, 모두 8개까지. 링크·단추·제목·표 머리·직접 꾸민 부품 안은 건드리지 않는다.
 * - 핵심 밑줄 문장(.key-line) 안도 건드리지 않는다 — 점선이 그어지는 밑줄과 겹친다. 카드 동작은 lib/ux/peek-card.ts.
 * - 용어 페이지(/glossary/…) 자신의 용어, 페이지 제목에 든 용어는 감싸지 않는다. 한 문단에 둘까지.
 */

const SKIP =
  "a, button, label, summary, form, nav, header:not(.readability-hero), footer, aside, dialog, figure, [popover], thead, h1, h2, h3, h4, .case-file, .heir-tree, .doc-check, .inline-deadline, .consult-wizard, .credential, .registry-map, .registry-change, .privacy-path, .law-ref, .my-case-chip, .due-peek, .key-line, .term-peek, [data-no-law-ref], [data-no-term-peek]";
const BLOCKS = "p, li, dd, td, .faq-accordion__body";
const MAX_TERMS = 8;

type Found = { node: Text; index: number; length: number; term: GlossaryPeekTerm };

function isHangul(ch: string | undefined): boolean {
  return !!ch && ch >= "가" && ch <= "힣";
}

/** 두 글자 용어("소장"·"면책"·"압류"·"질권")는 앞 글자가 한글이면 다른 낱말의 일부로 본다 */
function boundaryOk(text: string, index: number, term: string): boolean {
  if (term.length > 2) return true;
  return !isHangul(text[index - 1]);
}

export function TermPeek() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.getElementById("main-content");
    if (!root) return;
    let cancelled = false;
    let terms: GlossaryPeekTerm[] = [];
    const card = createPeekCard({
      root,
      trigger: "button.term-peek",
      id: "term-peek-card",
      className: "term-peek-card",
      build: (el) => {
        el.innerHTML =
          '<span class="term-peek-card__kicker">용어 풀이</span><strong class="term-peek-card__term"></strong><span class="term-peek-card__body"></span><a class="term-peek-card__link"></a>';
      },
      fill: (button, el) => {
        const term = terms[Number(button.dataset.termIndex)];
        if (!term) return false;
        (el.querySelector(".term-peek-card__term") as HTMLElement).textContent = term.term;
        (el.querySelector(".term-peek-card__body") as HTMLElement).textContent = term.definition;
        const link = el.querySelector(".term-peek-card__link") as HTMLAnchorElement;
        link.href = term.path;
        link.textContent = `${term.term} 자세히 보기`;
        return true;
      },
    });

    const wrap = () => {
      if (cancelled) return;
      const title = document.querySelector("h1")?.textContent ?? "";
      const blocks = [...root.querySelectorAll<HTMLElement>(BLOCKS)].filter(
        (el) => !el.closest(SKIP) && !el.querySelector("p, li, ul, ol, table"),
      );
      // 긴 용어부터 — "가압류"를 먼저 잡아야 그 안의 "압류"를 따로 감싸지 않는다
      const order = terms
        .map((term, index) => ({ term, index }))
        // 이 페이지 제목에 든 용어(상속등기 페이지의 "상속등기")는 페이지 전체가 그 설명이라 감싸지 않는다
        .filter(({ term }) => term.path !== pathname && !title.includes(term.term))
        .sort((a, b) => b.term.term.length - a.term.term.length);
      const used = new Set<number>();
      const perBlock = new Map<HTMLElement, number>();
      const picks: (Found & { termIndex: number })[] = [];
      const claimed = new Map<Text, [number, number][]>();
      for (const { term, index } of order) {
        if (picks.length >= MAX_TERMS) break;
        if (used.has(index)) continue;
        outer: for (const block of blocks) {
          if ((perBlock.get(block) ?? 0) >= 2) continue;
          const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, {
            acceptNode: (node) => (node.parentElement?.closest(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
          });
          for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
            const text = node.nodeValue ?? "";
            let at = text.indexOf(term.term);
            while (at >= 0) {
              const spans = claimed.get(node) ?? [];
              const overlaps = spans.some(([s, e]) => at < e && at + term.term.length > s);
              if (!overlaps && boundaryOk(text, at, term.term)) {
                picks.push({ node, index: at, length: term.term.length, term, termIndex: index });
                spans.push([at, at + term.term.length]);
                claimed.set(node, spans);
                used.add(index);
                perBlock.set(block, (perBlock.get(block) ?? 0) + 1);
                break outer;
              }
              at = text.indexOf(term.term, at + 1);
            }
          }
        }
      }
      // 같은 글자 노드 안에서는 뒤쪽부터 나눠야 앞쪽 위치가 어긋나지 않는다
      const byNode = new Map<Text, typeof picks>();
      for (const pick of picks) byNode.set(pick.node, [...(byNode.get(pick.node) ?? []), pick]);
      const ordered = [...byNode.values()].flatMap((list) => list.sort((a, b) => b.index - a.index));
      for (const pick of ordered) {
        const rest = pick.node.splitText(pick.index);
        rest.splitText(pick.length);
        const button = document.createElement("button");
        button.type = "button";
        button.className = "term-peek";
        button.dataset.termIndex = String(pick.termIndex);
        button.setAttribute("aria-expanded", "false");
        button.setAttribute("aria-controls", "term-peek-card");
        button.setAttribute("aria-label", `${pick.term.term} — 용어 뜻 보기`);
        rest.replaceWith(button);
        button.append(rest);
      }
    };

    const unwrap = () => {
      root.querySelectorAll<HTMLButtonElement>("button.term-peek").forEach((button) => {
        const parent = button.parentNode;
        button.replaceWith(...button.childNodes);
        parent?.normalize();
      });
    };

    const start = async () => {
      try {
        const mod = await import("@/lib/glossary/peek-data");
        if (cancelled) return;
        terms = mod.GLOSSARY_PEEK_TERMS;
        wrap();
      } catch {
        // 목록을 못 불러오면 본문은 그대로
      }
    };

    const idle = (cb: () => void) => {
      if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(cb, { timeout: 2500 });
      else setTimeout(cb, 1200);
    };
    const timer = window.setTimeout(() => idle(() => void start()), 900);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      card.destroy();
      unwrap();
    };
  }, [pathname]);

  return null;
}
