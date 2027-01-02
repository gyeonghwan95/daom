export type BreadcrumbItem = {
  label: string;
  href?: string;
};

/**
 * 브레드크럼 첫 칸(홈)의 표시 이름 — 사무소 이름으로 적는다(2027-01-01).
 * 2026-12-01에 모든 쪽(1,900여 쪽)을 '부산 법무사'로 통일했는데, 네이버 가이드는 노출 목적으로 같은 키워드를
 * 링크 문구에 반복하면 불이익을 받을 수 있다고 적는다(searchadvisor.naver.com/guide/report-seo).
 * "홈"도 쓰지 않는다 — 이동 경로 가이드가 일반 단어 대신 페이지를 설명하는 이름을 쓰라고 한다.
 */
export const HOME_BREADCRUMB_LABEL = "다옴법무사사무소";

export function breadcrumbLabel(
  item: { label: string; href?: string },
  homeLabel: string = HOME_BREADCRUMB_LABEL,
): string {
  return item.href === "/" && item.label === "홈" ? homeLabel : item.label;
}
