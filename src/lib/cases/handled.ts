/**
 * 사무소가 실제로 처리한 사건 기록인지 — slug가 -case이고 예시(illustrative) 표시가 없는 글만 센다.
 * 예시로 엮은 글이 '실제 처리 사례' 목록과 건수에 섞이지 않게 모든 화면이 이 함수를 쓴다(2026-12-28).
 */
export function isHandledCase(item: { slug: string; illustrative?: boolean }): boolean {
  return item.slug.endsWith("-case") && !item.illustrative;
}
