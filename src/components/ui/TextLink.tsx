import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type TextLinkProps = Omit<ComponentProps<"a">, "href" | "children"> & {
  href: string;
  children: ReactNode;
  /** 주변 글자색을 그대로 쓰고 밑줄만 보인다(작은 안내문·각주용) */
  quiet?: boolean;
};

function isExternal(href: string) {
  return /^https?:\/\//.test(href);
}

/**
 * 문장 속 글자 링크. 밑줄이 늘 보여 휴대폰(마우스 올림이 없는 화면)에서도 링크인 줄 안다.
 * 바깥 사이트는 새 창으로 열고, 새 창이라는 표시와 낭독 문구를 붙인다.
 */
export function TextLink({ href, children, quiet, className, ...props }: TextLinkProps) {
  const cls = ["text-link", quiet ? "text-link--quiet" : "", className ?? ""]
    .filter(Boolean)
    .join(" ");

  if (isExternal(href)) {
    return (
      <a {...props} href={href} className={cls} target="_blank" rel="noopener noreferrer">
        {children}
        <svg
          className="text-link__external"
          viewBox="0 0 12 12"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M4.5 2.5h5v5M9.5 2.5 3 9" />
        </svg>
        <span className="sr-only">(새 창)</span>
      </a>
    );
  }

  if (href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
    return (
      <a {...props} href={href} className={cls}>
        {children}
      </a>
    );
  }

  return (
    <Link {...props} href={href} className={cls}>
      {children}
    </Link>
  );
}
