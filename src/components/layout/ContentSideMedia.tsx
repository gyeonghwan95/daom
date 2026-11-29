import type { ReactNode } from "react";

type ContentSideMediaProps = {
  media?: ReactNode;
  /** compact: 업무 히어로 옆 사진. wide: 상담 문의처럼 사진이 더 큰 화면 */
  size?: "compact" | "wide";
  className?: string;
  children: ReactNode;
};

const COLUMNS = {
  compact:
    "lg:grid-cols-[minmax(0,1fr)_minmax(0,12.5rem)] lg:gap-7 xl:grid-cols-[minmax(0,1fr)_minmax(0,14rem)]",
  wide: "lg:grid-cols-[minmax(0,1fr)_minmax(0,18rem)] lg:gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]",
} as const;

/**
 * 옆 사진은 설명·버튼만 나란히 둔다.
 * 제목은 이 컴포넌트 밖에 두어, 아래 본문과 같은 폭을 유지한다.
 */
export function ContentSideMedia({
  media,
  size = "compact",
  className = "",
  children,
}: ContentSideMediaProps) {
  if (!media) {
    return className ? <div className={className}>{children}</div> : children;
  }

  return (
    <div className={`grid gap-5 sm:gap-6 lg:items-start ${COLUMNS[size]} ${className}`.trim()}>
      <div className="min-w-0">{children}</div>
      <div className="w-full lg:justify-self-end">{media}</div>
    </div>
  );
}
