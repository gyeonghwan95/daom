import { ViewTransition, type ReactNode } from "react";

/**
 * 페이지를 옮길 때 본문이 짧게 사라지고 새 본문이 아래에서 살짝 떠오른다(브라우저 View Transitions).
 * page.tsx 쪽(PageContainer·홈)에서만 감싼다 — layout에 두면 들어오고 나가는 일이 없어 움직이지 않는다.
 * 검색어 입력처럼 페이지 안에서 바뀌는 일에는 움직이지 않게 default="none".
 * 지원하지 않는 브라우저·움직임 줄이기에서는 평소처럼 바로 바뀐다(CSS 쪽에서 0초).
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page-enter" exit="page-exit" default="none">
      {children}
    </ViewTransition>
  );
}
