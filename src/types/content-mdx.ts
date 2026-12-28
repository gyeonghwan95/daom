import type { ContentRelations } from "@/types/content-relations";

export type ContentType = "blog" | "cases" | "faq" | "services";

export type ContentFrontmatter = ContentRelations & {
  title: string;
  description: string;
  date: string;
  category: string;
  tags: string[];
  slug: string;
  author: string;
  office: string;
  area?: string;
  caseCategory?: string;
  situationTags?: string[];
  region?: string;
  seoTitle?: string;
  seoDescription?: string;
  /** SEO 검색 의도 분류 (@/data/seo/types SearchIntentKind) */
  searchIntent?: string;
  /** 특정 사건 기록이 아니라 자주 맡는 업무 흐름을 엮은 예시(사례) — 화면에 예시라고 밝힌다 */
  illustrative?: boolean;
};

export type ContentMeta = ContentFrontmatter & {
  contentType: ContentType;
  href: string;
};
