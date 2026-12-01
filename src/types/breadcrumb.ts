export type BreadcrumbItem = {
  label: string;
  href?: string;
};

/**
 * 브레드크럼 첫 칸(홈)의 표시 이름. '홈' 대신 사무소를 찾는 검색어와 같은 '부산 법무사'로 보여 준다(2026-12-01).
 * 모든 페이지에서 홈으로 가는 링크 이름이 되므로, 홈이 '부산 법무사' 안내라는 것을 사람과 검색엔진 모두 알 수 있다.
 */
export const HOME_BREADCRUMB_LABEL = "부산 법무사";

export function breadcrumbLabel(item: { label: string; href?: string }): string {
  return item.href === "/" && item.label === "홈" ? HOME_BREADCRUMB_LABEL : item.label;
}
