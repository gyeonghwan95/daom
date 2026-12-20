import type { ReactNode } from "react";

type DisclosureProps = {
  /** 닫혀 있을 때 보이는 단추 문구 (예: "관할 등기소 표 보기") */
  summary: ReactNode;
  /** 단추 옆 개수 표시 (예: 12 → "12") */
  count?: number;
  children: ReactNode;
  /** panel: 테두리 상자 전체가 접힘 / inline: 단추만 보이고 내용은 아래로 펼쳐짐 */
  variant?: "panel" | "inline";
  defaultOpen?: boolean;
  className?: string;
  bodyClassName?: string;
  id?: string;
};

/**
 * 접어 두는 상세 안내. 자바스크립트 없이 <details>로 동작하고, 접힌 내용도 HTML에 그대로 있어
 * 검색엔진·화면 낭독기가 읽는다. 첫 화면의 글 양을 줄이되 사실 정보는 지우지 않을 때 쓴다.
 */
export function Disclosure({
  summary,
  count,
  children,
  variant = "inline",
  defaultOpen = false,
  className = "",
  bodyClassName = "",
  id,
}: DisclosureProps) {
  return (
    <details
      id={id}
      className={`disclosure disclosure--${variant} ${className}`.trim()}
      open={defaultOpen || undefined}
    >
      <summary className="disclosure__summary">
        <span className="disclosure__label">{summary}</span>
        {typeof count === "number" ? (
          <span className="disclosure__count" aria-label={`${count}건`}>
            {count}
          </span>
        ) : null}
        <svg
          className="disclosure__chevron"
          viewBox="0 0 20 20"
          width="16"
          height="16"
          aria-hidden="true"
          focusable="false"
        >
          <path
            d="M5 7.5 10 12.5 15 7.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </summary>
      <div className={`disclosure__body ${bodyClassName}`.trim()}>{children}</div>
    </details>
  );
}
