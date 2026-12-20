import type { ToolCalculatorType } from "./types";

/**
 * 비용 안내 페이지 본문에 넣는 '내 경우 공과금 계산'.
 * 새 URL을 만들지 않고, 이미 비용 검색을 받는 페이지 안에서 바로 계산하고 견적 요청으로 이어지게 한다.
 * 금액은 법으로 정해진 세금·수수료·법원 실비만 계산하고, 법무사 보수는 사건을 보고 따로 안내한다.
 */
export type CostEstimatorKind = Extract<
  ToolCalculatorType,
  | "real-estate-sale-cost"
  | "company-establishment-cost"
  | "inheritance-registration-cost"
  | "inheritance-court-cost"
>;

export type CostEstimatorSpec = {
  kind: CostEstimatorKind;
  /** 탭·결과 제목에 쓰는 업무 이름 */
  label: string;
  /** 상담 신청서 업무 분야(`field=`) */
  inquiryField: string;
  /** 입력 전에 보이는 한 줄 안내 */
  lead: string;
  /** 보수 안내 — 보수가 무엇에 따라 달라지는지 */
  feeBasis: string;
};

export const COST_ESTIMATOR_SPECS: Record<CostEstimatorKind, CostEstimatorSpec> = {
  "real-estate-sale-cost": {
    kind: "real-estate-sale-cost",
    label: "매매 소유권이전",
    inquiryField: "real-estate-registration",
    lead: "계약서의 매매가격과 부동산 종류(주택이면 주택 수까지)를 넣으면 취득세·지방교육세·농어촌특별세와 등기신청수수료를 계산합니다. 토지·상가·오피스텔과 농지도 따로 계산합니다.",
    feeBasis: "보수는 부동산 개수, 대출(근저당 설정) 여부, 매도인 서류 준비 상태에 따라 정해집니다.",
  },
  "inheritance-registration-cost": {
    kind: "inheritance-registration-cost",
    label: "상속등기",
    inquiryField: "inheritance-registration",
    lead: "공시가격과 부동산 종류를 넣으면 상속 취득세와 등기신청수수료를 계산합니다.",
    feeBasis: "보수는 상속인 수, 부동산 개수와 소재지, 협의분할 여부에 따라 정해집니다.",
  },
  "company-establishment-cost": {
    kind: "company-establishment-cost",
    label: "법인설립",
    inquiryField: "corporate-registration",
    lead: "자본금과 본점 위치를 넣으면 등록면허세·지방교육세와 등기신청수수료를 계산합니다.",
    feeBasis: "보수는 자본금, 발기인·임원 수, 정관 작성 범위에 따라 정해집니다.",
  },
  "inheritance-court-cost": {
    kind: "inheritance-court-cost",
    label: "상속포기·한정승인",
    inquiryField: "inheritance-renunciation",
    lead: "신고하는 사람 수를 넣으면 가정법원에 내는 인지대와 송달료를 계산합니다.",
    feeBasis: "보수는 신고인 수, 미성년·해외 상속인 여부, 재산·채무 조사 범위에 따라 정해집니다.",
  },
};

/** 비용 안내 페이지 경로 → 보여 줄 계산(첫 번째가 기본 탭) */
const ESTIMATORS_BY_PATH: Record<string, CostEstimatorKind[]> = {
  "/소유권이전등기비용": ["real-estate-sale-cost"],
  "/부동산등기비용": ["real-estate-sale-cost", "inheritance-registration-cost"],
  "/상속등기비용": ["inheritance-registration-cost"],
  "/상속포기비용": ["inheritance-court-cost"],
  "/한정승인비용": ["inheritance-court-cost"],
  "/법인설립등기비용": ["company-establishment-cost"],
  "/법인등기비용": ["company-establishment-cost"],
  "/부산법무사비용": [
    "inheritance-registration-cost",
    "real-estate-sale-cost",
    "company-establishment-cost",
    "inheritance-court-cost",
  ],
};

export function getCostEstimatorKinds(path: string): CostEstimatorKind[] {
  let decoded = path;
  try {
    decoded = decodeURIComponent(path);
  } catch {
    // 이미 디코딩된 경로
  }
  return ESTIMATORS_BY_PATH[decoded] ?? [];
}

/** 업무 안내의 '비용이 달라지는 경우' 상자에서 이어 줄 계산 페이지(업무 이름 기준) */
const ESTIMATOR_PAGE_BY_SERVICE: Record<string, string> = {
  상속등기: "/상속등기비용",
  "해외 거주 상속인": "/상속등기비용",
  상속포기: "/상속포기비용",
  한정승인: "/한정승인비용",
  소유권이전등기: "/소유권이전등기비용",
  부동산등기: "/소유권이전등기비용",
  법인설립등기: "/법인설립등기비용",
};

/** 같은 페이지면 페이지 안 계산으로, 아니면 계산이 있는 비용 안내로 보낸다 */
export function getCostEstimatorHref(serviceName: string, currentSlug: string): string | null {
  const target = ESTIMATOR_PAGE_BY_SERVICE[serviceName];
  if (!target) return null;
  return target === `/${currentSlug}` ? "#cost-estimator" : `${target}#cost-estimator`;
}

/** 업무 안내 페이지(업무 코드) → 계산이 있는 비용 안내. 범위가 넓은 업무 코드(부동산등기 전반·법인등기 전반)는 넣지 않는다 */
const ESTIMATOR_TEASER_BY_SERVICE_SLUG: Record<string, { href: string; kind: CostEstimatorKind; anchor: string }> = {
  "inheritance-registration": { href: "/상속등기비용", kind: "inheritance-registration-cost", anchor: "상속등기 비용 계산하기" },
  "inheritance-renunciation": { href: "/상속포기비용", kind: "inheritance-court-cost", anchor: "상속포기 비용 계산하기" },
  "qualified-acceptance": { href: "/한정승인비용", kind: "inheritance-court-cost", anchor: "한정승인 비용 계산하기" },
  "ownership-transfer": { href: "/소유권이전등기비용", kind: "real-estate-sale-cost", anchor: "소유권이전 비용 계산하기" },
  "company-establishment": { href: "/법인설립등기비용", kind: "company-establishment-cost", anchor: "법인설립 비용 계산하기" },
};

export type CostEstimatorTeaser = { href: string; anchor: string; lead: string };

/** 계산이 없는 업무 안내 페이지에서 해당 업무 계산으로 이어 주는 짧은 안내 */
export function getCostEstimatorTeaser(path: string, serviceSlug?: string): CostEstimatorTeaser | null {
  if (!serviceSlug || getCostEstimatorKinds(path).length > 0) return null;
  let slug = path;
  try {
    slug = decodeURIComponent(path);
  } catch {
    // 이미 디코딩된 경로
  }
  slug = slug.replace(/^\//, "");
  // 재개발·후견은 계산할 법정 비용 구조가 달라 연결하지 않는다
  if (/재개발|후견/.test(slug)) return null;
  // 지역 이름만 붙은 법무사 안내는 한 업무로 좁히지 않고 업무별 계산으로 보낸다
  if (/법무사$/.test(slug) && !/상속|포기|한정|이전|매매|법인|설립|스타트업|등기|회생|파산/.test(slug)) {
    return {
      href: "/부산법무사비용#cost-estimator",
      anchor: "업무별 비용 계산하기",
      lead: "상속등기·매매 이전·법인설립·상속포기의 세금과 법원 실비를 업무별로 계산해 볼 수 있습니다.",
    };
  }
  const hit = ESTIMATOR_TEASER_BY_SERVICE_SLUG[serviceSlug];
  if (!hit) return null;
  return { href: `${hit.href}#cost-estimator`, anchor: hit.anchor, lead: COST_ESTIMATOR_SPECS[hit.kind].lead };
}
