/**
 * 상담 창과 글 끝 카드에 보이는 "보신 글" 제목.
 * 업무 글이 아닌 화면(홈·연락처·검색·목록·약관)에서는 빈 값 — 고객이 읽지 않은 것을 읽은 글로 적지 않는다.
 */
const NO_TOPIC =
  /^\/(?:$|contact(?:\/|$)|search|privacy|terms|reviews|location|office|about|notices|공지사항|이용약관|개인정보처리방침|404|_not-found|admin|상담$|1분간편상담|busan-legal-map|(?:media|press|blog|cases|faq|tools|services|situations|glossary|resources|업무사례)$|업무사례\/(?:업무별|지역별)$)/;

const MAX = 70;

export function pageTopic(pathname: string, heading: string): string {
  let path = pathname;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    /* 깨진 주소는 그대로 본다 */
  }
  if (NO_TOPIC.test(path.length > 1 ? path.replace(/\/$/, "") : path)) return "";
  const text = heading.replace(/\s+/g, " ").trim();
  if (text.length <= MAX) return text;
  // 긴 제목은 줄표·세로줄 앞까지만, 그래도 길면 자른다
  const head = text.split(/\s[—–|｜]\s?|｜/)[0].trim();
  return head.length >= 6 && head.length <= MAX ? head : `${text.slice(0, MAX).trim()}…`;
}

/** 지금 화면의 큰제목 — 줄바꿈 태그가 있는 제목도 낱말이 붙지 않게 innerText로 읽는다 */
export function readPageHeading(): string {
  const h1 = document.querySelector<HTMLElement>("#main-content h1") ?? document.querySelector<HTMLElement>("h1");
  return (h1?.innerText || h1?.textContent || "").replace(/\s+/g, " ").trim();
}

/** 카카오톡·네이버톡톡 창에 붙여 넣을 첫 문장 — 보신 글과 핵심 문장 */
export function buildChatText(topic: string, lines: readonly string[]): string {
  return [`‘${topic}’ 글을 보고 문의드립니다.`, ...lines.map((line, i) => `${i + 1}. ${line}`)].join("\n");
}
