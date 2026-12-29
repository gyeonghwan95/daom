/**
 * H1 → 도입 → 본문 답을 먼저 읽히게 하는 담당 페이지(2026-12-29).
 *
 * 측정(reports/naver-rank/head-goal-2026-12-29): '부산 상속 법무사'·'부산 상속전문 법무사'는 담당 페이지가 2쪽에 머물렀다.
 * 이 세 쪽은 도입 문단 뒤에 사건 정리표·사무소 카드·상담 카드가 약 2,000자 이어진 다음에야 본문이 나왔다.
 * 같은 검색어 1쪽의 사이트들은 H1에서 200자 안에 본문이 시작한다.
 * 그래서 이 목록의 페이지는 정리표와 사무소 카드를 본문 앞부분 뒤로 내린다. 글과 도구는 빼지 않고 순서만 바꾼다.
 *
 * 다른 검색어에서 순위가 있는 페이지는 넣지 않는다(/부산한정승인 4번째, /해운대법무사 2~3번째).
 * 이 세 쪽을 1~2주 뒤 다시 재서 올랐을 때만 넓힌다.
 */
const ANSWER_FIRST_PATHS: ReadonlySet<string> = new Set([
  "/부산상속법무사",
  "/부산상속포기",
  "/부산상속전문법무사",
]);

export function isAnswerFirstPath(path?: string): boolean {
  if (!path) return false;
  let key = path;
  try {
    key = decodeURIComponent(path);
  } catch {
    /* 그대로 */
  }
  return ANSWER_FIRST_PATHS.has(key.normalize("NFC").replace(/\/$/, ""));
}
