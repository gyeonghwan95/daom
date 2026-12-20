import type { CSSProperties } from "react";

/**
 * 홈 화면 등장 애니메이션의 순서 번호. [data-animate] 요소에 style로 붙이면
 * globals.css가 번호만큼 늦게(약 70ms 간격) 드러낸다.
 */
export function animateOrder(index: number): CSSProperties {
  return { "--i": index } as CSSProperties;
}
