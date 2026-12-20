import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "secondary";
type Size = "sm" | "md" | "lg";

type CommonProps = {
  variant?: Variant;
  size?: Size;
  /** 가로 전체 */
  block?: boolean;
  className?: string;
  children: ReactNode;
};

function buttonClass({
  variant = "primary",
  size = "md",
  block,
  className,
}: Omit<CommonProps, "children">) {
  return [
    variant === "primary" ? "btn-primary" : "btn-secondary",
    size === "sm" ? "btn--sm" : size === "lg" ? "btn--lg" : "",
    block ? "btn--block" : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");
}

type ButtonProps = CommonProps &
  Omit<ComponentProps<"button">, "className" | "children"> & {
    /** 전송 중: 버튼을 막고 돌림표와 loadingLabel을 보인다 */
    loading?: boolean;
    loadingLabel?: ReactNode;
  };

/** 사이트 공통 버튼 — 크기·비활성·전송 중 모양이 모든 폼에서 같다 */
export function Button({
  variant,
  size,
  block,
  className,
  children,
  loading,
  loadingLabel = "전송 중…",
  disabled,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClass({ variant, size, block, className })}
    >
      {loading ? (
        <>
          <span className="btn__spinner" aria-hidden="true" />
          {loadingLabel}
        </>
      ) : (
        children
      )}
    </button>
  );
}

type ButtonLinkProps = CommonProps &
  Omit<ComponentProps<typeof Link>, "className" | "children">;

/** 버튼 모양의 페이지 이동 링크 */
export function ButtonLink({
  variant,
  size,
  block,
  className,
  children,
  ...props
}: ButtonLinkProps) {
  return (
    <Link {...props} className={buttonClass({ variant, size, block, className })}>
      {children}
    </Link>
  );
}
