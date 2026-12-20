import type { ReactNode } from "react";

type StaticCardProps = {
  children: ReactNode;
  className?: string;
  as?: "div" | "article" | "li" | "section";
};

export function StaticCard({
  children,
  className = "",
  as: Tag = "div",
}: StaticCardProps) {
  return (
    <Tag className={`card-static ${className}`.trim()}>{children}</Tag>
  );
}
