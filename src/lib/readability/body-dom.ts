import { splitSentences, type KeySentence } from "./key-lines";

/**
 * 본문 문장을 화면(DOM)에서 읽고 감싸는 공용 도구(2026-12-25).
 * 핵심 밑줄(KeyLines)·내 상황 조건 문장(MySituationFocus)·조문 대조(LawRefEnhancer)와
 * 전수 점검 스크립트(scripts/audit-key-lines.mjs)가 같은 눈으로 본문을 보게 한곳에 둔다.
 */

/** 문장을 찾지 않는 곳 — 누르는 요소, 머리글·바닥글, 표, 접힌 펼침, 직접 꾸민 부품 */
export const BODY_SKIP =
  "a, button, label, summary, form, nav, header, footer, aside, dialog, figure, [popover], table, details:not([open]), .readability-timeline, .readability-warning, .case-file, .heir-tree, .doc-check, .doc-scene, .inline-deadline, .consult-wizard, .credential, .registry-map, .registry-change, .privacy-path, .page-ask, .my-situation, .key-recap, [data-no-key-lines]";
export const BODY_BLOCKS = "p, li, dd, .faq-accordion__body";
/** 문장 글자에서 빼는 덧붙임(근거 단추·내 기준 칩 등) */
export const BODY_IGNORE = ".law-ref, .my-case-chip, .key-line__tools, .summary-jump, [aria-hidden='true']";

export type Piece = { node: Text; from: number };
export type BlockText = { text: string; pieces: Piece[] };

/** 블록의 글자(덧붙임 제외)와 글자 위치 → 글자 노드 표 */
export function readBlock(block: HTMLElement): BlockText {
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) => (node.parentElement?.closest(BODY_IGNORE) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  const pieces: Piece[] = [];
  let text = "";
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    pieces.push({ node, from: text.length });
    text += node.nodeValue ?? "";
  }
  return { text, pieces };
}

function locate(pieces: Piece[], offset: number, end: boolean): { node: Text; offset: number } | null {
  for (const piece of pieces) {
    const len = piece.node.nodeValue?.length ?? 0;
    const inside = end ? offset > piece.from && offset <= piece.from + len : offset >= piece.from && offset < piece.from + len;
    if (inside) return { node: piece.node, offset: offset - piece.from };
  }
  return null;
}

/** 글자 위치 두 곳을 잇는 Range — 감쌀 수 없어도(부모가 달라도) 칠하기용으로 쓴다 */
export function textRange(pieces: Piece[], start: number, end: number): Range | null {
  const a = locate(pieces, start, false);
  const b = locate(pieces, end, true);
  if (!a || !b) return null;
  const range = document.createRange();
  range.setStart(a.node, a.offset);
  range.setEnd(b.node, b.offset);
  return range;
}

/** 문장을 한 덩어리로 감쌀 수 있을 때만(시작·끝 글자가 같은 부모 안) Range를 돌려준다 — 링크 중간에서 시작하는 문장 등은 뺀다 */
export function sentenceRange(pieces: Piece[], sentence: KeySentence): Range | null {
  const range = textRange(pieces, sentence.start, sentence.end);
  return range && range.startContainer.parentNode === range.endContainer.parentNode ? range : null;
}

/** 글자 절반 이상이 링크인 줄(관련 글 목록 등)은 본문 문장이 아니다 */
export function isLinkHeavy(el: HTMLElement): boolean {
  let linkChars = 0;
  el.querySelectorAll("a").forEach((anchor) => {
    linkChars += anchor.textContent?.length ?? 0;
  });
  return linkChars > (el.textContent ?? "").length * 0.5;
}

export function bodyBlocks(root: HTMLElement, skip: string = BODY_SKIP): HTMLElement[] {
  const out: HTMLElement[] = [];
  for (const el of root.querySelectorAll<HTMLElement>(BODY_BLOCKS)) {
    if (el.closest(skip) || el.querySelector("p, li, ul, ol, table")) continue;
    if (el.offsetParent === null || isLinkHeavy(el)) continue;
    out.push(el);
  }
  return out;
}

/** 블록마다 몇 번째 소제목(h2) 아래인지 */
export function sectionsOf(root: HTMLElement, blocks: HTMLElement[]): number[] {
  // 넘겨 보는 칸(사건 안내)은 단계마다 소제목 하나로 센다
  const heads = [...root.querySelectorAll("h2, [data-section-head]")];
  let h = 0;
  return blocks.map((block) => {
    while (h < heads.length && heads[h].compareDocumentPosition(block) & Node.DOCUMENT_POSITION_FOLLOWING) h += 1;
    return h;
  });
}

/** 감쌀 수 있는 문장만 — 처음부터 후보에서 뺀다 */
export function wrappableSentences({ text, pieces }: BlockText): KeySentence[] {
  return splitSentences(text).filter((sentence) => sentenceRange(pieces, sentence) !== null);
}

/** 감싼 span을 벗기고 글자 노드를 다시 합친다 */
export function unwrap(el: HTMLElement) {
  const parent = el.parentNode;
  el.replaceWith(...el.childNodes);
  parent?.normalize();
}

/** 넘겨 보거나 접어 둔 칸(CaseStoryStage) 안의 글로 이동할 때 그 단계를 먼저 연다 — 화면을 움직이기 전에 부른다 */
export const REVEAL_EVENT = "daom:reveal";
export function revealInPanel(el: Element) {
  if (el.closest("[data-chapter]")) el.dispatchEvent(new CustomEvent(REVEAL_EVENT, { bubbles: true }));
}

export function reducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
