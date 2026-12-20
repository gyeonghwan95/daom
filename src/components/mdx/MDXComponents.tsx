import type { MDXComponents } from "mdx/types";

import { TextLink } from "@/components/ui/TextLink";
import { extractTextContent, slugifySectionId } from "@/lib/section-nav/slugify";

export const mdxComponents: MDXComponents = {
  h2: ({ children, id: propsId, ...props }) => {
    const id = propsId ?? slugifySectionId(extractTextContent(children));

    return (
      <h2
        {...props}
        id={id}
        className="section-anchor mt-10 scroll-mt-[calc(var(--header-height)+1rem)] border-b border-beige-dark pb-2 text-xl font-semibold text-navy md:mt-12 md:text-2xl"
      >
        {children}
      </h2>
    );
  },
  h3: ({ children, ...props }) => (
    <h3 className="mt-6 text-lg font-semibold text-navy" {...props}>
      {children}
    </h3>
  ),
  p: ({ children, ...props }) => (
    <p className="mt-4 text-base leading-relaxed text-navy/80 md:text-lg" {...props}>
      {children}
    </p>
  ),
  ul: ({ children, ...props }) => (
    <ul
      className="mt-4 list-disc space-y-2 pl-5 text-base leading-relaxed text-navy/80"
      {...props}
    >
      {children}
    </ul>
  ),
  ol: ({ children, ...props }) => (
    <ol
      className="mt-4 list-decimal space-y-2 pl-5 text-base leading-relaxed text-navy/80"
      {...props}
    >
      {children}
    </ol>
  ),
  li: ({ children, ...props }) => (
    <li className="leading-relaxed" {...props}>
      {children}
    </li>
  ),
  strong: ({ children, ...props }) => (
    <strong className="font-semibold text-navy" {...props}>
      {children}
    </strong>
  ),
  // 본문 링크는 밑줄이 늘 보이게(휴대폰에는 마우스 올림이 없다). 바깥 사이트는 새 창 표시를 붙인다.
  a: ({ href, children, ...props }) => (
    <TextLink {...props} href={href ?? "#"}>
      {children}
    </TextLink>
  ),
  blockquote: ({ children, ...props }) => (
    <blockquote
      className="mt-4 border-l-4 border-navy/30 bg-beige px-4 py-3 text-base text-navy/80"
      {...props}
    >
      {children}
    </blockquote>
  ),
};
