import type { ServiceFaq } from "@/types/service";
import type { ContentTable } from "@/lib/pageData/types";

export type LocalLandingPageType =
  | "service-region"
  | "region-hub"
  | "keyword-hub"
  | "neighborhood-hub"
  | "conversion"
  | "court-registry"
  | "business-zone"
  | "real-estate-dev"
  | "preservation-registration"
  | "public-agency-registration"
  | "selection-hub"
  | "search-intent"
  | "lecture"
  | "business"
  | "counsel-intent"
  | "corporate-intent"
  | "building-intent"
  | "special-entity-intent"
  | "b2b-collaboration"
  | "consult-landing";

export type LocalLandingConfig = {
  /** URL 경로 (예: 부산상속등기) */
  slug: string;
  pageType?: LocalLandingPageType;
  /** keyword-hub 전용 콘텐츠 키 (기본값: slug) */
  keywordKey?: string;
  /** neighborhood-hub 전용 콘텐츠 키 (기본값: slug) */
  neighborhoodKey?: string;
  /** region-hub에서 연결할 동네 법무사 페이지 slug */
  linkedNeighborhoodSlugs?: string[];
  serviceSlug: string;
  regionKey: string;
  /** H1·타이틀용 (예: 해운대구) */
  regionLabel: string;
  neighborhoods: string[];
  /** 페이지별 고유 상담 사례 각도 */
  caseAngle?: string;
  /** 관련 사례 MDX slug (optional) */
  relatedCaseSlug?: string;
  institutionKey?: string;
  conversionKey?: string;
  businessZoneKey?: string;
  realEstateDevKey?: string;
};

export type LocalLandingJurisdictionGuide = {
  title: string;
  address?: string;
  accessNote?: string;
  jurisdictionNote: string;
  practicalNotes: string[];
};

export type LocalLandingConsultationCase = {
  title: string;
  summary: string;
  href?: string;
};

export type LocalLandingPage = {
  slug: string;
  path: string;
  pageType: LocalLandingPageType;
  serviceSlug: string;
  title: string;
  h1: string;
  /** SEO title (keyword-hub 등에서 직접 지정) */
  metaTitle?: string;
  description: string;
  /** 상단 요약·히어로용 문단 (keyword-hub) */
  summaryParagraphs?: string[];
  /** 비용 변동 요인 (keyword-hub) */
  costFactors?: string[];
  /** 동네 생활권 설명 (neighborhood-hub) */
  neighborhoodLivingArea?: string;
  primaryKeywords?: string[];
  regionLabel: string;
  regionKey: string;
  neighborhoods: string[];
  problemStatement: string;
  whenNeeded: string[];
  jurisdictionGuide: LocalLandingJurisdictionGuide;
  consultationCase: LocalLandingConsultationCase;
  consultationCases: LocalLandingConsultationCase[];
  legalIssues: string[];
  precautions: string[];
  procedures: string[];
  proceduresTitle?: string;
  documents: string[];
  documentsTitle?: string;
  /** 서류 목록 위에 먼저 읽히는 답 한 문단 */
  documentsLead?: string;
  costGuide: string;
  faqs: ServiceFaq[];
  lawyerOpinion: string;
  directionsNote: string;
  ctaDescription: string;
  relatedBlogHrefs: { href: string; label: string }[];
  relatedServiceLinks: { href: string; label: string }[];
  relatedRegionLinks: { href: string; label: string }[];
  breadcrumbParent?: { href: string; label: string };
  extraPageSections?: {
    id?: string;
    title: string;
    body: string;
    items?: string[];
    table?: ContentTable;
    links?: { href: string; label: string }[];
    /** 사무소가 직접 찍은 사진(관할 등기소·구청 등) */
    images?: { src: string; alt: string; caption: string }[];
    /** 답변 우선 페이지에서 도입 바로 뒤에 먼저 그릴 섹션(id 필수) */
    lead?: boolean;
  }[];
  /** 역세권 Entity 섹션 (기존 Host에만 추가, 신규 URL 아님) */
  stationSections?: {
    id: string;
    title: string;
    body: string;
    items?: string[];
    links?: { href: string; label: string }[];
  }[];
};
