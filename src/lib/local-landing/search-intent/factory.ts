import type { ServiceFaq } from "@/types/service";
import type { SearchIntentContent, SearchIntentSeed } from "./types";
import { serviceLinkPath } from "@/lib/seo/service-path";
import { getTopicChecklist } from "@/lib/pageData/topic-checklists";

const OFFICE =
  "다옴법무사사무소(해운대·센텀)는 부산 전역 의뢰인의 등기·상속·법인·개인회생 상담을 진행합니다.";

const LAWYER_SCOPE_FAQ: ServiceFaq = {
  question: "법무사와 변호 업무는 어떻게 다른가요?",
  answer:
    "법무사는 변호 업무를 수행하는 직역이 아니며, 이 사무소는 소송대리를 수행하지 않습니다. 등기·비송 신청과 법원 제출서류 작성·제출 대행을 담당하므로, 상담 시 사건 성격부터 확인합니다.",
};

/** 받침 여부로 조사 선택(은/는, 을/를). 한글이 아니면 받침 없음으로 본다. */
function josa(word: string, withFinal: string, withoutFinal: string): string {
  const w = word.trim();
  const code = w.charCodeAt(w.length - 1) - 0xac00;
  const hasFinal = code >= 0 && code <= 11171 && code % 28 !== 0;
  return `${word}${hasFinal ? withFinal : withoutFinal}`;
}
const eunNeun = (w: string) => josa(w, "은", "는");
const eulReul = (w: string) => josa(w, "을", "를");

const INHERITANCE_SERVICES = new Set([
  "inheritance-registration",
  "inheritance-renunciation",
  "qualified-acceptance",
]);

/**
 * 상속 주제 페이지만 상속 전용 문구를 쓴다. serviceSlug가 상속이어도 수임료·보수 같은
 * 일반 페이지(label에 '상속' 없음)는 여러 업무 공통 문구를 유지한다.
 * mixed = 등기·포기·한정승인을 함께 다루는 페이지, registration = 상속등기 전용.
 */
function inheritanceTopic(seed: SearchIntentSeed): "mixed" | "registration" | null {
  if (!INHERITANCE_SERVICES.has(seed.serviceSlug) || !seed.label.includes("상속")) return null;
  return /포기|한정승인/.test(seed.focus) ? "mixed" : "registration";
}

const INHERITANCE_DOCS_FAQ: ServiceFaq = {
  question: "상담 전에 어떤 서류를 준비하면 좋나요?",
  answer:
    "처음에는 고인의 기본증명서·가족관계증명서와 알고 있는 재산·채무 메모만 있어도 상담할 수 있습니다. 인감증명서나 부동산 등기부·대장은 진행할 절차가 정해진 뒤 필요한 것만 안내해 드립니다.",
};

/** 추천 의도: 사무소 실적이 아니라 맡기기 전 비교할 수임 조건 */
const INHERITANCE_COMPARE_FAQ: ServiceFaq = {
  question: "상속 업무를 맡기기 전에 무엇을 비교하면 되나요?",
  answer:
    "담당 법무사가 직접 상담·검토하는지, 수임료에 포함된 일과 따로 드는 공과금·실비가 무엇인지, 원본 서류를 어떻게 전달하고 돌려받는지, 보정이나 한정승인 수리 뒤 청산 같은 후속 업무를 어디까지 맡는지 확인하세요. 같은 금액이라도 맡는 범위가 다를 수 있습니다.",
};

/** 법령: 가사소송법 제44조 제1항 제6호, 부동산등기법 제7조의3 (RegionCoverageSection과 같은 근거) */
const INHERITANCE_JURISDICTION_FAQ: ServiceFaq = {
  question: "부산에서 상속 신청은 어디에 하나요?",
  answer:
    "상속포기·한정승인은 고인의 마지막 주소지(상속개시지) 관할 가정법원에 신고합니다. 고인이 부산에 살았다면 부산가정법원입니다(가사소송법 제44조 제1항 제6호). 상속등기는 부동산 소재지 관할 등기소가 원칙이고, 상속·유증 등기는 관할이 아닌 등기소에서도 처리할 수 있습니다(부동산등기법 제7조의3).",
};

/** 법원·가정법원 업무의 '어디서 하나요' 답변 — 등기 업무는 기본 답변(등기소 목록)을 쓴다 */
const COURT_WHERE: ServiceFaq = {
  question: "부산에서는 어느 법원에 신청하나요?",
  answer:
    "지급명령·소송은 상대방 주소지 등 법이 정한 관할 법원, 가압류·강제집행은 대상 재산이나 채무자 주소지 관할 법원에 신청합니다. 부산은 부산지방법원 본원과 동부·서부지원으로 나뉘어 주소를 보고 확인합니다.",
};
const WHERE_BY_TOPIC: Partial<Record<string, ServiceFaq>> = {
  rehabilitation: {
    question: "개인회생은 어느 법원에 신청하나요?",
    answer: "주소지(또는 근무지 등) 관할 회생법원에 신청합니다. 부산·울산·경남 일부 지역은 부산회생법원 관할인 경우가 많아 주소를 보고 확인합니다.",
  },
  bankruptcy: {
    question: "개인파산은 어느 법원에 신청하나요?",
    answer: "주소지 관할 회생법원에 신청합니다. 부산에 사시면 부산회생법원이 관할인 경우가 많아 주소를 보고 확인합니다.",
  },
  "payment-order": COURT_WHERE,
  provisional: COURT_WHERE,
  execution: COURT_WHERE,
  litigation: COURT_WHERE,
  auction: {
    question: "경매 사건은 어디서 확인하나요?",
    answer: "부동산 소재지를 관할하는 법원(부산은 본원·동부지원·서부지원)에서 진행합니다. 사건번호로 매각물건명세서와 배당요구 종기를 확인합니다.",
  },
  deposit: {
    question: "공탁은 어디에 하나요?",
    answer: "공탁 원인에 따라 법이 정한 곳(채무 이행지 등)의 공탁소에 합니다. 부산은 지방법원 본원과 지원에 공탁 창구가 있어 사건 내용을 보고 확인합니다.",
  },
  "lease-order": {
    question: "임차권등기명령은 어느 법원에 신청하나요?",
    answer: "임차주택 소재지를 관할하는 지방법원·지원·시군법원에 신청합니다(주택임대차보호법 제3조의3).",
  },
  rename: {
    question: "개명은 어느 법원에 신청하나요?",
    answer: "개명할 사람의 주소지를 관할하는 가정법원에 신청합니다. 부산에 사시면 부산가정법원입니다.",
  },
  guardianship: {
    question: "성년후견은 어느 법원에 청구하나요?",
    answer: "후견을 받을 사람의 주소지를 관할하는 가정법원에 청구합니다. 부산에 사시면 부산가정법원입니다.",
  },
  "family-court": {
    question: "어느 법원에 청구하나요?",
    answer: "사건 종류에 따라 정해진 가정법원에 청구합니다. 부산 주소라면 부산가정법원인 경우가 많아 사건 내용을 보고 확인합니다.",
  },
};

function baseFaqs(seed: SearchIntentSeed): ServiceFaq[] {
  const k = seed.label;
  const faqs: ServiceFaq[] = [
    {
      // 2026-12-06: '검색 시'·'‘견적만’이 아니라' 같은 어색한 틀 문장을 방문자 질문 그대로의 말로 바꿨다
      // 이름이 이미 질문('…하나요', '…다를까')이면 질문이 두 번 겹치지 않게 주제어(focus)로 묻는다
      question: `${/(요|까|다)\??$/.test(k) ? seed.focus : k}, 무엇부터 확인해야 하나요?`,
      answer: "견적만 비교하기보다 서류·기한·관할·업무 범위가 내 사건에 맞는지 먼저 확인하는 편이 안전합니다. 필요한 절차와 준비물부터 정리해 보세요.",
    },
    {
      question: "법무사 수임료만 비교하면 되나요?",
      answer: inheritanceTopic(seed)
        ? "수임료와 공과금·실비를 구분해 확인하는 것이 좋습니다. 상속등기는 취득세·등록면허세·국민주택채권, 상속포기·한정승인은 인지대·송달료가 따로 듭니다. 최저 견적만 보면 보정·재접수·추가 서류 비용이 커질 수 있습니다."
        : "수임료와 등록면허세·취득세·국민주택채권 등 공과금·실비를 구분해 확인하는 것이 좋습니다. 최저 견적만 보면 보정·재접수·추가 서류 비용이 커질 수 있습니다.",
    },
    {
      question: "상담 전에 어떤 서류를 준비하면 좋나요?",
      answer: `${seed.focus}에 맞는 등기부·계약서·가족관계·법인 결의서류 등 핵심 자료를 준비하면 상담이 구체적입니다. 자료가 없어도 상황만 먼저 문의하실 수 있습니다.`,
    },
    {
      question: "부산에서 등기·신고는 어디서 하나요?",
      answer:
        "부동산 소재지·법인 본점·사건 유형에 따라 관할 등기소·법원이 달라집니다. 등기국·동부지원 등기과·남부산등기소·서부지원 등기과·북부산등기소와 부산가정법원·회생법원 등을 사건별로 확인합니다.",
    },
    {
      question: "처리 기간은 얼마나 걸리나요?",
      answer:
        "사건 유형·서류 완성도·보정 여부에 따라 달라집니다. 접수 전 준비 기간과 접수 후 처리 기간을 구분해 안내받는 것이 좋습니다.",
    },
    {
      question: "혼자 진행과 법무사 대행의 차이는 무엇인가요?",
      answer:
        "직접 하시면 비용은 줄일 수 있으나 서류 누락·기한·보정 대응 부담이 큽니다. 법무사에게 맡기면 신청서·첨부서류·전자신청·보정 안내를 체계적으로 진행하는 데 도움이 됩니다.",
    },
    {
      question: `${k} 관련해 자주 하는 실수는 무엇인가요?`,
      answer: `${seed.focus}에서 흔한 실수는 기한 착오, 서류 미비, 관할 오인, 비용 항목 혼동입니다. 아래 ‘자주 하는 실수’ 섹션과 체크리스트를 참고하세요.`,
    },
    {
      question: "전화·카카오톡 상담도 가능한가요?",
      answer:
        "가능합니다. 방문은 예약 후 이용해 주시고, 급한 서류·기한 확인은 전화·카카오톡·네이버 톡톡으로 먼저 문의해 주세요.",
    },
  ];

  // 상속 외 업무는 준비 서류·접수처 답변을 그 업무에 맞춘다(개인회생 페이지에 '법인 결의서류'·'등기소 목록'이 나오지 않게)
  const topical = topicChecklistFor(seed);
  if (topical && topical.documents.length >= 3) {
    faqs[2] = {
      question: "상담 전에 어떤 서류를 준비하면 좋나요?",
      answer: `${topical.documents.slice(0, 3).join(", ")} 정도만 있어도 상담이 구체적입니다. 자료가 없어도 상황만 먼저 문의하실 수 있습니다.`,
    };
  }
  const where = topical ? WHERE_BY_TOPIC[topical.topic] : undefined;
  if (where) faqs[3] = { question: where.question, answer: where.answer };

  if (inheritanceTopic(seed)) {
    // 법인 결의서류·법인 본점·회생법원 등 다른 업무 안내가 섞이지 않게 상속 전용으로 교체
    faqs[2] = INHERITANCE_DOCS_FAQ;
    faqs[3] = INHERITANCE_JURISDICTION_FAQ;
    if (seed.category === "recommend") faqs[0] = INHERITANCE_COMPARE_FAQ;
  }

  if (seed.includeLawyerScopeFaq) {
    faqs.splice(3, 0, LAWYER_SCOPE_FAQ);
  }

  return faqs.slice(0, seed.includeLawyerScopeFaq ? 9 : 8);
}

function defaultSearchIntents(seed: SearchIntentSeed): string[] {
  return [
    "비용·서류·기간을 한눈에 보려는 경우",
    `${seed.focus} 전에 준비물을 확인하려는 경우`,
    "직접 할지 법무사에게 맡길지 비교하려는 경우",
    "부산 관할 등기소·법원 위치를 확인하려는 경우",
    "후기·추천보다 절차와 위험을 먼저 알고 싶은 경우",
    "급하게 기한이 있어 상담 순서를 잡으려는 경우",
  ];
}

function defaultWhenNeeded(seed: SearchIntentSeed): string[] {
  return [
    `${seed.focus} 절차를 시작하기 전 전체 흐름을 잡고 싶을 때`,
    "필요서류·예상 비용·처리 기간을 미리 확인해야 할 때",
    inheritanceTopic(seed)
      ? "가족관계 서류와 재산·채무 자료를 어디서부터 모을지 모를 때"
      : "필요한 자료를 어디서부터 모을지 모를 때",
    "보정·반려·기한 도과 위험이 걱정될 때",
    "관할·접수 방법(창구·전자신청)을 확인해야 할 때",
  ];
}

function defaultDocuments(seed: SearchIntentSeed): string[] {
  if (inheritanceTopic(seed)) {
    return [
      "피상속인 기본증명서·가족관계증명서·혼인관계증명서",
      "알고 있는 재산·채무 메모(금융·부동산·대출)",
      "부동산 등기부등본·대장(상속등기를 할 때)",
      "상속인별 인감증명서·인감도장(협의분할서 작성 시)",
      "채무·금융자료(포기·한정승인 검토 시)",
    ];
  }
  // 상속 전용이 아닌 페이지는 주소·제목으로 고른 주제 목록을 쓴다(보수표 페이지에 상속 서류가 나오지 않게)
  const topical = topicChecklistFor(seed);
  if (topical) return topical.documents;
  switch (seed.serviceSlug) {
    case "inheritance-registration":
    case "inheritance-renunciation":
    case "qualified-acceptance":
      return [
        "피상속인 기본증명서·가족관계증명서·혼인관계증명서",
        "상속인별 인감증명서·인감도장(협의서 작성 시)",
        "부동산 등기부등본·건축물대장·토지대장",
        "상속재산분할협의서(해당 시)",
        "채무·금융자료(포기·한정승인 검토 시)",
      ];
    case "corporate-registration":
    case "company-establishment":
    case "director-change":
      return [
        "법인 등기사항전부증명서·정관",
        "주주총회·이사회 의사록(해당 시)",
        "취임·사임 승낙서, 인감·주민등록등본",
        "본점 소재지 증빙(이전 시)",
        "과태료·기한 관련 메모",
      ];
    case "personal-rehabilitation":
    case "bankruptcy":
      return [
        "신분증·주민등록등본",
        "소득·재산·부채 목록",
        "급여명세서·통장거래내역",
        "임대차·부동산·차량 관련 서류",
        "채권자 목록·독촉장(있는 경우)",
      ];
    case "ownership-transfer":
    case "real-estate-registration":
    default:
      return [
        "부동산 등기부등본(최신)",
        "매매·증여·임대 등 원인 계약서",
        "신분증·인감증명서(해당 시)",
        "취득세·등록면허세 관련 고지·메모",
        "건축물·토지 대장 등 공부 서류",
      ];
  }
}

function defaultProcedures(seed: SearchIntentSeed): string[] {
  const topic = inheritanceTopic(seed);
  if (topic === "mixed") {
    return [
      "상속등기인지, 상속포기·한정승인인지 먼저 정하고 관할(부동산 소재지 등기소 / 상속개시지 가정법원)을 확인합니다.",
      "가족관계 서류와 재산·채무 자료를 모읍니다(부동산 서류는 상속등기를 할 때).",
      "절차별 공과금(취득세·등록면허세 / 인지대·송달료)과 수임료를 나눠 확인합니다.",
      "신청서·첨부서류를 작성해 등기소 또는 가정법원에 접수합니다.",
      "보정 요청이 있으면 기한 안에 보완합니다. 상속등기는 등기 완료와 등기필정보를, 상속포기·한정승인은 가정법원의 수리 심판 고지를 확인합니다. 한정승인은 수리된 뒤 채권자 공고·변제 등 청산 절차가 이어집니다.",
    ];
  }
  if (topic === "registration") {
    return [
      `${seed.focus} 목표와 부동산 소재지 관할 등기소를 확인합니다.`,
      "가족관계 서류와 부동산 등기부·대장을 모읍니다.",
      "취득세·등록면허세·국민주택채권과 수임료를 나눠 확인합니다.",
      "상속재산분할협의서 등 신청서·첨부서류를 작성하고 전자신청 또는 창구 접수를 진행합니다.",
      "보정 요청이 있으면 기한 안에 보완하고, 등기 완료 후 등기필정보를 확인합니다.",
    ];
  }
  const topical = topicChecklistFor(seed);
  if (topical) return topical.procedures;
  // 회생·파산은 등기가 아니라 법원 결정으로 끝난다
  const courtCase = seed.serviceSlug === "personal-rehabilitation" || seed.serviceSlug === "bankruptcy";
  return [
    `${seed.focus} 목표와 관할(등기소·법원)을 확인합니다.`,
    "등기부·공부·계약·가족관계 등 기초 서류를 수집합니다.",
    "필요 등기·신고 유형과 비용을 항목별로 구분합니다.",
    "신청서·첨부서류를 작성하고 전자신청 또는 창구 접수를 진행합니다.",
    courtCase
      ? "보정 명령이 있으면 기한 안에 보완하고, 법원 결정(개인회생 개시·인가, 파산·면책 등)을 확인합니다."
      : "보정 통지가 있으면 기한 내 보완하고 완료·등기필정보를 확인합니다.",
  ];
}

function defaultMistakes(seed: SearchIntentSeed): string[] {
  if (inheritanceTopic(seed)) {
    return [
      "수임료와 공과금을 구별하지 않고 총액만 비교하는 경우",
      "상속등기(등기소)와 상속포기·한정승인(가정법원)의 관할을 혼동하는 경우",
      "상속포기·한정승인 3개월을 사망일로만 계산하거나 놓치는 경우(기준은 상속개시가 있음을 안 날, 민법 제1019조 제1항)",
      "포기·한정승인 전에 고인 예금 인출이나 재산 처분을 해 단순승인 문제가 생기는 경우",
      "보정 통지 후 기한을 넘기거나 연락이 끊기는 경우",
      `${seed.focus} 관련 서류를 일부만 준비해 재접수하는 경우`,
    ];
  }
  const topic = topicChecklistFor(seed)?.topic;
  if (topic === "rehabilitation" || topic === "bankruptcy") {
    return [
      "수임료와 인지대·송달료 같은 법원 비용을 구별하지 않고 총액만 비교하는 경우",
      "소득·재산 자료를 일부만 내서 보정이 반복되는 경우",
      "신청 직전에 재산을 처분하거나 일부 채권자에게만 갚는 경우",
      topic === "rehabilitation"
        ? "인가 뒤 변제금 납입을 미루는 경우"
        : "면책을 받아도 면책되지 않는 채권이 있다는 점을 놓치는 경우",
      "보정 명령 기한을 넘기거나 연락이 끊기는 경우",
    ];
  }
  if (topic === "fee") {
    return [
      "협회 보수 기준표의 숫자를 확정 견적으로 이해하는 경우",
      "법무사 보수와 세금·공과금을 구별하지 않고 총액만 비교하는 경우",
      "말소·보정처럼 함께 드는 업무가 견적에 들어갔는지 확인하지 않는 경우",
      "서류를 보기 전 금액을 확정 금액으로 받아들이는 경우",
    ];
  }
  const registry = topic !== undefined && !["payment-order", "provisional", "execution", "auction", "deposit", "litigation", "rename", "guardianship", "special-agent", "lease-order"].includes(topic);
  return [
    "수임료와 공과금을 구별하지 않고 총액만 비교하는 경우",
    registry ? "관할 등기소를 확인하지 않고 접수하는 경우" : "관할 법원을 확인하지 않고 신청하는 경우",
    "법에서 정한 기한을 확인하지 않고 미루는 경우",
    ...(registry ? ["등기부·대장의 표시와 계약 내용이 다른데도 그대로 진행하는 경우"] : []),
    "보정 통지 후 기한을 넘기거나 연락이 끊기는 경우",
    `${seed.focus} 관련 서류를 일부만 준비해 다시 접수하는 경우`,
  ];
}

function topicChecklistFor(seed: SearchIntentSeed) {
  if (inheritanceTopic(seed)) return undefined;
  return getTopicChecklist({ path: `/${seed.slug}`, title: seed.label, serviceSlug: seed.serviceSlug });
}

function relatedFor(seed: SearchIntentSeed): Pick<
  SearchIntentContent,
  "relatedCaseLinks" | "relatedServiceLinks" | "relatedGuideLinks"
> {
  const relatedCaseLinks = seed.caseHref
    ? [{ href: seed.caseHref, label: seed.caseLabel ?? "관련 사례" }]
    : [];

  const relatedServiceLinks = [
    {
      href: serviceLinkPath(seed.serviceSlug),
      label: "관련 업무 안내",
    },
    ...(seed.diagnosisHref
      ? [
          {
            href: seed.diagnosisHref,
            label: seed.diagnosisLabel ?? "자가진단",
          },
        ]
      : [{ href: "/자가진단", label: "업무별 자가진단" }]),
    ...(seed.toolHref
      ? [{ href: seed.toolHref, label: seed.toolLabel ?? "법률 계산기" }]
      : [{ href: "/tools", label: "법률 계산기" }]),
    ...(seed.glossaryHref
      ? [
          {
            href: seed.glossaryHref,
            label: seed.glossaryLabel ?? "관련 용어",
          },
        ]
      : [{ href: "/glossary", label: "업무 용어" }]),
    { href: "/faq", label: "FAQ" },
    { href: "/부산법무사", label: "다옴법무사사무소 업무 안내" },
    ...(seed.slug === "등기소어디인가요" || seed.slug === "등기어디서하나요"
      ? [
          {
            href: "/등기관할과사무소위치",
            label: "사무소 위치와 등기 관할 구분",
          },
        ]
      : []),
  ];

  const relatedGuideLinks = [
    { href: "/search-guides", label: "상황별 안내 모음" },
    { href: "/부산법무사추천", label: "법무사 선택 기준" },
    { href: "/부산법무사상담", label: "상담 준비" },
    { href: "/contact", label: "상담 문의" },
  ];

  return { relatedCaseLinks, relatedServiceLinks, relatedGuideLinks };
}

/** Build full search-intent page content from a seed */
export function buildSearchIntentContent(
  seed: SearchIntentSeed,
): SearchIntentContent {
  const title = seed.label;
  // 업무명이 짧으면(예: "취득세") 제목이 10자 남짓이라 Bing이 "Title too short"로 지적했다 — H1과 같은 말을 붙인다(2026-11-28)
  const metaTitle = `${seed.label.length < 8 ? `${seed.label} 상담 전 확인 가이드` : seed.label}｜다옴법무사사무소`;
  const metaDescription = `${seed.label}, 상담 전에 확인하세요. ${seed.focus}에 필요한 서류와 진행 순서, 자주 하는 실수와 질문을 정리했습니다. 해운대·센텀 다옴법무사사무소.`;

  return {
    slug: seed.slug,
    category: seed.category,
    title,
    metaTitle,
    metaDescription,
    h1: `${seed.label} — 상담 전 확인 가이드`,
    eyebrow: "상담 전 확인 안내",
    heroParagraphs: [
      // 첫 문단만 첫 화면(상담 버튼 위)에 보이므로 상속 주제는 담당 사무소·법무사를 여기서 밝힌다
      inheritanceTopic(seed)
        ? `${seed.label} 관련 업무를 알아볼 때는 ${seed.focus}에 맞는 서류·기한·관할·비용을 먼저 확인하는 것이 안전합니다. 다옴법무사사무소(부산 해운대·센텀)의 안윤정 법무사가 상속등기·상속포기·한정승인 상담을 직접 합니다.`
        : `${seed.label} 관련 업무를 알아볼 때는 ${seed.focus}에 맞는 서류·기한·관할·비용을 먼저 확인하는 것이 안전합니다.`,
      inheritanceTopic(seed)
        ? "맡기시면 서류 작성부터 등기소·가정법원 신청까지 진행하고, 수임료와 공과금은 항목별로 나눠 안내합니다."
        : OFFICE,
      "어느 사무소에 맡기시든 도움이 되도록, 상담 전에 직접 확인해 보실 수 있는 기준을 정리했습니다.",
    ],
    summaryBullets: [
      `${eunNeun(seed.label)} ${eulReul(seed.focus)} 중심으로 서류·절차·비용을 함께 봅니다.`,
      "수임료와 공과금·실비를 구분해 비교하세요.",
      "관할·기한·보정 대응을 놓치면 기간과 비용이 늘어날 수 있습니다.",
      "아래 목록을 미리 확인해 두시면 상담이 빨라집니다.",
      "자가진단·FAQ·사례 페이지와 함께 보시면 비교가 쉽습니다.",
    ],
    primaryKeywords: seed.keywords,
    searchIntents: defaultSearchIntents(seed),
    whenNeeded: defaultWhenNeeded(seed),
    documents: defaultDocuments(seed),
    documentsNote: topicChecklistFor(seed)?.documentsTitle
      ? "서류가 아직 없어도 됩니다. 알고 계신 내용만 알려 주셔도 어떤 항목이 필요한지 먼저 안내합니다."
      : "서류는 사건마다 달라질 수 있습니다. 목록은 상담 전 체크용이며, 확정 안내는 자료를 확인한 뒤 드립니다.",
    ...(topicChecklistFor(seed)?.documentsTitle ? { documentsTitle: topicChecklistFor(seed)!.documentsTitle } : {}),
    ...(topicChecklistFor(seed)?.proceduresTitle ? { proceduresTitle: topicChecklistFor(seed)!.proceduresTitle } : {}),
    procedures: defaultProcedures(seed),
    commonMistakes: defaultMistakes(seed),
    faqs: baseFaqs(seed),
    ...relatedFor(seed),
    bottomCtaText: inheritanceTopic(seed)
      ? "상속인·부동산 상황이나 고인의 빚 때문에 상속포기·한정승인을 고민 중이시면 전화·카카오톡으로 문의해 주세요. 상황을 들으며 다음 절차를 안내해 드립니다."
      : `${seed.label} 관련해 서류·기간·비용이 궁금하시면 전화·카카오톡으로 문의해 주세요. 상황을 들으며 다음 절차를 안내해 드립니다.`,
    serviceSlug: seed.serviceSlug,
  };
}
