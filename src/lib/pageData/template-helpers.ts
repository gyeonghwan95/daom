import type { BreadcrumbItem } from "@/types/breadcrumb";
import type { LocalLandingPageType } from "@/types/local-landing";
import type { SeoLandingPageType } from "@/lib/seo-landing/types";
import { getStandardContactLinks } from "./contact-links";
import { STANDARD_CTA_TEXT, STANDARD_CTA_TITLE } from "./constants";
import { capHubLinks, getHubNavigationLinks, isCoreHubSlug } from "@/lib/hub";
import { BUSAN_INHERITANCE_LOCAL_OWNER_SLUGS } from "@/lib/inheritance/journey";
import { getThematicInternalLinks } from "./internal-links";
import { isRankFrozen } from "@/data/seo/rank-frozen-paths";
import { getTopicChecklist } from "./topic-checklists";
import { classifyArticleTopic } from "@/lib/article-visuals/topics";
import type {
  PageCategory,
  PageConsultationExample,
  PageData,
  PageFaqItem,
  PageRelatedLink,
  PageSection,
} from "./types";

export function normalizeParagraphText(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

export function uniqueParagraphs(paragraphs: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of paragraphs) {
    const text = raw.trim();
    if (!text) continue;
    const key = normalizeParagraphText(text);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(text);
  }
  return out;
}

export function splitIntroParagraphs(
  intro: string,
  extras: string[] = [],
): string[] {
  const blocks = intro
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (blocks.length >= 2) {
    return uniqueParagraphs([...blocks, ...extras]).slice(0, 3);
  }

  if (intro.length > 220) {
    const sentences = intro.match(/[^.!?]+[.!?]+[\s]*/g) ?? [intro];
    const midpoint = Math.ceil(sentences.length / 2);
    const first = sentences.slice(0, midpoint).join("").trim();
    const second = sentences.slice(midpoint).join("").trim();
    const result = uniqueParagraphs([first, second, ...extras]);
    return result.length >= 2
      ? result.slice(0, 3)
      : uniqueParagraphs([intro, ...extras]).slice(0, 3);
  }

  const fallback =
    extras[0] ??
    "부산 해운대구·센텀에 위치한 다옴법무사사무소 안윤정 법무사가 절차·서류·비용을 항목별로 설명드립니다. 막막할수록 지금 무엇부터 해야 하는지부터 정리하는 것이 우선이라고 생각합니다.";
  return uniqueParagraphs([intro, fallback, ...extras.slice(1)]).slice(0, 3);
}

/**
 * '상담 포인트'에 보여 줄 항목 — 같은 문장이 이미 다른 섹션(예: 상담 전 확인할 내용)의 목록에 있으면 뺀다.
 * 한 페이지에서 같은 체크리스트가 두 번 보이면 자동 생성된 글처럼 읽힌다.
 */
export function distinctConsultationPoints(page: {
  consultationPoints: readonly string[];
  sections: readonly { items?: readonly string[] }[];
}): string[] {
  const used = new Set(
    page.sections.flatMap((section) => section.items ?? []).map(normalizeParagraphText),
  );
  return page.consultationPoints.filter(
    (point) => !used.has(normalizeParagraphText(point)),
  );
}

/**
 * 이미 화면에 나온 문장(shown)이 절반 이상을 차지하는 문단은 뺀다.
 * 핵심 요약과 '자세히 알아보기'가 같은 문장을 다시 보여 주지 않게 한다.
 */
export function dropParagraphsCoveredBy(
  paragraphs: readonly string[],
  shown: readonly string[],
): string[] {
  const keys = shown
    .map(normalizeParagraphText)
    .filter((key) => key.length >= 20);
  return paragraphs.filter((paragraph) => {
    const text = normalizeParagraphText(paragraph);
    if (!text) return false;
    let covered = 0;
    for (const key of keys) {
      if (text.includes(key)) covered += key.length;
    }
    // 요약 쪽 문장이 이 문단을 통째로 포함하는 경우도 반복이다
    const containedWhole = keys.some((key) => key.includes(text));
    return !containedWhole && covered / text.length < 0.5;
  });
}

/** Hero·요약·자세히 알아보기가 같은 문단을 반복하지 않도록 나눈다. */
export function partitionPageIntro(
  introParagraphs: readonly string[],
  options: {
    dedicatedConclusion?: string;
    h1: string;
    /** 순위 잠금 페이지는 예전 문장을 그대로 둔다 */
    path?: string;
  },
): {
  heroParagraphs: string[];
  summaryConclusion: string;
  bodyParagraphs: string[];
} {
  const unique = uniqueParagraphs(introParagraphs);
  const heroParagraphs = unique.slice(0, 2);
  const heroKeys = new Set(heroParagraphs.map(normalizeParagraphText));
  const dedicated = options.dedicatedConclusion?.trim();
  // 서두 문단을 이어 붙인 합본도 같은 문장의 반복이므로 요약·본문에서 뺀다
  const repeatsHero = (paragraph: string) => {
    const key = normalizeParagraphText(paragraph);
    if (heroKeys.has(key)) return true;
    return heroParagraphs.some((hero) => {
      const heroKey = normalizeParagraphText(hero);
      return heroKey.length >= 40 && key.includes(heroKey);
    });
  };
  const remainder = unique.filter((paragraph) => !repeatsHero(paragraph));
  const summaryConclusion =
    dedicated ||
    remainder[0] ||
    // 물음표로 끝나는 제목에 '에 대한'을 붙이면 '…하나요?에 대한'처럼 깨진다(2027-01-01)
    (/[?？]$/.test(options.h1.trim()) && !isRankFrozen(options.path ?? "")
      ? `${options.h1.trim()} 핵심 절차와 준비사항을 정리했습니다.`
      : `${options.h1}에 대한 핵심 절차와 준비사항을 정리했습니다.`);
  const summaryKey = normalizeParagraphText(summaryConclusion);
  const bodyParagraphs = unique.filter((paragraph) => {
    const key = normalizeParagraphText(paragraph);
    return !repeatsHero(paragraph) && key !== summaryKey;
  });
  return { heroParagraphs, summaryConclusion, bodyParagraphs };
}

export function capInternalLinks(
  links: PageRelatedLink[],
  options: { min?: number; max?: number } = {},
): PageRelatedLink[] {
  return capHubLinks(links, options);
}

function uniqueFaqs(faqs: PageFaqItem[]): PageFaqItem[] {
  return faqs.filter(
    (faq, index, arr) =>
      arr.findIndex((item) => item.question === faq.question) === index,
  );
}

const DISPUTE_TITLE = /분쟁|손해배상|소송|합의/;

export function defaultFaqs(title: string, region = "부산"): PageFaqItem[] {
  return [
    DISPUTE_TITLE.test(title)
      ? {
          question: `${title} 관련 서류는 어디서 준비하나요?`,
          answer: `다옴법무사사무소(해운대구 센텀)는 지급명령 신청서·소장·답변서 등 법원에 내는 서류의 작성과 제출 대행을 맡습니다. 상대방과의 협상·합의나 소송대리는 하지 않으며, 다툼이 크면 변호사 상담을 권합니다.`,
        }
      : {
          question: `${title} 상담은 어디서 받을 수 있나요?`,
          answer: `다옴법무사사무소는 해운대구 센텀에 있으며, ${region} 전역 사건을 전화·카카오톡·네이버 톡톡·방문(예약)으로 상담합니다.`,
        },
    {
      question: "비용은 어떻게 안내되나요?",
      answer:
        "업무 종류와 사건 복잡도, 부동산 가액이나 당사자 수 등에 따라 달라집니다. 서류를 확인한 뒤 법무사 수임료와 등기·법원 비용을 구분해 설명드립니다.",
    },
    {
      question: "방문 없이도 진행할 수 있나요?",
      answer:
        "가능한 사건은 서류를 우편·전자·카카오톡으로 받아 원격으로 진행합니다. 다만 상속·회생 등은 초기 상황 설명을 위해 상담을 권합니다.",
    },
  ];
}

/** 업무마다 상담에서 먼저 확인하는 것 — 예전에는 모든 업무에 '가족관계·재산·채무'를 써서 법인·선박 페이지와 어긋났다 */
const FIRST_CHECKS: [RegExp, string][] = [
  [/^(inheritance|inheritance-registration|inheritance-renunciation|qualified-acceptance|renounce-or-qualified|will|special-agent)$/, "가족관계·재산·채무와 기한"],
  [/^(corporate|corp-establishment|officer-change|head-office|nonprofit|nonprofit-change)$/, "법인 등기부·정관과 결의 날짜"],
  [/^(rehabilitation|bankruptcy)$/, "소득·채무·재산 현황"],
  [/^(lease-order|jeonse|jeonse-right)$/, "임대차계약서와 전입·확정일자, 등기부"],
  [/^(payment-order|provisional|execution|auction|deposit|litigation)$/, "증빙 자료와 상대방 정보, 관할 법원"],
  [/^(rename|guardianship|family-court)$/, "가족관계 서류와 신청 사유"],
  [/^(sale|gift|mortgage-release|mortgage-setting|preservation|demolition|building|ship|real-estate|registry|tax)$/, "등기부와 등기 원인 서류, 일정"],
];

export function defaultConsultationExample(title: string, path?: string): PageConsultationExample {
  const key = path ? classifyArticleTopic({ path, title }).topic.key : "general";
  const checks = FIRST_CHECKS.find(([re]) => re.test(key))?.[1] ?? "지금 상황과 기한";
  return {
    title: `${title} — 상담이 필요한 대표 상황`,
    body: `${title} 관련 문의에서는 ${checks}부터 확인합니다. 급한 기한이 있으면 우선순위를 정리하고, 준비 서류와 비용 구성을 항목별로 안내합니다. 일반적인 진행 흐름을 단순화한 예시이며 특정 의뢰 기록이 아닙니다.`,
  };
}

function textLength(page: PageData): number {
  return [
    page.intro,
    ...page.introParagraphs,
    ...page.procedures,
    ...page.documents,
    ...page.consultationPoints,
    page.consultationExample.body,
    ...page.faqs.flatMap((f) => [f.question, f.answer]),
    ...page.sections.flatMap((s) => [
      s.title,
      s.body,
      ...(s.items ?? []),
    ]),
  ].join("").length;
}

export function ensureMinContent(page: PageData, min = 2000): PageData {
  if (textLength(page) >= min) return page;
  // 두 번 불려도 같은 보강 섹션을 또 붙이지 않는다(createPageData와 각 빌더가 모두 부른다)
  if (page.sections.some((section) => section.title === "상담 시 확인하는 내용")) return page;

  const supplement = {
    title: "상담 시 확인하는 내용",
    body: `${page.title.split("｜")[0].trim()} 사건은 서류·관할·기한에 따라 진행 순서가 달라집니다. 다옴법무사사무소는 부산 해운대구·센텀에서 상속등기·부동산등기·법인등기·개인회생·파산 등을 다루며, 의뢰인 상황에 맞춰 절차와 비용을 알기 쉽게 설명합니다. 서류로 확인한 내용을 바탕으로 안내드립니다. 전화·카카오톡·네이버 톡톡으로 간단히 상황을 남겨 주시면 필요한 준비부터 차분히 정리해 드리겠습니다.`,
  };

  return {
    ...page,
    sections: [...page.sections, supplement],
    introParagraphs: splitIntroParagraphs(page.intro, [
      page.introParagraphs[1] ??
        "관할 등기소·법원과 제출 서류를 미리 정리하면 기한을 놓치거나 불필요한 보정을 줄일 수 있습니다.",
    ]),
  };
}

export type CreatePageDataInput = {
  slug: string;
  path: string;
  category: PageCategory;
  title: string;
  metaTitle: string;
  metaDescription: string;
  h1: string;
  intro: string;
  breadcrumbs: BreadcrumbItem[];
  introParagraphs?: string[];
  procedures?: string[];
  proceduresTitle?: string;
  documents?: string[];
  documentsTitle?: string;
  documentsLead?: string;
  consultationPoints?: string[];
  faqs?: PageFaqItem[];
  consultationExample?: PageConsultationExample;
  consultationExamples?: PageConsultationExample[];
  internalLinks?: PageRelatedLink[];
  sections?: PageSection[];
  primaryKeywords: string[];
  ogImage?: string;
  ctaTitle?: string;
  ctaText?: string;
  includeFaqSchema?: boolean;
  openGraphType?: "website" | "article";
  serviceSlug?: string;
  serviceSchemaName?: string;
  landingPageType?: LocalLandingPageType;
  regionKey?: string;
  seoLandingType?: SeoLandingPageType;
  intentSuffix?: string;
};

export function createPageData(input: CreatePageDataInput): PageData {
  const isHub = isCoreHubSlug(input.slug);
  const isGlossary = input.category === "glossary";
  const thematicLinks = isGlossary
    ? []
    : getThematicInternalLinks({
        slug: input.slug,
        path: input.path,
        category: input.category,
        serviceSlug: input.serviceSlug,
        landingPageType: input.landingPageType,
        regionKey: input.regionKey,
      });
  const hubLinks = isGlossary
    ? []
    : getHubNavigationLinks({
        slug: input.slug,
        path: input.path,
        category: input.category,
        title: input.title,
        serviceSlug: input.serviceSlug,
        landingPageType: input.landingPageType,
        regionKey: input.regionKey,
        seoLandingType: input.seoLandingType,
        intentSuffix: input.intentSuffix,
      });

  const isLocalHub =
    input.landingPageType === "region-hub" ||
    input.landingPageType === "neighborhood-hub";
  const isInheritanceOwner = BUSAN_INHERITANCE_LOCAL_OWNER_SLUGS.has(input.slug);
  const internalLinks = capHubLinks(
    [...(input.internalLinks ?? []), ...hubLinks, ...thematicLinks],
    {
      min: isGlossary ? 0 : isInheritanceOwner ? 6 : isHub ? 20 : isLocalHub ? 6 : 8,
      max: isGlossary ? 12 : isInheritanceOwner ? 10 : isHub ? 28 : isLocalHub ? 10 : 16,
    },
  );
  const providedFaqs = uniqueFaqs(input.faqs ?? []);
  const faqs = isGlossary
    ? providedFaqs
    : providedFaqs.length >= 3
      ? providedFaqs
      : uniqueFaqs([...providedFaqs, ...defaultFaqs(input.title)]).slice(0, 3);

  const useProvidedIntros =
    (input.slug === "부산상속법무사" || input.slug === "부산상속포기") &&
    (input.introParagraphs?.length ?? 0) >= 2;

  const hasProcedures = Boolean(input.procedures && input.procedures.length > 0);
  const hasDocuments = Boolean(input.documents && input.documents.length > 0);
  const fallback =
    isGlossary || (hasProcedures && hasDocuments)
      ? undefined
      : getTopicChecklist({ path: input.path, title: input.h1, serviceSlug: input.serviceSlug });
  const proceduresTitle =
    input.proceduresTitle ?? (hasProcedures ? undefined : fallback?.proceduresTitle);
  const documentsTitle =
    input.documentsTitle ?? (hasDocuments ? undefined : fallback?.documentsTitle);

  const page: PageData = {
    slug: input.slug,
    path: input.path,
    category: input.category,
    title: input.title,
    metaTitle: input.metaTitle,
    metaDescription: input.metaDescription,
    h1: input.h1,
    intro: input.intro,
    breadcrumbs: input.breadcrumbs,
    introParagraphs: uniqueParagraphs(
      useProvidedIntros
        ? input.introParagraphs!
        : splitIntroParagraphs(
            input.intro,
            input.introParagraphs ?? [],
          ),
    ),
    // 목록이 없으면 페이지 주제에 맞는 목록을 쓰고, 맞는 목록이 없으면 비워 둔다(화면에서 섹션을 숨긴다).
    // 예전의 공통 기본 목록은 선박·파산 페이지에도 '가족관계증명서(상속·가사 해당 시)'를 보여 줘서 없앴다.
    procedures: hasProcedures ? input.procedures! : (fallback?.procedures ?? []),
    documents: hasDocuments ? input.documents! : (fallback?.documents ?? []),
    ...(proceduresTitle ? { proceduresTitle } : {}),
    ...(documentsTitle ? { documentsTitle } : {}),
    ...(input.documentsLead ? { documentsLead: input.documentsLead } : {}),
    consultationPoints: input.consultationPoints ?? [],
    faqs,
    consultationExample:
      input.consultationExample ?? defaultConsultationExample(input.title, input.path),
    consultationExamples: input.consultationExamples,
    sections: input.sections ?? [],
    primaryKeywords: input.primaryKeywords,
    internalLinks,
    relatedLinks: [...internalLinks, ...getStandardContactLinks()],
    ctaTitle: input.ctaTitle ?? STANDARD_CTA_TITLE,
    ctaText: input.ctaText ?? STANDARD_CTA_TEXT,
    ogImage: input.ogImage,
    // 화면에 보이는 FAQ가 이 페이지 고유 질문 3개 이상일 때만 FAQPage를 내보낸다(템플릿 기본 질문으로 채운 페이지는 제외)
    includeFaqSchema:
      input.includeFaqSchema ?? (input.category === "faq" || (!isGlossary && providedFaqs.length >= 3)),
    openGraphType: input.openGraphType,
    serviceSlug: input.serviceSlug,
    ...(input.serviceSchemaName
      ? { serviceSchemaName: input.serviceSchemaName }
      : {}),
  };

  if (isGlossary) return page;
  return ensureMinContent(page);
}
