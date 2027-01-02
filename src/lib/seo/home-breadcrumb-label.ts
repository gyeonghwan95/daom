import { keepsSiteSignals } from "@/data/seo/rank-frozen-paths";
import { HOME_BREADCRUMB_LABEL } from "@/types/breadcrumb";

/** 검색 결과에 나온 적이 있는 쪽은 2026-12-01부터 쓰던 첫 칸 이름을 그대로 둔다. */
const RANKED_HOME_LABEL = "부산 법무사";

/**
 * 쪽별 브레드크럼 첫 칸 이름. 화면(Breadcrumb)과 구조화 데이터(BreadcrumbList)가 같은 값을 쓴다.
 * 잠금 목록이 커서 클라이언트 묶음에 들어가지 않도록 서버 컴포넌트에서만 부르고, 값은 homeLabel로 넘긴다.
 */
export function homeBreadcrumbLabel(path: string | undefined): string {
  return keepsSiteSignals(path) ? RANKED_HOME_LABEL : HOME_BREADCRUMB_LABEL;
}
