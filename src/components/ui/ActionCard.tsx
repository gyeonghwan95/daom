import Link from "next/link";
import type { ReactNode } from "react";

type ActionCardProps = {
  href: string;
  children: ReactNode;
  className?: string;
  media?: boolean;
  external?: boolean;
};

function isExternalHref(href: string): boolean {
  return href.startsWith("http://") || href.startsWith("https://");
}

export function ActionCard({
  href,
  children,
  className = "",
  media = false,
  external,
}: ActionCardProps) {
  const classes = [
    "card-action",
    media ? "card-action--media" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
  const openExternal = external ?? isExternalHref(href);

  if (openExternal || href.startsWith("#")) {
    return (
      <a
        href={href}
        className={classes}
        {...(openExternal
          ? { target: "_blank", rel: "noopener noreferrer" }
          : {})}
      >
        {children}
      </a>
    );
  }

  return (
    <Link href={href} className={classes}>
      {children}
    </Link>
  );
}
