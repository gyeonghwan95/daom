/**
 * 상속 담당 두 쪽(/부산상속법무사, /부산상속전문법무사)의 첫 화면 글 나누기(2026-12-31).
 * 휴대폰 첫 화면이 사진과 제목으로 끝나 답·담당자·연락 방법이 보이지 않았다. 도입 문단의 글은 바꾸지 않고,
 * 첫 문장만 제목 바로 아래에 두고 나머지는 사진 뒤로 보낸다.
 */

/** 상황별 바로가기 네 개 — 같은 링크가 있던 '지금 상황에 가까운 안내' 목록에서는 뺀다(InheritanceChoiceCards) */
export const FIRST_SCREEN_CHOICES = [
  { href: "/부산상속등기", title: "집·땅 명의를 옮길 때", hint: "상속등기 · 취득세 6개월" },
  { href: "/부산상속포기", title: "빚이 더 많을 때", hint: "상속포기 · 안 날부터 3개월" },
  { href: "/부산한정승인", title: "재산도 빚도 있을 때", hint: "한정승인 · 안 날부터 3개월" },
  { href: "/사망자재산채무조회", title: "빚이 있는지 모를 때", hint: "재산·빚 조회 먼저" },
] as const;

/** '다. ' 뒤에서 문장을 나눈다. 조문 괄호 안의 마침표('2025. 1. 31.')는 '다.'로 끝나지 않아 갈라지지 않는다 */
export function splitSentences(paragraph: string): string[] {
  return paragraph
    .split(/(?<=다\.)\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

/** H1을 첫 쉼표에서 두 줄로 나눈다: 누구인지 / 무엇을 맡는지. 이어 붙이면 원래 제목과 같다 */
export function splitHeadline(h1: string): [string, string] {
  const at = h1.indexOf(", ");
  return at < 0 ? [h1, ""] : [h1.slice(0, at + 1), h1.slice(at + 2)];
}
