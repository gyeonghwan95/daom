import type { ReactNode } from "react";
import { ActionCard } from "@/components/ui/ActionCard";
import { CardCue } from "@/components/ui/CardCue";

type InfoCardProps = {
  title?: string;
  children: ReactNode;
  variant?: "default" | "highlight" | "plain";
  className?: string;
  /** 같은 내용을 자세히 다룬 페이지가 있으면 카드 전체를 그 페이지로 잇는다(흰 면·그림자·이동 표시) */
  href?: string;
  /** href가 있을 때 카드 아래에 보이는 이동 문구 */
  cue?: string;
};

export function InfoCard({
  title,
  children,
  variant = "default",
  className = "",
  href,
  cue = "자세히 보기",
}: InfoCardProps) {
  if (href) {
    return (
      <ActionCard
        href={href}
        className={`card-action--cued flex h-full flex-col p-5 md:p-6 ${className}`.trim()}
      >
        {title ? <h3 className="readability-info-card__title">{title}</h3> : null}
        <div
          className={`flex min-h-0 flex-1 flex-col ${title ? "mt-3" : ""}`.trim()}
        >
          {children}
        </div>
        <CardCue>{cue}</CardCue>
      </ActionCard>
    );
  }

  const variantClass =
    variant === "highlight"
      ? "readability-info-card readability-info-card--highlight"
      : variant === "plain"
        ? "readability-info-card readability-info-card--plain"
        : "readability-info-card";

  return (
    <div className={`${variantClass} ${className}`.trim()}>
      {title ? <h3 className="readability-info-card__title">{title}</h3> : null}
      <div
        className={`flex min-h-0 flex-1 flex-col ${title ? "mt-3" : ""}`.trim()}
      >
        {children}
      </div>
    </div>
  );
}
