/**
 * 첫 문장에 '부산이 아니어도 괜찮습니다'를 두지 않는 페이지(2026-12-29).
 *
 * 측정(12-29 '부산법무사'·'부산 법무사'·'부산 한정승인 법무사' 화면): 네이버 관련질문이 다옴 글을 출처로 쓰면서,
 * 아래 앞 네 쪽의 소개 문장으로 본문 대신 이 공통 안내를 뽑아 갔다. H1보다 앞에 있는 첫 문장이기 때문이다.
 * 같은 안내를 2026-11-23에 뺀 /부산법무사무소는 같은 칸에서 본문 문장이 그대로 나온다.
 * 부산에 있는 법무사를 찾는 사람에게는 반대로 읽히는 문장이라, 본문 시작 안내와 '전 지역' 표시를 뺀다.
 * 비대면 진행 안내는 본문과 글 끝 카드에 그대로 있다.
 *
 * 재측정(2027-01-01): 먼저 고친 /부산법무사비교는 같은 칸에서 본문 문장으로 바뀌어 나왔다. 반면 /강서구상속등기는
 * '부산 상속 법무사'·'부산 상속전문 법무사' 네 화면 모두에서 아직 이 안내가 소개 문장으로 나와 마지막에 더했다.
 *
 * 앞 네 쪽과 /강서구상속등기는 순위 잠금 페이지(rank-frozen-paths)다. 순위가 있는 다른 '부산' 페이지는 다시 잰 뒤에 넓힌다.
 */
const LOCAL_LEAD_PATHS: ReadonlySet<string> = new Set([
  "/부산법무사비교",
  "/중부산등기소법인등기",
  "/blog/busan-lawyer-jurisdiction-checklist",
  "/부산진구한정승인",
  "/부산법무사서류준비",
  "/blog/busan-lawyer-consultation-documents",
  "/blog/busan-lawyer-recommend-office-consult",
  "/강서구상속등기",
]);

export function isLocalLeadPath(path?: string): boolean {
  if (!path) return false;
  let key = path;
  try {
    key = decodeURIComponent(path);
  } catch {
    /* 그대로 */
  }
  return LOCAL_LEAD_PATHS.has(key.normalize("NFC").replace(/\/$/, ""));
}
