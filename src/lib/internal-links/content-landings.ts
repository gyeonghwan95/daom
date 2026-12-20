import type { PageRelatedLink } from "@/lib/pageData/types";

/** 사례·FAQ·블로그가 전용 업무 안내로 이어지게 하는 대표 링크 */
export const CASE_LANDING_LINKS: Record<string, PageRelatedLink[]> = {
  "gijang-land-inheritance-case": [
    { href: "/기장토지상속등기", label: "기장 토지 상속등기" },
    { href: "/기장군상속등기", label: "기장군 상속등기" },
    { href: "/부산상속등기", label: "부산 상속등기" },
  ],
  "haeundae-inheritance-registration-case": [
    { href: "/해운대구상속등기", label: "해운대구 상속등기" },
    { href: "/부산상속등기", label: "부산 상속등기" },
    { href: "/해외거주상속인", label: "해외 거주 상속인" },
    { href: "/부산외국인상속등기", label: "부산 외국인 상속등기" },
  ],
  "suyeong-mortgage-cancellation-case": [
    { href: "/부산근저당말소등기", label: "부산 근저당말소등기" },
    { href: "/수영구부동산등기", label: "수영구 부동산등기" },
  ],
  "namgu-lease-registration-order-case": [
    { href: "/부산임차권등기명령", label: "부산 임차권등기명령" },
    { href: "/남구부동산등기", label: "남구 부동산등기" },
  ],
  "suyeong-company-establishment-case": [
    { href: "/수영구법인설립등기", label: "수영구 법인설립등기" },
    { href: "/부산법인설립등기", label: "부산 법인설립등기" },
  ],
  "yeonje-director-change-case": [
    { href: "/연제구임원변경등기", label: "연제구 임원변경등기" },
    { href: "/부산임원변경등기", label: "부산 임원변경등기" },
  ],
  "centum-ownership-transfer-case": [
    { href: "/부산소유권이전등기", label: "부산 소유권이전등기" },
    { href: "/센텀부동산등기", label: "센텀 부동산등기" },
  ],
  "dongnae-qualified-acceptance-consultation": [
    { href: "/동래구한정승인", label: "동래구 한정승인" },
    { href: "/부산한정승인", label: "부산 한정승인" },
  ],
  "yeonje-family-inheritance-renunciation-case": [
    { href: "/연제구상속포기", label: "연제구 상속포기" },
    { href: "/부산상속포기", label: "부산 상속포기" },
  ],
  "jaesong-inheritance-renunciation-consultation": [
    { href: "/부산상속포기", label: "부산 상속포기" },
    { href: "/해운대구상속포기", label: "해운대구 상속포기" },
  ],
  "busanjin-salary-rehabilitation-case": [
    { href: "/부산개인회생", label: "부산 개인회생" },
  ],
  "busan-personal-rehabilitation-consultation": [
    { href: "/부산개인회생", label: "부산 개인회생" },
  ],
};

export const FAQ_LANDING_LINKS: Record<string, PageRelatedLink[]> = {
  "capital-increase-registration-faq": [
    { href: "/부산유상증자등기", label: "부산 유상증자등기" },
    { href: "/부산법인등기", label: "부산 법인등기" },
  ],
  "corporate-address-change-faq": [
    { href: "/부산본점이전등기", label: "부산 본점이전등기" },
  ],
  "jeonse-registration-faq": [
    { href: "/부산전세권설정등기", label: "부산 전세권설정등기" },
    { href: "/부산임차권등기명령", label: "부산 임차권등기명령" },
  ],
  "real-estate-divorce-registration": [
    { href: "/부산이혼재산분할등기", label: "부산 이혼재산분할등기" },
  ],
  "multiple-heirs-inheritance-registration": [
    { href: "/상속재산분할협의서준비", label: "상속재산분할협의서 준비" },
    { href: "/부산상속재산분할법무사", label: "부산 상속재산분할 법무사" },
    { href: "/부산상속등기", label: "부산 상속등기" },
  ],
  "director-change-deadline-faq": [
    { href: "/부산임원변경등기", label: "부산 임원변경등기" },
    { href: "/부산임원임기만료등기", label: "부산 임원 임기만료 등기" },
  ],
  "company-establishment-documents-faq": [
    { href: "/부산법인설립등기", label: "부산 법인설립등기" },
  ],
  "gift-registration-faq": [{ href: "/부산증여등기", label: "부산 증여등기" }],
  "ownership-transfer-documents": [
    { href: "/부산소유권이전등기", label: "부산 소유권이전등기" },
  ],
  "inheritance-registration-cost": [
    { href: "/부산상속등기", label: "부산 상속등기" },
    { href: "/상속등기비용", label: "상속등기 비용" },
  ],
  "inheritance-registration-with-mortgage": [
    { href: "/부산상속등기", label: "부산 상속등기" },
    { href: "/부산근저당말소등기", label: "부산 근저당말소등기" },
  ],
  "when-to-file-inheritance-registration": [
    { href: "/상속등기기간", label: "상속등기 기간" },
    { href: "/부산상속등기", label: "부산 상속등기" },
    { href: "/부산상속포기", label: "부산 상속포기" },
    { href: "/부산한정승인", label: "부산 한정승인" },
    { href: "/faq/inheritance-renunciation-deadline", label: "상속포기 기한 FAQ" },
    { href: "/faq/qualified-acceptance-procedure", label: "한정승인 절차 FAQ" },
  ],
  "who-needs-inheritance-registration": [
    { href: "/부산상속등기", label: "부산 상속등기" },
  ],
  "what-is-inheritance-renunciation": [
    { href: "/부산상속포기", label: "부산 상속포기" },
  ],
  "inheritance-renunciation-deadline": [
    { href: "/부산상속포기", label: "부산 상속포기" },
  ],
  "inheritance-renunciation-family-effect": [
    { href: "/부산상속포기", label: "부산 상속포기" },
  ],
  "renouncing-share-vs-full-renunciation": [
    { href: "/부산상속포기", label: "부산 상속포기" },
  ],
  "what-is-qualified-acceptance": [
    { href: "/부산한정승인", label: "부산 한정승인" },
  ],
  "qualified-acceptance-procedure": [
    { href: "/부산한정승인", label: "부산 한정승인" },
  ],
  "qualified-acceptance-vs-simple-acceptance": [
    { href: "/부산한정승인", label: "부산 한정승인" },
  ],
  "when-to-choose-qualified-acceptance": [
    { href: "/부산한정승인", label: "부산 한정승인" },
  ],
  "personal-rehabilitation-eligibility-faq": [
    { href: "/부산개인회생", label: "부산 개인회생" },
  ],
  "personal-rehabilitation-documents-faq": [
    { href: "/부산개인회생", label: "부산 개인회생" },
  ],
  "personal-rehabilitation-duration-faq": [
    { href: "/부산개인회생", label: "부산 개인회생" },
  ],
  "personal-rehabilitation-credit-faq": [
    { href: "/부산개인회생", label: "부산 개인회생" },
  ],
  "who-can-file-bankruptcy-faq": [{ href: "/부산개인파산", label: "부산 개인파산" }],
  "bankruptcy-discharge-faq": [{ href: "/부산개인파산", label: "부산 개인파산" }],
  "bankruptcy-vs-rehabilitation-faq": [
    { href: "/개인회생파산", label: "개인회생·파산 비교" },
    { href: "/부산개인회생", label: "부산 개인회생" },
    { href: "/부산개인파산", label: "부산 개인파산" },
  ],
  "preservation-registration-faq": [
    { href: "/부산신축건물보존등기", label: "부산 신축건물 보존등기" },
  ],
  "public-agency-registration-faq": [
    { href: "/공공기관등기업무", label: "공공기관 등기업무" },
  ],
  "lawyer-fee-and-remote-faq": [
    { href: "/부산법무사보수", label: "부산 법무사 보수" },
  ],
  "how-to-book-consultation-faq": [
    { href: "/부산법률상담", label: "부산 법률상담" },
    { href: "/부산법무사방문상담", label: "부산 법무사 방문상담" },
    { href: "/location", label: "오시는 길" },
  ],
};

export const BLOG_LANDING_LINKS: Record<string, PageRelatedLink[]> = {
  "corporate-name-change-registration": [
    { href: "/부산상호변경등기", label: "부산 상호변경등기" },
  ],
  "corporate-purpose-change-registration": [
    { href: "/부산사업목적변경등기", label: "부산 사업목적변경등기" },
  ],
  "head-office-move-in-out-district": [
    { href: "/부산본점이전등기", label: "부산 본점이전등기" },
  ],
  "mortgage-cancellation-risks": [
    { href: "/부산근저당말소등기", label: "부산 근저당말소등기" },
  ],
  "overseas-heir-inheritance-busan": [
    { href: "/해외거주상속인", label: "해외 거주 상속인" },
    { href: "/부산외국인상속등기", label: "부산 외국인 상속등기" },
  ],
  "minor-heir-inheritance-guide": [
    { href: "/미성년상속인", label: "미성년 상속인" },
    { href: "/부산상속등기", label: "부산 상속등기" },
  ],
  "jeonse-right-vs-lease-registration-order": [
    { href: "/부산전세권설정등기", label: "부산 전세권설정등기" },
    { href: "/부산임차권등기명령", label: "부산 임차권등기명령" },
  ],
  "joint-ownership-registration-cautions": [
    { href: "/부산공동명의등기", label: "부산 공동명의등기" },
    { href: "/부산지분이전등기", label: "부산 지분이전등기" },
  ],
  "delaying-inheritance-registration-risks": [
    { href: "/상속등기기간", label: "상속등기 기간" },
    { href: "/부산상속등기", label: "부산 상속등기" },
  ],
  "missed-director-term-expiry": [
    { href: "/부산임원임기만료등기", label: "부산 임원 임기만료 등기" },
    { href: "/부산임원변경등기", label: "부산 임원변경등기" },
  ],
  "startup-corporate-registration-checklist": [
    { href: "/부산유상증자등기", label: "부산 유상증자등기" },
    { href: "/부산본점이전등기", label: "부산 본점이전등기" },
    { href: "/창업법무", label: "창업법무" },
  ],
  "new-apartment-ownership-transfer": [
    { href: "/부산신축아파트소유권이전등기", label: "부산 신축아파트 소유권이전등기" },
  ],
  "delayed-ownership-transfer-after-balance": [
    { href: "/부산잔금일법무사", label: "부산 잔금일 법무사" },
    { href: "/부산소유권이전등기", label: "부산 소유권이전등기" },
  ],
  "jeonse-deposit-return-certified-mail": [
    { href: "/내용증명작성준비", label: "내용증명 작성 준비" },
    { href: "/부산임차권등기명령", label: "부산 임차권등기명령" },
  ],
  "loan-repayment-claim-documents": [
    { href: "/부산지방법원지급명령", label: "부산지방법원 지급명령" },
    { href: "/부산지방법원채권회수", label: "부산 채권회수" },
  ],
  "complaint-filing-required-materials": [
    { href: "/민사소송", label: "민사소송 안내" },
    { href: "/부산답변서작성", label: "답변서 작성 안내" },
  ],
  "inheritance-division-agreement-cautions": [
    { href: "/상속재산분할협의서준비", label: "상속재산분할협의서 준비" },
    { href: "/부산상속재산분할법무사", label: "부산 상속재산분할 법무사" },
  ],
  "corporate-registration-penalty-cases": [
    { href: "/부산본점이전등기", label: "부산 본점이전등기" },
    { href: "/부산임원변경등기", label: "부산 임원변경등기" },
  ],
  "director-change-registration-deadline-penalty": [
    { href: "/부산임원변경등기", label: "부산 임원변경등기" },
  ],
  "director-change-registration-deadline-guide": [
    { href: "/부산임원변경등기", label: "부산 임원변경등기" },
  ],
  "certified-mail-before-sending": [
    { href: "/내용증명작성준비", label: "내용증명 작성 준비" },
  ],
  "payment-order-application-pre-check": [
    { href: "/부산지방법원지급명령", label: "부산지방법원 지급명령" },
    { href: "/situations/payment-order-certified-mail", label: "지급명령·내용증명·소장 선택" },
    { href: "/glossary/payment-order", label: "지급명령 용어" },
    { href: "/지급명령이의신청준비", label: "지급명령 이의신청 준비" },
  ],
  "gift-registration-pre-check": [
    { href: "/부산증여등기", label: "부산 증여등기" },
  ],
  "busan-company-establishment-documents": [
    { href: "/부산법인설립등기", label: "부산 법인설립등기" },
  ],
  "company-establishment-registration-checklist": [
    { href: "/부산법인설립등기", label: "부산 법인설립등기" },
  ],
  "one-person-company-establishment-checklist": [
    { href: "/부산법인설립등기", label: "부산 법인설립등기" },
  ],
  "ceo-address-change-registration": [
    { href: "/부산임원변경등기", label: "부산 임원변경등기" },
  ],
  "personal-rehabilitation-consultation-documents": [
    { href: "/부산개인회생", label: "부산 개인회생" },
  ],
  "salaried-worker-rehabilitation-eligibility": [
    { href: "/부산개인회생", label: "부산 개인회생" },
  ],
  "personal-rehabilitation-before-application": [
    { href: "/부산개인회생", label: "부산 개인회생" },
  ],
  "business-owner-rehabilitation-pre-check": [
    { href: "/부산개인회생", label: "부산 개인회생" },
  ],
  "bankruptcy-vs-personal-rehabilitation": [
    { href: "/부산개인회생", label: "부산 개인회생" },
    { href: "/부산개인파산", label: "부산 개인파산" },
  ],
  "bankruptcy-vs-discharge-difference": [
    { href: "/부산개인파산", label: "부산 개인파산" },
  ],
  "when-siblings-refuse-inheritance-registration": [
    { href: "/부산상속등기", label: "부산 상속등기" },
  ],
  "busan-inheritance-consultation-prep": [
    { href: "/부산상속등기", label: "부산 상속등기" },
  ],
  "busan-inheritance-registration-procedure-documents": [
    { href: "/부산상속등기", label: "부산 상속등기" },
  ],
  "inheritance-registration-documents-checklist": [
    { href: "/부산상속등기", label: "부산 상속등기" },
  ],
  "inheritance-registration-priority-after-parent-death": [
    { href: "/부산상속등기", label: "부산 상속등기" },
    { href: "/상속순위", label: "상속순위" },
  ],
  "three-months-after-death-inheritance": [
    { href: "/부산한정승인", label: "부산 한정승인" },
    { href: "/부산상속등기", label: "부산 상속등기" },
  ],
  "real-estate-ownership-transfer-procedure": [
    { href: "/부산소유권이전등기", label: "부산 소유권이전등기" },
  ],
  "when-to-consult-real-estate-registration-lawyer": [
    { href: "/부산부동산등기", label: "부산 부동산등기" },
  ],
  "when-seller-withholds-registration-documents": [
    { href: "/부산소유권이전등기", label: "부산 소유권이전등기" },
  ],
  "jeonse-right-cancellation-procedure": [
    { href: "/부산전세권설정등기", label: "부산 전세권설정등기" },
  ],
  "when-jeonse-right-registration-needed": [
    { href: "/부산전세권설정등기", label: "부산 전세권설정등기" },
  ],
  "busan-real-estate-registration-documents": [
    { href: "/부산부동산등기", label: "부산 부동산등기" },
    { href: "/등기부등본보는법", label: "등기부등본 보는 법" },
  ],
  "how-to-check-deceased-parent-debt": [
    { href: "/부모빚상속방법", label: "빚이 있을 때 상속방법" },
    { href: "/사망자재산채무조회", label: "사망자 재산·채무 조회" },
    { href: "/부산한정승인", label: "부산 한정승인" },
    { href: "/부산상속포기", label: "부산 상속포기" },
    { href: "/blog/inheritance-renunciation-vs-qualified-acceptance", label: "상속포기 vs 한정승인" },
    { href: "/situations/inheritance-unknown-debt", label: "빚이 있는지 모르는 상속" },
  ],
  "inheritance-renunciation-vs-qualified-acceptance": [
    { href: "/부산상속포기", label: "부산 상속포기" },
    { href: "/부산한정승인", label: "부산 한정승인" },
  ],
  "debt-collection-response-guide": [
    { href: "/부산개인회생", label: "부산 개인회생" },
    { href: "/부산개인파산", label: "부산 개인파산" },
  ],
  "centum-lawyer-visit-day-flow": [
    { href: "/부산법무사방문상담", label: "부산 법무사 방문상담" },
    { href: "/location", label: "오시는 길" },
    { href: "/부산법무사서류준비", label: "부산 법무사 서류 준비" },
  ],
  "busan-lawyer-recommend-office-consult": [
    { href: "/부산법무사", label: "부산 법무사" },
    { href: "/부산법무사상담", label: "부산 법무사 상담" },
    { href: "/부산법무사추천", label: "부산 법무사 추천" },
  ],
  "busan-lawyer-jurisdiction-checklist": [
    { href: "/부산법무사", label: "부산 법무사" },
    { href: "/부산법률상담", label: "부산 법률상담" },
    { href: "/부산법무사서류준비", label: "부산 법무사 서류 준비" },
  ],
  "busan-lawyer-consultation-documents": [
    { href: "/부산법무사상담", label: "부산 법무사 상담" },
    { href: "/부산법무사서류준비", label: "부산 법무사 서류 준비" },
    { href: "/location", label: "오시는 길" },
  ],
};

export function getCaseLandingLinks(slug: string): PageRelatedLink[] {
  return CASE_LANDING_LINKS[slug] ?? [];
}

export function getFaqLandingLinks(slug: string): PageRelatedLink[] {
  return FAQ_LANDING_LINKS[slug] ?? [];
}

export function getBlogLandingLinks(slug: string): PageRelatedLink[] {
  return BLOG_LANDING_LINKS[slug] ?? [];
}
