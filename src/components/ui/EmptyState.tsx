import type { ReactNode } from "react";

type EmptyStateProps = {
  title: ReactNode;
  description?: ReactNode;
  /** 다시 찾기·초기화 같은 다음 동작(Button·ButtonLink 등) */
  action?: ReactNode;
  className?: string;
};

/**
 * 검색·필터 결과가 없을 때의 안내. 빈 화면만 남지 않게 이유와 다음 동작을 함께 보인다.
 * role="status"라 화면 낭독기가 결과 없음을 읽어 준다.
 */
export function EmptyState({ title, description, action, className }: EmptyStateProps) {
  return (
    <div className={`empty-state${className ? ` ${className}` : ""}`} role="status">
      <svg
        className="empty-state__icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="11" cy="11" r="6.5" />
        <path d="m20 20-4.2-4.2M8.5 11h5" />
      </svg>
      <p className="empty-state__title">{title}</p>
      {description ? <p className="empty-state__desc">{description}</p> : null}
      {action ? <div className="empty-state__action">{action}</div> : null}
    </div>
  );
}
