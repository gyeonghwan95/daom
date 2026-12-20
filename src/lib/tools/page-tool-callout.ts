import { classifyArticleTopic } from "@/lib/article-visuals/topics";

/**
 * 본문 페이지 '핵심 요약' 안에 넣는 계산기 한 줄(2026-12-06).
 *
 * 왜: 관리자 '들어오지만 연락이 없는 페이지'를 점검해 보니 부모님 사망 직후·임원 변경·서류 준비 같은
 * 페이지가 이미 있는 기한·비용·서류 계산기로 이어지지 않았다. 날짜를 넣어 내 마감일을 보는 순간이
 * 가장 자연스럽게 상담으로 넘어가는 지점이라, 주제에 맞는 계산기 하나만 요약 상자 안에 둔다.
 *
 * - 페이지 주소·제목으로 주제를 고르는 기존 분류(classifyArticleTopic)를 그대로 쓴다.
 * - 계산기 페이지 자신과 그 계산기를 이미 품은 비용 페이지에는 넣지 않는다.
 * - 링크 한 줄만 더한다 — 제목·H1·주소는 건드리지 않는다.
 */
export type PageToolCallout = {
  href: string;
  /** 무엇을 넣으면 무엇이 나오는지 한 문장 */
  lead: string;
  /** 링크 글자 */
  cta: string;
  /**
   * 날짜 하나로 끝나는 기한 계산기 — 있으면 안내 줄 자리에서 날짜를 넣고 바로 남은 기간 타임라인을 펼친다(2026-12-20).
   * 계산기 코드는 날짜를 넣을 때만 불러온다(페이지 첫 로딩에 들어가지 않음).
   */
  inline?: InlineDeadlineConfig;
};

export type InlineDeadlineCalculator =
  | "inheritance-registration-deadline"
  | "inheritance-renunciation-deadline"
  | "director-change-penalty"
  | "head-office-move-deadline"
  | "jeonse-deposit-timeline";

export type InlineDeadlineConfig = {
  calculatorType: InlineDeadlineCalculator;
  /** 계산기 입력 이름(계산기 페이지 폼과 같은 이름) */
  field: "deathDate" | "knownDate" | "changeDate" | "moveDate" | "leaseEndDate";
  /** 날짜 칸 이름 */
  label: string;
  /** 캘린더 일정 이름 앞에 붙는 계산기 이름(계산기 페이지 카드 제목과 같게) */
  toolTitle: string;
};

const INHERITANCE_DEADLINE: PageToolCallout = {
  href: "/tools/inheritance-registration-deadline",
  lead: "사망일만 넣으면 상속포기·한정승인 3개월, 상속 취득세 6개월 마감일이 날짜로 나옵니다.",
  cta: "상속 기한 계산하기",
  inline: { calculatorType: "inheritance-registration-deadline", field: "deathDate", label: "사망일(상속개시일)", toolTitle: "상속등기 기한 계산기" },
};

const RENUNCIATION_DEADLINE: PageToolCallout = {
  href: "/tools/inheritance-renunciation-deadline",
  lead: "상속이 시작된 것을 안 날을 넣으면 상속포기·한정승인 신고 마감일이 나옵니다.",
  cta: "3개월 기한 계산하기",
  inline: { calculatorType: "inheritance-renunciation-deadline", field: "knownDate", label: "상속개시 있음을 안 날", toolTitle: "상속포기·한정승인 3개월 기한" },
};

const INHERITANCE_COST: PageToolCallout = {
  href: "/tools/inheritance-registration-cost",
  lead: "공시가격과 부동산 종류를 넣으면 상속 취득세와 등기신청수수료가 계산됩니다.",
  cta: "상속등기 비용 계산하기",
};

const OFFICER_DEADLINE: PageToolCallout = {
  href: "/tools/director-change-penalty-deadline",
  lead: "임기 만료일이나 취임일을 넣으면 2주 등기 마감일과 과태료 위험일이 나옵니다.",
  cta: "임원변경 기한 계산하기",
  inline: { calculatorType: "director-change-penalty", field: "changeDate", label: "임원 변경일(취임·사임·임기만료일)", toolTitle: "임원변경등기 과태료 위험일" },
};

const HEAD_OFFICE_DEADLINE: PageToolCallout = {
  href: "/tools/head-office-move-deadline",
  lead: "본점을 옮긴 날을 넣으면 2주 등기 마감일이 나옵니다.",
  cta: "본점이전 기한 계산하기",
  inline: { calculatorType: "head-office-move-deadline", field: "moveDate", label: "본점 이전일(사업장 이전일)", toolTitle: "본점이전등기 기한" },
};

const JEONSE_TIMELINE: PageToolCallout = {
  href: "/tools/jeonse-deposit-timeline",
  lead: "계약 만료일을 넣으면 보증금을 돌려받기 위해 언제 무엇을 해야 하는지 일정이 나옵니다.",
  cta: "보증금 대응 일정 보기",
  inline: { calculatorType: "jeonse-deposit-timeline", field: "leaseEndDate", label: "전세 계약 만료일", toolTitle: "전세보증금 반환 대응 일정" },
};

const REAL_ESTATE_DOCUMENTS: PageToolCallout = {
  href: "/tools/real-estate-documents-check",
  lead: "매매·증여·상속 중 내 경우를 고르면 준비할 서류 목록이 바로 나옵니다.",
  cta: "필요 서류 확인하기",
};

const SALE_COST: PageToolCallout = {
  href: "/소유권이전등기비용#cost-estimator",
  lead: "매매가격과 부동산 종류(주택이면 주택 수까지)를 넣으면 취득세·지방교육세·농어촌특별세와 등기신청수수료가 계산됩니다.",
  cta: "매매등기 비용 계산하기",
};

const CORP_SETUP_COST: PageToolCallout = {
  href: "/법인설립등기비용#cost-estimator",
  lead: "자본금과 본점 위치를 넣으면 등록면허세·지방교육세와 등기신청수수료가 계산됩니다.",
  cta: "법인설립 비용 계산하기",
};

/** 계산기를 이미 본문에 품고 있는 페이지 — 같은 계산기로 다시 보내지 않는다 */
const HAS_OWN_ESTIMATOR = new Set([
  "/소유권이전등기비용",
  "/부동산등기비용",
  "/상속등기비용",
  "/상속포기비용",
  "/한정승인비용",
  "/법인설립등기비용",
  "/법인등기비용",
  "/부산법무사비용",
]);

function decode(path: string): string {
  try {
    return decodeURIComponent(path).normalize("NFC");
  } catch {
    return path.normalize("NFC");
  }
}

export function pageToolCallout(rawPath: string, title?: string): PageToolCallout | null {
  if (!rawPath) return null;
  const path = decode(rawPath).replace(/\/$/, "") || "/";
  if (path === "/" || path.startsWith("/tools") || HAS_OWN_ESTIMATOR.has(path)) return null;

  const compact = path.replace(/[-_\s]/g, "");
  // 법인 대표자 사망은 상속보다 임원 변경 기한이 먼저다
  if (/대표자사망|대표이사사망/.test(compact)) return OFFICER_DEADLINE;
  // 임대인 사망·집주인 연락 두절은 세입자 쪽 이야기 — 상속 기한이 아니라 보증금 대응 일정
  if (/임대인|집주인|보증금|전세(?!권)/.test(compact)) return JEONSE_TIMELINE;
  // 전세권(등기된 권리) 용어·안내는 보증금 반환 일정과 다른 이야기다
  if (/jeonse-?right/i.test(compact)) return null;
  // 등기권리증 분실은 확인서면 문제라 비용·서류 계산기가 맞지 않는다
  if (/등기권리증|권리증/.test(compact)) return null;
  // 상속 취득세처럼 상속 쪽 세금 글은 마감일(6개월)이 핵심이다
  if (/상속|사망|부모님|고인/.test(compact) && /취득세|세금|신고/.test(compact)) return INHERITANCE_DEADLINE;
  // 영문 주소 FAQ(…-documents)는 주소만으로 서류 글인지 알 수 있다
  if (/documents|서류/.test(compact) && /ownership|transfer|real-?estate|소유권이전|매매|증여|부동산/.test(compact)) {
    return REAL_ESTATE_DOCUMENTS;
  }

  const { topic, intent } = classifyArticleTopic({ path, title });
  let pick: PageToolCallout | null = null;
  switch (topic.key) {
    case "inheritance":
    case "inheritance-registration":
      pick = intent === "cost" ? INHERITANCE_COST : INHERITANCE_DEADLINE;
      break;
    case "inheritance-renunciation":
    case "qualified-acceptance":
    case "renounce-or-qualified":
      pick = RENUNCIATION_DEADLINE;
      break;
    case "officer-change":
    case "nonprofit-change":
      pick = OFFICER_DEADLINE;
      break;
    case "head-office":
      pick = HEAD_OFFICE_DEADLINE;
      break;
    case "jeonse":
    case "lease-order":
      pick = JEONSE_TIMELINE;
      break;
    case "sale":
      // 기간·과태료 글에는 비용 계산기가 엇나간다
      pick =
        intent === "documents"
          ? REAL_ESTATE_DOCUMENTS
          : intent === "deadline" || intent === "penalty"
            ? null
            : SALE_COST;
      break;
    case "corp-establishment":
      pick = CORP_SETUP_COST;
      break;
    case "gift":
    case "real-estate":
    case "registry":
      pick = intent === "documents" ? REAL_ESTATE_DOCUMENTS : null;
      break;
    default:
      pick = null;
  }
  if (!pick) return null;
  // 계산기 페이지로 가는 링크가 지금 페이지 자신을 가리키지 않게
  if (decode(pick.href.split("#")[0]) === path) return null;
  return pick;
}
