/**
 * `/부산상속법무사` Champion 보강 모듈
 * - 역할: 등기·승인 방식 중 무엇을 볼지 가르는 입구. 전문·포기 절차 상세는 각 URL.
 * 검토일: busanInheritanceHubReviewedOn
 */
import type { ServiceFaq } from "@/types/service";

export const busanInheritanceHubReviewedOn = "2026-12-31";
export const busanInheritanceHubReviewedLabel = "2026년 12월 31일";

/** 렌더용 추가 요약 — 본문을 예고하기만 하는 문단은 두지 않는다(2026-12-30) */
export const championExtraSummaryParagraphs: string[] = [];

/** whenNeeded는 keyword-topics 본편만 사용 (중복 추가 금지) */
export const championExtraWhenNeeded: string[] = [];

/** 등기소와 가정법원의 차이는 본문 표(where-and-when)가 답하므로 FAQ로 되풀이하지 않는다(2026-12-31) */
export const championExtraFaqs: ServiceFaq[] = [];

export const championExtraRelatedLinks: { href: string; label: string }[] = [
  {
    href: "/부산상속재산분할법무사",
    label: "상속재산분할·협의분할 안내",
  },
  {
    href: "/부산상속후매매등기",
    label: "상속 후 매매등기 순서",
  },
  {
    href: "/미성년상속인",
    label: "미성년 상속인 안내",
  },
  {
    href: "/해외거주상속인",
    label: "해외 거주 상속인 안내",
  },
  {
    href: "/연락두절상속인",
    label: "연락두절 상속인 안내",
  },
  {
    href: "/오래된상속토지정리",
    label: "오래된 상속토지 정리",
  },
];
