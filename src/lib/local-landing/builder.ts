import { getAllContent } from "@/lib/content/loader";
import { consultationCopy } from "@/lib/consultation";
import { lawyerProfileMeta } from "@/lib/lawyer-profile";
import { officeLocation } from "@/lib/office-location";
import { getServiceBySlug } from "@/lib/services-data";
import { normalizeRouteSlug } from "@/lib/seo/slug";
import type { LocalLandingConfig, LocalLandingPage } from "@/types/local-landing";
import type { ServiceFaq } from "@/types/service";
import { getLocalLandingConfig, getAllLocalLandingSlugs, localLandingConfigs } from "./config";
import { districtProfiles, serviceLabels } from "./districts";
import { buildExpansionLandingPage } from "./expansion/builder-expansion";
import { buildKeywordHubPage } from "./keyword-builder";
import { buildNeighborhoodHubPage } from "./neighborhood-hub-builder";
import { buildPreservationRegistrationPage } from "./preservation-registration-builder";
import { buildPublicAgencyRegistrationPage } from "./public-agency-registration-builder";
import { buildSelectionHubPage } from "./selection-builder";
import { buildConsultLandingPage } from "./consult-landing-builder";
import { buildLecturePage } from "@/lib/lectures/builder";
import { buildBusinessPage } from "@/lib/business/builder";
import { buildCounselIntentPage } from "@/lib/counsel-intent/builder";
import { buildCorporateIntentPage } from "@/lib/corporate-intent/builder";
import { buildBuildingIntentPage } from "@/lib/building-intent/builder";
import { buildSpecialEntityIntentPage } from "@/lib/special-entity-intent/builder";
import { buildB2BCollaborationPage } from "@/lib/b2b/builder";
import { buildSearchIntentPage } from "./search-intent-builder";
import { formatPlaceList, withRegionLabel } from "./region-label";
import { buildBusanQualifiedAcceptancePage } from "./qualified-acceptance-busan";
import { buildBusanCorporateRegistrationPage } from "./corporate-registration-busan";
import { buildBusanInheritanceRegistrationPage } from "./inheritance-registration-busan";
import { buildBusanInheritanceRenunciationPage } from "./inheritance-renunciation-busan";
import { buildBusanRealEstateRegistrationPage } from "./real-estate-registration-busan";
import { buildBusanCompanyEstablishmentPage } from "./company-establishment-busan";
import { buildBusanPersonalRehabilitationPage } from "./personal-rehabilitation-busan";
import { hubPathForRegionKey } from "@/lib/geo/busan-district-hubs";
import {
  BUSAN_FAMILY_COURT,
  BUSAN_REGISTRY_OFFICES,
  buildJurisdictionGuideForRegionKey,
  busanFamilyCourtFiling,
  getRegistryOfficeForRegionKey,
} from "@/lib/geo/busan-registry";
import { josa } from "@/lib/korean/josa";

/** 부산지방법원 서부지원 재판관할 지역의 regionKey → 소속 구(상속포기·한정승인 신고처 안내에서 "서부지원이 아니다"를 덧붙일 곳) */
const WEST_BRANCH_DISTRICT_BY_KEY: Record<string, string> = {
  seogu: "서구",
  seo: "서구",
  buk: "북구",
  sasang: "사상구",
  saha: "사하구",
  gangseo: "강서구",
  myeongji: "강서구",
  ecodelta: "강서구",
};

const legalIssuesByService: Record<string, string[]> = {
  "inheritance-registration": [
    "상속인 수·협의 여부에 따라 필요 서류와 소요 기간이 달라집니다.",
    "등기부상 저당권·가압류가 있으면 채권자 협의 또는 정리가 선행되어야 합니다.",
    "상속포기·한정승인 3개월 기한과 취득세 신고기한(상속개시일이 속한 달 말일부터 6개월)을 함께 검토해야 합니다.",
    "해외 거주 상속인이 있으면 위임·인증 절차가 추가될 수 있습니다.",
  ],
  "inheritance-renunciation": [
    "상속 개시 사실을 안 날로부터 3개월 내 신고하지 않으면 단순승인될 수 있습니다.",
    "상속포기 시 남은 상속인 효과가 달라질 수 있어 가족과 사전 조율이 필요합니다. 배우자·자녀가 공동상속인인데 자녀만 전부 포기하면 배우자가 단독상속인이 되는 경우가 있습니다.",
    "채무 규모를 정확히 파악하지 못한 상태에서의 결정은 되돌리기 어렵습니다.",
    "공동상속인 중 일부만 포기하는 경우와 전원 포기의 효과가 다릅니다.",
  ],
  "qualified-acceptance": [
    "상속재산 한도 내에서만 채무를 변제하므로 재산·채무 목록 작성이 핵심입니다.",
    "한정승인과 단순승인·상속포기의 선택 시점이 좁아 실무상 서두르는 경우가 많습니다.",
    "부동산·예금·보험 등 재산 조사 누락 시 추후 분쟁 소지가 있습니다.",
    "상속등기와 병행 일정을 맞추지 않으면 권리 행사가 지연될 수 있습니다.",
  ],
  "company-establishment": [
    "정관·임원·본점 주소 등 기재 사항 오류는 설립 후 정정 등기 비용을 키웁니다.",
    "자본금 납입·임원 자격 요건을 충족하지 않으면 보정이 발생합니다.",
    "설립 등기 후 사업자등록·법인 계좌 등 후속 절차 일정이 겹칠 수 있습니다.",
    "업종·목적 변경이 잦은 사업은 정관 설계 단계에서 여지를 두는 것이 좋습니다.",
  ],
  "director-change": [
    "취임·퇴임·주소변경 등 변경 사유마다 필요 서류가 다릅니다.",
    "등기 지연 시 과태료가 부과될 수 있어 변경 결의 후 신속한 접수가 필요합니다.",
    "대표이사와 이사 변경이 동시에 이뤄지면 인감·계좌 변경도 함께 검토해야 합니다.",
    "주주총회·이사회 결의 요건을 정관과 대조하지 않으면 반려될 수 있습니다.",
  ],
  "real-estate-registration": [
    "매매·증여·상속 등 원인별로 필요 서류와 세금 부담이 달라집니다.",
    "전세권·근저당 등 기존 권리 관계를 등기부에서 먼저 확인해야 합니다.",
    "취득세·등록면허세 등 세무 신고 기한과 등기 접수 순서를 맞춰야 합니다.",
    "공동명의·지분이전은 협의서와 지분 비율 기재가 정확해야 합니다.",
  ],
  "corporate-registration": [
    "본점 이전·목적 변경·증자 등 사건마다 결의 기관과 첨부 서류가 다릅니다.",
    "법인 인감·계좌·계약서에 사용 중인 등기 정보와 실제 등기부가 불일치하면 분쟁이 생깁니다.",
    "지연 등기는 과태료와 거래 상대방의 신뢰도 하락으로 이어질 수 있습니다.",
    "정관과 등기부 현황을 주기적으로 대조하는 것이 안전합니다.",
  ],
  "ownership-transfer": [
    "매매대금·잔금 일정과 등기 접수 시점을 맞추지 않으면 분쟁이 생길 수 있습니다.",
    "취득세 신고 기한을 놓치면 가산세가 부과됩니다.",
    "특수관계인 증여는 시가 기준 과세 이슈가 있을 수 있습니다.",
    "전입신고·확정일자 등 주택 관련 후속 조치가 겹치는 경우가 많습니다.",
  ],
  "personal-rehabilitation": [
    "채무·소득·재산 현황을 정확히 기재하지 않으면 기각·폐지 사유가 됩니다.",
    "면책 범위와 변제 계획안 설계에 따라 실질 부담이 크게 달라집니다.",
    "최근 대출·카드 사용 내역은 신청 적격성 판단에 영향을 줄 수 있습니다.",
    "주택·전세보증금 등 재산 유지 여부는 사건마다 다르게 검토됩니다.",
  ],
  bankruptcy: [
    "파산은 면책과 동시에 재산 처분 절차가 진행될 수 있습니다.",
    "회생과 파산 중 어느 절차가 유리한지 소득·재산·채무 구조를 비교해야 합니다.",
    "최근 채무 변제·재산 처분 행위는 법원 심사에서 문제될 수 있습니다.",
    "가족 명의 재산·보증 채무까지 함께 점검하는 것이 안전합니다.",
  ],
};

const costGuideByService: Record<string, string> = {
  "inheritance-registration":
    "상속등기 비용은 부동산 가액·상속인 수·채권·채무 정리 여부에 따라 달라집니다. 법무사 수임료와 등기신청 수수료·세금(등록면허세 등)을 분리해 안내하며, 상담 시 예상 범위를 투명하게 설명해 드립니다.",
  "inheritance-renunciation":
    "상속포기는 가정법원 신고 사건으로, 사건 복잡도에 따라 수임료가 책정됩니다. 상속포기와 상속등기·한정승인을 함께 검토하는 경우 일괄 견적이 가능합니다.",
  "qualified-acceptance":
    "한정승인은 재산·채무 조사 범위에 따라 수임료가 달라집니다. 이후 상속등기까지 진행하는 경우 단계별 비용을 미리 안내해 드립니다.",
  "company-establishment":
    "법인설립등기는 자본금 규모·임원 수·정관 복잡도에 따라 달라집니다. 등기 완료 후 사업자등록·계좌 개설 안내까지 포함해 설명합니다.",
  "director-change":
    "임원변경등기는 변경 항목 수(대표·이사·감사·주소 등)에 따라 비용이 달라집니다. 지연 과태료를 피하기 위해 결의 후 빠른 접수를 권합니다.",
  "real-estate-registration":
    "부동산등기 비용은 거래 유형·가액·저당권 말소 여부에 따라 달라집니다. 취득세는 별도이며, 상담 시 등기 비용과 세금을 구분해 안내합니다.",
  "corporate-registration":
    "법인등기(본점이전·목적변경·증자 등)는 사건 유형별로 수임료가 다릅니다. 정관·등기부를 확인한 뒤 견적을 드립니다.",
  "ownership-transfer":
    "소유권이전등기는 부동산 가액과 말소 등기 필요 여부에 따라 달라집니다. 매매·증여·상속 원인별로 세금 부담도 함께 설명합니다.",
  "personal-rehabilitation":
    "개인회생은 채무 규모·재산·소득에 따라 수임료가 책정됩니다. 법원 납부금과 변제 계획은 별도이며, 상담 시 총 부담 구조를 설명합니다.",
  bankruptcy:
    "개인파산도 사건 복잡도에 따라 수임료가 달라집니다. 회생과 비교 상담 시 각 절차의 비용·기간·효과를 함께 안내합니다.",
};

function buildRegionFaqs(
  regionLabel: string,
  serviceLabel: string,
  neighborhoods: string[],
): ServiceFaq[] {
  const area = neighborhoods.slice(0, 3).join("·");
  return [
    {
      question: `${regionLabel}에서 ${serviceLabel} 상담은 어디서 받나요?`,
      answer: `다옴법무사사무소는 부산 해운대구 센텀에 있으며, ${regionLabel}·${area} 일대 의뢰인을 직접 상담합니다. 전화·카카오톡·방문(예약) 모두 가능합니다.`,
    },
    {
      question: `${withRegionLabel(regionLabel, serviceLabel)} 비용은 얼마인가요?`,
      answer: `사건마다 다릅니다. 부동산 가액·채무 규모·상속인 수·법인 규모 등에 따라 달라지므로, 상담 후 항목별 견적을 안내해 드립니다.`,
    },
    {
      question: `${regionLabel} 사무소 방문 없이 진행할 수 있나요?`,
      answer: `가능한 사건은 서류를 우편·이메일·카카오톡으로 받아 원격으로 진행합니다. 다만 상속·회생 등은 상황 설명을 위해 초기 상담을 권합니다.`,
    },
    {
      question: `${regionLabel}에서 다른 구·군 부동산도 처리할 수 있나요?`,
      answer: `네. 부산 소재 사무소이지만 관할 등기소·법원이 다른 지역 사건도 대리합니다. ${regionLabel} 거주 의뢰인 사건도 수시로 진행합니다.`,
    },
  ];
}

function buildServiceRegionFaqs(
  regionLabel: string,
  serviceSlug: string,
  serviceLabel: string,
): ServiceFaq[] {
  const extras: Record<string, ServiceFaq[]> = {
    "inheritance-registration": [
      {
        question: `${regionLabel} 아파트 상속등기 기간은 얼마나 걸리나요?`,
        answer: `서류가 준비되면 보통 수 주 내외입니다. 상속인 협의·저당권 정리·보정 여부에 따라 달라집니다.`,
      },
      {
        question: `${regionLabel}에서 상속등기는 언제까지 해야 하나요?`,
        answer: `상속포기·한정승인은 상속 개시를 안 날부터 3개월 이내 검토·신고가 중요합니다. 상속등기·취득세 신고기한은 별도 기준이 있을 수 있어, 사망 후 가능한 빨리 채무·재산·기한을 함께 상담하는 것이 좋습니다. 등기가 늦어지면 매매·담보 등에서 제약이 생길 수 있습니다.`,
      },
      {
        question: `상속포기와 한정승인의 차이는 무엇인가요?`,
        answer: `상속포기는 상속 자체를 포기하고, 한정승인은 재산만 승인하고 채무는 한도 내에서만 부담합니다. ${regionLabel} 상속 사건도 사정에 따라 선택이 달라집니다.`,
      },
    ],
    "inheritance-renunciation": [
      {
        question: `${regionLabel}에서 상속포기 신고는 어디에 하나요?`,
        answer: `관할 가정법원에 신고합니다. 피상속인 마지막 주소지 등을 기준으로 관할이 정해집니다.`,
      },
      {
        question: `상속포기 후에도 등기가 필요한가요?`,
        answer: `상속포기를 하면 상속등기는 하지 않습니다. 이미 단순승인한 경우에는 다른 절차가 필요할 수 있습니다.`,
      },
    ],
    "qualified-acceptance": [
      {
        question: `${regionLabel} 한정승인 후 상속등기도 해야 하나요?`,
        answer: `한정승인 후에도 부동산 등 상속재산 명의 변경을 위해 상속등기가 필요한 경우가 많습니다.`,
      },
    ],
    "company-establishment": [
      {
        question: `${regionLabel} 법인설립등기 기간은?`,
        answer: `서류 준비가 되면 보통 1~2주 내외입니다. 정관·자본금 납입 확인에 따라 달라집니다.`,
      },
    ],
    "director-change": [
      {
        question: `임원변경등기 지연 과태료는 얼마인가요?`,
        answer: `변경 사유 발생 후 등기 지연 시 과태료가 부과될 수 있습니다. 결의 후 가능한 빨리 접수하는 것이 좋습니다.`,
      },
    ],
    "real-estate-registration": [
      {
        question: `${regionLabel} 부동산등기에 필요한 서류는?`,
        answer: `매매·증여·상속 등 원인에 따라 다릅니다. 등기부·계약서·인감증명서 등을 상담 시 목록으로 안내합니다.`,
      },
    ],
    "corporate-registration": [
      {
        question: `${regionLabel} 법인 본점 이전 등기 절차는?`,
        answer: `주주총회 결의·정관 변경·등기 신청 순으로 진행합니다. 사업자등록 변경도 함께 검토해야 합니다.`,
      },
    ],
    "personal-rehabilitation": [
      {
        question: `${regionLabel} 개인회생 신청 자격은?`,
        answer: `채무·소득·재산 요건을 충족해야 합니다. 최근 채무·변제 이력도 영향을 주므로 상담이 필요합니다.`,
      },
    ],
    bankruptcy: [
      {
        question: `개인회생과 파산 중 무엇이 나을까요?`,
        answer: `소득·재산·채무 구조에 따라 다릅니다. ${regionLabel} 거주 의뢰인도 두 절차를 비교 상담합니다.`,
      },
    ],
  };

  return extras[serviceSlug] ?? [
    {
      question: `${regionLabel}에서 ${serviceLabel} 절차는 어떻게 되나요?`,
      answer: `상담 → 서류 안내 → 신청·접수 → 완료 확인 순으로 진행합니다. 사건별 세부 단계는 상담 시 설명드립니다.`,
    },
  ];
}

function parentAndNeighborhoodLinks(
  config: LocalLandingConfig,
): { href: string; label: string }[] {
  const links: { href: string; label: string }[] = [];
  const seen = new Set<string>();
  const hub = hubPathForRegionKey(config.regionKey);
  if (hub && hub.href !== `/${config.slug}`) {
    links.push(hub);
    seen.add(hub.href);
  }
  const known = new Set(getAllLocalLandingSlugs());
  for (const name of config.neighborhoods.slice(0, 3)) {
    const slug = `${name.replace(/\s+/g, "")}법무사`;
    const href = `/${slug}`;
    if (!known.has(slug) || seen.has(href) || href === `/${config.slug}`) continue;
    links.push({ href, label: `${name} 법무사` });
    seen.add(href);
  }
  return links;
}

function buildLawyerOpinion(
  regionLabel: string,
  serviceLabel: string,
): string {
  const labeled = withRegionLabel(regionLabel, serviceLabel);
  return `${lawyerProfileMeta.fullTitle}는 해운대 센텀에서 ${josa(labeled, "을/를")} 상담합니다. 경력·자격은 소개 페이지에서 확인하실 수 있습니다.`;
}

function getRelatedBlogPosts(
  serviceSlug: string,
  limit = 5,
): { href: string; label: string }[] {
  return getAllContent("blog")
    .filter(
      (post) =>
        post.relatedServices?.includes(serviceSlug) ||
        post.area?.includes("부산") ||
        post.area?.includes("해운대"),
    )
    .slice(0, limit)
    .map((post) => ({ href: post.href, label: post.title }));
}

export function buildLocalLandingPage(
  config: LocalLandingConfig,
): LocalLandingPage | null {
  const service = getServiceBySlug(config.serviceSlug);
  const district = districtProfiles[config.regionKey];
  if (!service || !district) return null;

  const isDebtResolution =
    config.serviceSlug === "personal-rehabilitation" ||
    config.serviceSlug === "bankruptcy";
  const serviceLabel = serviceLabels[config.serviceSlug] ?? service.title;
  const defaultSlug = normalizeRouteSlug(`${config.regionLabel}${serviceLabel}`);
  const title =
    normalizeRouteSlug(config.slug) !== defaultSlug
      ? config.slug
      : `${config.regionLabel} ${serviceLabel}`;
  const path = `/${config.slug}`;
  const neighborhoodPlaces = [
    ...new Set([...config.neighborhoods, ...district.neighborhoods]),
  ].slice(0, 6);
  const neighborhoodText = neighborhoodPlaces.join(", ");

  if (isDebtResolution) {
    const procedureLabel =
      config.serviceSlug === "bankruptcy" ? "개인파산" : "개인회생";
    const hubHref =
      config.serviceSlug === "bankruptcy" ? "/개인회생파산" : "/부산개인회생";
    const hubLabel =
      config.serviceSlug === "bankruptcy"
        ? "회생·파산 비교 보기"
        : "부산 개인회생 전체 절차 보기";
    /** `/부산개인파산`이 개인파산 절차 owner. `/부산파산`은 용어 구분용 supporting. */
    const isBankruptcyOverview = config.slug === "부산파산";
    /** 시 단위 `/부산개인파산`은 구·동 진입점이 아니라 개인파산 절차 안내 자체다. */
    const isCityBankruptcyOwner = config.slug === "부산개인파산";

    return {
      slug: config.slug,
      path,
      pageType: config.pageType ?? "service-region",
      serviceSlug: config.serviceSlug,
      title: isBankruptcyOverview ? "부산 파산 절차 개요" : title,
      metaTitle: isBankruptcyOverview
        ? "부산 파산 절차 개요｜개인파산·면책과 구분"
        : isCityBankruptcyOwner
          ? "부산 개인파산 신청방법｜자격·서류·부산회생법원 면책 절차"
          : undefined,
      h1: isBankruptcyOverview
        ? "부산 파산 절차, 개인파산·면책과 구분해서 보기"
        : isCityBankruptcyOwner
          ? "부산 개인파산, 신청 자격·서류·면책 절차부터 확인"
          : `${config.regionLabel} ${procedureLabel}, 거주 지역 상담`,
      description: isBankruptcyOverview
        ? "파산이라는 말과 개인파산·면책 신청을 구분하는 안내입니다. 자격·서류·부산회생법원 준비는 부산 개인파산 안내에서 이어집니다."
        : `${config.regionLabel} ${procedureLabel} 상담 안내. 부산회생법원 관할. 소득·채무·재산 기준으로 준비 순서를 안내하며 인가·면책 여부는 법원이 판단합니다.`,
      regionLabel: config.regionLabel,
      regionKey: config.regionKey,
      neighborhoods: config.neighborhoods,
      problemStatement: isBankruptcyOverview
        ? "‘파산’이라는 말은 기업 파산과 개인파산·면책을 함께 가리키는 경우가 많습니다. 이 페이지는 그 차이를 가른 뒤, 개인 채무 정리는 부산 개인파산 안내로 연결합니다. 등기소·상속·매매와는 다른 부산회생법원 절차입니다."
        : isCityBankruptcyOwner
          ? "부산에 사는 개인의 개인파산·면책 신청은 부산회생법원 사건을 기준으로 준비합니다. 채무·재산 목록, 소득과 생계비, 최근 변제·재산 처분 내역을 먼저 정리하면 개인회생과 파산 중 무엇을 볼지 가를 수 있습니다. 등기소·상속·매매와는 다른 법원 절차입니다."
          : `${config.regionLabel}에 거주하면서 ${josa(procedureLabel, "을/를")} 찾는 경우, 이 페이지는 해당 구·동의 상담 진입점입니다. 신청 자격·서류·부산회생법원 준비의 전체 절차는 상위 안내에서 이어집니다. 등기소·상속·매매와는 다른 법원 절차입니다.`,
      whenNeeded: [
        `${config.regionLabel}에 살면서 ${procedureLabel} 상담이 필요할 때`,
        "소득·채무·재산으로 신청 방향을 가늠하고 싶을 때",
        "급여압류·사업소득 등 세부 상황이 있을 때",
        `부산 전역 ${procedureLabel} 절차를 이어서 보고 싶을 때`,
      ],
      jurisdictionGuide: {
        title: "부산회생법원",
        address: "부산회생법원 (개인회생·개인파산 관할)",
        accessNote: `${config.regionLabel} 거주 사건도 개인회생·파산은 부산회생법원 관할인 경우가 많습니다.`,
        jurisdictionNote: `${config.regionLabel} ${procedureLabel}은 부동산 등기소가 아니라 부산회생법원 사건을 기준으로 안내합니다. 접수·보정 일정은 사건마다 달라 확정하지 않습니다.`,
        practicalNotes: (legalIssuesByService[config.serviceSlug] ?? []).slice(0, 3),
      },
      consultationCase: {
        title: `${withRegionLabel(config.regionLabel, procedureLabel)} 상담`,
        summary: `${config.caseAngle ?? `${procedureLabel} 상담`}. 소득·채무·재산을 표로 나눈 뒤 준비 순서를 안내한 사례입니다. 인가 여부는 법원이 판단합니다.`,
        href: config.relatedCaseSlug
          ? `/services/cases/${config.relatedCaseSlug}`
          : undefined,
      },
      consultationCases: [
        {
          title: `${withRegionLabel(config.regionLabel, procedureLabel)} 상담`,
          summary: `${config.caseAngle ?? `${procedureLabel} 상담`}. 소득·채무·재산을 표로 나눈 뒤 준비 순서를 안내했습니다.`,
          href: config.relatedCaseSlug
            ? `/services/cases/${config.relatedCaseSlug}`
            : undefined,
        },
      ],
      legalIssues: (legalIssuesByService[config.serviceSlug] ?? []).map(
        (issue) => `${config.regionLabel} 사건에서도 ${issue}`,
      ),
      precautions: [
        "이 안내는 일반 법률정보입니다. 인가·면책은 법원이 판단하므로, 그 과정을 꼼꼼히 준비하도록 돕겠습니다.",
        `${config.regionLabel} 페이지는 지역 상담 진입점이며, 제도 전체는 상위 종합 안내에서 확인하세요.`,
      ],
      procedures: service.procedures.map((step, i) =>
        i === 0 ? `[${config.regionLabel}] ${step}` : step,
      ),
      documents: service.documents,
      costGuide: `${costGuideByService[config.serviceSlug] ?? ""} ${config.regionLabel} 의뢰 사건도 동일한 기준으로 견적을 안내합니다.`,
      faqs: [
        ...service.faqs,
        {
          question: `${config.regionLabel} 거주자도 부산회생법원으로 내나요?`,
          answer:
            "개인회생·개인파산은 부산회생법원 관할인 경우가 많습니다. 주소·근무지와 다른 법원이 문제될 수 있어 상담 시 확인합니다.",
        },
      ].slice(0, 12),
      lawyerOpinion: `${lawyerProfileMeta.fullTitle}는 ${config.regionLabel} 거주 의뢰인의 ${procedureLabel}도 소득·채무·재산 기준으로 상담합니다. 인가를 약속하지 않습니다.`,
      directionsNote:
        district.directionsFromOffice ??
        `다옴법무사사무소는 ${officeLocation.fullAddress}에 있습니다. ${config.regionLabel}에서 방문·비대면 상담이 가능합니다.`,
      ctaDescription: `${config.regionLabel} 거주 여부와 월 소득·채무 규모만 남겨 주시면 다음 확인 항목을 안내합니다.`,
      relatedBlogHrefs: getRelatedBlogPosts(config.serviceSlug),
      relatedServiceLinks: isBankruptcyOverview
        ? [
            { href: "/부산개인파산", label: "부산 개인파산 절차 안내" },
            { href: hubHref, label: hubLabel },
            { href: "/개인회생파산", label: "회생·파산 비교" },
            { href: "/about", label: "안윤정 법무사 소개" },
          ]
        : [
            { href: hubHref, label: hubLabel },
            { href: "/개인회생파산", label: "회생·파산 비교" },
            { href: "/부산개인회생법무사", label: "소득·채무·재산으로 가능성 보기" },
            { href: "/about", label: "안윤정 법무사 소개" },
          ],
      relatedRegionLinks: parentAndNeighborhoodLinks(config),
    };
  }

  const problemStatement = `${district.context} ${formatPlaceList(config.regionLabel, neighborhoodPlaces)}에서 ${josa(serviceLabel, "을/를")} 진행할 때는 부동산·법인 소재지와 당사자 서류를 기준으로 관할과 순서를 맞춥니다. 이 페이지는 ${serviceLabel}만 다루며, 상담은 해운대 센텀 다옴법무사사무소에서 이어집니다.`;

  const consultationCase = {
    title: `${config.regionLabel}에서 ${josa(serviceLabel, "을/를")} 검토하는 대표 상황`,
    summary: `${config.regionLabel}에서 ${josa(config.caseAngle ?? serviceLabel, "을/를")} 진행할 때는 관할·필요 서류·일정을 사건 내용에 맞춰 확인합니다.`,
    href: config.relatedCaseSlug
      ? `/services/cases/${config.relatedCaseSlug}`
      : undefined,
  };

  const consultationCases = [
    consultationCase,
    {
      title: `${config.regionLabel} 서류 준비`,
      summary: `등기부·가족관계증명서를 미리 보면 누락 서류와 접수 일정을 맞추기 쉽습니다. 일반적 진행 안내이며 특정 의뢰 기록이 아닙니다.`,
    },
    {
      title: `${config.regionLabel} 비대면 진행`,
      summary: `전화·카카오톡으로 자료를 보낸 뒤 방문 없이 진행할 수 있는지는 서류 원본·서명 필요 여부에 따라 달라집니다. 가능 범위를 단정하지 않습니다.`,
      href: consultationCase.href,
    },
  ];

  const legalIssues = (legalIssuesByService[config.serviceSlug] ?? []).map(
    (issue) => `${config.regionLabel} 사건에서도 ${issue}`,
  );

  const regionFaqs = buildRegionFaqs(
    config.regionLabel,
    serviceLabel,
    config.neighborhoods,
  );
  const serviceRegionFaqs = buildServiceRegionFaqs(
    config.regionLabel,
    config.serviceSlug,
    serviceLabel,
  );
  const faqs = [
    ...service.faqs,
    ...regionFaqs,
    ...serviceRegionFaqs,
  ].slice(0, 12);

  // 2026-12-25: 상속포기·한정승인은 등기가 아니라 가정법원 신고인데 설명에 '등기 대리'로 나가고 있었다.
  const workScope =
    config.serviceSlug === "inheritance-renunciation" || config.serviceSlug === "qualified-acceptance"
      ? "상담·신고서 작성·가정법원 접수"
      : "상담·서류·등기 대리";
  const description = `${withRegionLabel(config.regionLabel, `${serviceLabel} 실무 안내`)} — 다옴법무사사무소 안윤정 법무사. ${neighborhoodText} 일대 ${workScope}. 전화·카카오톡 상담 가능.`;

  const ssotGuide = buildJurisdictionGuideForRegionKey(config.regionKey);
  const regionOffice = getRegistryOfficeForRegionKey(config.regionKey);
  const isFamilyService =
    config.serviceSlug === "inheritance-renunciation" ||
    config.serviceSlug === "qualified-acceptance";
  const isCommercialService =
    config.serviceSlug === "corporate-registration" ||
    config.serviceSlug === "company-establishment" ||
    config.serviceSlug === "director-change";
  const commercialOffice = BUSAN_REGISTRY_OFFICES.deunggiguk;
  // 업무마다 실제 접수처가 다르다: 포기·한정승인은 가정법원, 법인은 상업등기(부산 전역 등기국), 그 밖은 부동산 소재지 등기소.
  // 부산 구·군 페이지는 신고처(부산가정법원)를 이름·주소로 답하고, 서부지원 지역은 신고처가 아니라는 점을 덧붙인다(2026-12-16).
  const busanFiling =
    isFamilyService && (regionOffice || config.regionKey === "busan")
      ? busanFamilyCourtFiling(config.regionLabel, WEST_BRANCH_DISTRICT_BY_KEY[config.regionKey] ?? null, serviceLabel)
      : null;
  const jurisdictionGuide = isFamilyService
    ? {
        title: `${config.regionLabel} ${serviceLabel} 신고 관할`,
        address: busanFiling
          ? `${BUSAN_FAMILY_COURT.name} · ${BUSAN_FAMILY_COURT.address}`
          : "고인의 마지막 주소지(상속개시지)를 관할하는 가정법원",
        accessNote: busanFiling
          ? `${busanFiling.where} 상속인이 어디에 사는지가 아니라 고인의 마지막 주소지로 정합니다(가사소송법 제44조 제1항 제6호).`
          : `상속인이 ${config.regionLabel}에 산다는 이유만으로 관할이 정해지지 않습니다(가사소송법 제44조 제1항 제6호).`,
        // 화면에는 jurisdictionNote·practicalNotes만 나오므로(pageData/builders.ts "관할·접근 안내") 신고처 문장을 맨 앞에 둔다
        jurisdictionNote: [
          busanFiling?.where ?? null,
          busanFiling?.westBranchNote ?? null,
          regionOffice
            ? `${josa(serviceLabel, "은/는")} 등기소가 아니라 가정법원 신고 사건입니다. 상속재산에 ${config.regionLabel} 부동산이 있으면 이후 상속등기는 ${regionOffice.name}(${regionOffice.address}) 관할이고, 상속등기는 관할이 아닌 등기소에서도 처리할 수 있습니다(부동산등기법 제7조의3).`
            : `${josa(serviceLabel, "은/는")} 등기소가 아니라 가정법원 신고 사건입니다.`,
        ]
          .filter(Boolean)
          .join(" "),
        practicalNotes: [
          "신고 기한은 상속개시 있음을 안 날부터 3개월입니다(민법 제1019조 제1항).",
          "가족관계·처분 이력을 신고 전에 맞춰 둡니다.",
          ...(legalIssuesByService[config.serviceSlug] ?? []).slice(0, 1),
        ],
      }
    : isCommercialService
      ? {
          title: `${commercialOffice.name} (상업등기)`,
          address: commercialOffice.address,
          accessNote: `${config.regionLabel}에 본점을 두는 회사의 상업등기는 부산 전역과 같이 ${commercialOffice.name} 관할입니다.`,
          jurisdictionNote: regionOffice
            ? `법인 명의 부동산이 ${config.regionLabel}에 있다면 그 부동산등기는 ${regionOffice.name}(${regionOffice.address}) 관할입니다.`
            : ssotGuide.jurisdictionNote,
          practicalNotes: [
            config.serviceSlug === "director-change"
              ? "주식회사의 임원 변경등기는 변경이 생긴 날부터 본점 소재지에서 2주 안에 신청합니다(상법 제317조 제4항, 제183조)."
              : "본점을 부산 안의 다른 구로 옮기는 경우와 부산 밖으로 옮기는 경우는 신청 방법이 다릅니다.",
            ...ssotGuide.practicalNotes.slice(0, 1),
            ...(legalIssuesByService[config.serviceSlug] ?? []).slice(0, 1),
          ],
        }
      : {
          title: ssotGuide.title,
          address: ssotGuide.address,
          accessNote: ssotGuide.accessNote,
          jurisdictionNote: ssotGuide.jurisdictionNote,
          practicalNotes: [
            ...ssotGuide.practicalNotes.slice(0, 2),
            ...(legalIssuesByService[config.serviceSlug] ?? []).slice(0, 1),
          ],
        };

  const whenNeeded = [
    `${config.regionLabel}에서 ${serviceLabel}가 필요한 경우`,
    `상속·매매·법인 변경 일정이 겹쳐 순서를 정리해야 할 때`,
    `관할 등기소·법원을 확인하고 싶을 때`,
    `기한(3개월·등기 기한)이 임박했을 때`,
  ];

  const directionsNote =
    district.directionsFromOffice ??
    `다옴법무사사무소는 ${officeLocation.fullAddress}에 있습니다. ${config.regionLabel}에서도 방문하실 수 있으며(동해선 재송역·센텀역 도보 5분), 네이버 예약 후 상담해 주세요.`;

  return {
    slug: config.slug,
    path,
    pageType: config.pageType ?? "service-region",
    serviceSlug: config.serviceSlug,
    title,
    h1: BUSAN_GU_INHERIT_HEADINGS[config.slug]?.h1 ?? `${config.regionLabel} ${serviceLabel} 상담`,
    metaTitle:
      BUSAN_GU_INHERIT_HEADINGS[config.slug]?.metaTitle ??
      `${config.regionLabel} ${serviceLabel} | ${config.neighborhoods[0] ?? config.regionLabel} 관할·서류`,
    description,
    regionLabel: config.regionLabel,
    regionKey: config.regionKey,
    neighborhoods: config.neighborhoods,
    problemStatement,
    whenNeeded,
    jurisdictionGuide,
    consultationCase,
    consultationCases,
    legalIssues,
    precautions: [
      "부동산·법인 주소와 등기부 표시가 다르면 접수가 지연될 수 있습니다.",
      deadlinePrecaution(config.serviceSlug),
      "인터넷 정보만으로 서류를 준비하면 보정명령이 발생할 수 있습니다.",
    ],
    procedures: service.procedures.map(
      (step, i) =>
        i === 0
          ? `[${config.regionLabel}] ${step}`
          : step,
    ),
    documents: service.documents,
    costGuide: `${costGuideByService[config.serviceSlug] ?? ""} ${config.regionLabel}·${neighborhoodText} 의뢰 사건도 동일한 기준으로 견적을 안내합니다.`,
    faqs,
    lawyerOpinion: buildLawyerOpinion(config.regionLabel, serviceLabel),
    directionsNote,
    ctaDescription: consultationCopy.default,
    relatedBlogHrefs: getRelatedBlogPosts(config.serviceSlug),
    relatedServiceLinks: [
      ...busanInheritanceOwnerLink(config),
      { href: "/about", label: "안윤정 법무사 소개" },
    ],
    relatedRegionLinks: parentAndNeighborhoodLinks(config),
  };
}

/**
 * 구 상속등기 페이지 제목·H1에 '부산'과 '법무사'를 넣는다(2026-12-22).
 * 2026-12-14 실측: '연제구·북구 상속 법무사'는 2위(1위는 '/연제구-상속-변호사'처럼 검색어를 주소로 쓴 사이트),
 * '북구 상속 법무사'는 대구 북구 페이지가 대신 잡혔다. 제목이 '연제구 상속등기 | 연산동 관할·서류'라 '법무사'·'부산'이 없었다.
 * '○○구 상속등기' 구절은 그대로 둔다. 이미 1위인 해운대·동래·수영·기장군은 건드리지 않는다.
 */
const BUSAN_GU_INHERIT_HEADINGS: Record<string, { metaTitle: string; h1: string }> = {
  연제구상속등기: {
    metaTitle: "부산 연제구 상속등기 법무사｜연산동·거제동 관할 등기소와 서류",
    h1: "부산 연제구 상속등기 법무사, 연산동·거제동 부동산 명의를 정리할 때",
  },
  북구상속등기: {
    metaTitle: "부산 북구 상속등기 법무사｜덕천·구포·화명 관할 등기소와 서류",
    h1: "부산 북구 상속등기 법무사, 덕천·구포·화명 부동산 명의를 정리할 때",
  },
  사상구상속등기: {
    metaTitle: "부산 사상구 상속등기 법무사｜엄궁·감전·주례 관할 등기소와 서류",
    h1: "부산 사상구 상속등기 법무사, 엄궁·감전·주례 부동산 명의를 정리할 때",
  },
  금정구상속등기: {
    metaTitle: "부산 금정구 상속등기 법무사｜부곡·서동·장전 관할 등기소와 서류",
    h1: "부산 금정구 상속등기 법무사, 부곡·서동·장전 부동산 명의를 정리할 때",
  },
};

/**
 * 구·군 단위 상속 페이지 → 부산 전체 담당 페이지 링크 1개 (2026-12-14).
 * 해운대·동래·연제·금정·기장 등 이 템플릿의 구별 상속 페이지는 담당 페이지로 가는 링크가 없었다.
 */
const BUSAN_INHERITANCE_OWNER: Record<string, { href: string; label: string }> = {
  "inheritance-registration": { href: "/부산상속등기", label: "부산 상속등기 법무사 — 부산 전체 서류·진행 순서" },
  "inheritance-renunciation": { href: "/부산상속포기", label: "부산 상속포기 법무사 — 3개월 기한·다음 순위 상속인" },
  "qualified-acceptance": { href: "/부산한정승인", label: "부산 한정승인 법무사 — 상속채무가 걱정될 때" },
};

function busanInheritanceOwnerLink(config: LocalLandingConfig): { href: string; label: string }[] {
  const owner = BUSAN_INHERITANCE_OWNER[config.serviceSlug];
  if (!owner || owner.href === `/${config.slug}`) return [];
  return [owner];
}

function resolveLocalLandingPage(config: LocalLandingConfig): LocalLandingPage | null {
  // 대표 URL: 템플릿 service-region 대신 의도별 커스텀 본문 (1·2차)
  if (config.slug === "부산한정승인") {
    const custom = buildBusanQualifiedAcceptancePage(config);
    return enrichBusinessCrossLinks(custom);
  }
  if (config.slug === "부산법인등기") {
    const custom = buildBusanCorporateRegistrationPage(config);
    return enrichBusinessCrossLinks(custom);
  }
  if (config.slug === "부산상속등기") {
    const custom = buildBusanInheritanceRegistrationPage(config);
    return enrichBusinessCrossLinks(custom);
  }
  if (config.slug === "부산상속포기") {
    const custom = buildBusanInheritanceRenunciationPage(config);
    return enrichBusinessCrossLinks(custom);
  }
  if (config.slug === "부산부동산등기") {
    const custom = buildBusanRealEstateRegistrationPage(config);
    return enrichBusinessCrossLinks(custom);
  }
  if (config.slug === "부산법인설립등기") {
    const custom = buildBusanCompanyEstablishmentPage(config);
    return enrichBusinessCrossLinks(custom);
  }
  if (config.slug === "부산개인회생") {
    const custom = buildBusanPersonalRehabilitationPage(config);
    return enrichBusinessCrossLinks(custom);
  }

  const pageType = config.pageType ?? "service-region";
  let page: LocalLandingPage | null = null;

  if (pageType === "keyword-hub") {
    page = buildKeywordHubPage(config);
  } else if (pageType === "neighborhood-hub") {
    page = buildNeighborhoodHubPage(config);
  } else if (pageType === "preservation-registration") {
    page = buildPreservationRegistrationPage(config);
  } else if (pageType === "public-agency-registration") {
    page = buildPublicAgencyRegistrationPage(config);
  } else if (pageType === "selection-hub") {
    page = buildSelectionHubPage(config);
  } else if (pageType === "consult-landing") {
    page = buildConsultLandingPage(config);
  } else if (pageType === "search-intent") {
    page = buildSearchIntentPage(config);
  } else if (pageType === "lecture") {
    page = buildLecturePage(config);
  } else if (pageType === "business") {
    page = buildBusinessPage(config);
  } else if (pageType === "counsel-intent") {
    page = buildCounselIntentPage(config);
  } else if (pageType === "corporate-intent") {
    page = buildCorporateIntentPage(config);
  } else if (pageType === "building-intent") {
    page = buildBuildingIntentPage(config);
  } else if (pageType === "special-entity-intent") {
    page = buildSpecialEntityIntentPage(config);
  } else if (pageType === "b2b-collaboration") {
    page = buildB2BCollaborationPage(config);
  } else if (pageType !== "service-region") {
    page = buildExpansionLandingPage(config);
  } else {
    page = buildLocalLandingPage(config);
  }

  return page ? enrichBusinessCrossLinks(page) : null;
}

/** 기업 법률실무 허브와 기존 법인·공공 페이지 상호링크 */
function enrichBusinessCrossLinks(page: LocalLandingPage): LocalLandingPage {
  const extras: Record<string, { href: string; label: string }[]> = {
    부산법인등기: [
      { href: "/부산등기법무사", label: "부산 등기 상담" },
      { href: "/특수비영리법인등기", label: "특수·비영리법인 등기 안내" },
      { href: "/부산비영리법인설립등기", label: "부산 비영리법인 설립등기" },
      { href: "/법인변경등기", label: "법인 변경등기 안내" },
      { href: "/부산법인법무사", label: "부산 법인 법무사" },
      { href: "/부산기업법률자문", label: "기업 운영 단계별 법률실무 지원" },
      { href: "/부산기업채권관리", label: "기업 미수금·채권관리" },
      { href: "/부산기업부동산등기", label: "기업 부동산등기" },
      { href: "/기업업무문의", label: "기업 업무 문의" },
      { href: "/partners", label: "전문직·기업 협업 안내" },
    ],
    부산법인설립등기: [
      { href: "/부산법인설립전문법무사", label: "부산 법인전문 법무사 — 상호·자본·임원" },
      { href: "/부산기업법률자문", label: "기업 법률실무 안내" },
      { href: "/법인정관업무", label: "법인 정관 업무" },
      { href: "/법인정관인증확인", label: "정관 인증 필요 여부" },
      { href: "/창업법률교육", label: "창업 법률교육" },
      { href: "/partners", label: "협업·프로젝트 문의" },
    ],
    부산부동산등기: [
      { href: "/부산부동산등기전문법무사", label: "부산 등기전문 법무사 — 원인별 부동산" },
      { href: "/부산등기법무사", label: "부산 등기 법무사 — 부동산·상속·법인 등기" },
      { href: "/부산법률상담", label: "부산법률상담 — 공공상담과 업무 구분" },
      { href: "/partners", label: "부산 현지 등기 협업" },
      { href: "/부산부동산협력법무사", label: "부동산 협력 법무사" },
    ],
    부산소유권이전등기: [
      { href: "/부산등기법무사", label: "등기 종류별 안내" },
      { href: "/부산부동산협력법무사", label: "잔금·이전등기 협업" },
      { href: "/partners", label: "전문직·기업 협업 안내" },
    ],
    부산재개발등기: [
      { href: "/partners", label: "여러 건의 등기업무 문의" },
      { href: "/부산집단등기", label: "집단·대량등기" },
    ],
    부산재건축등기: [
      { href: "/partners", label: "건축·시행사 등기 협업" },
      { href: "/부산집단등기", label: "집단·대량등기" },
    ],
    공탁채권회수: [
      { href: "/부산기업채권관리", label: "기업 미수금·매출채권 관련 업무" },
    ],
    부산상속등기: [
      { href: "/부산등기법무사", label: "부동산·상속·법인등기 전체 보기" },
      { href: "/부산법률상담", label: "부산 법률상담 — 절차 분류" },
      { href: "/상담", label: "상황 선택형 상담" },
    ],
    기장토지상속등기: [
      { href: "/services/cases/gijang-land-inheritance-case", label: "기장 토지 상속등기 사례" },
      { href: "/기장군상속등기", label: "기장군 상속등기" },
    ],
    부산신축아파트소유권이전등기: [
      { href: "/blog/new-apartment-ownership-transfer", label: "신축아파트 소유권이전 안내" },
      { href: "/부산소유권이전등기", label: "부산 소유권이전등기" },
    ],
    부산근저당말소등기: [
      { href: "/services/cases/suyeong-mortgage-cancellation-case", label: "수영구 근저당 말소 사례" },
    ],
    부산잔금일법무사: [
      { href: "/blog/delayed-ownership-transfer-after-balance", label: "잔금 후 이전 지연" },
    ],
    상담: [
      { href: "/부산법률상담", label: "부산 법률상담 — 절차 분류" },
      { href: "/부산법무사상담", label: "부산 전역 상담 안내" },
    ],
    부산법무사상담: [
      { href: "/부산법률상담", label: "부산 법률상담 — 절차 분류" },
      { href: "/상담", label: "상황 선택형 상담" },
    ],
    부산법무사: [
      { href: "/부산법률상담", label: "부산 법률상담 — 절차 분류" },
      { href: "/부산기업법률자문", label: "기업 법률실무 지원" },
    ],
    부산법인법무사: [
      { href: "/법인변경등기", label: "법인 변경등기 안내" },
      { href: "/법인정관업무", label: "법인 정관 업무" },
      { href: "/법인공증준비", label: "법인 공증 준비" },
      { href: "/부산대표이사변경등기", label: "대표이사 변경등기" },
      { href: "/부산본점이전등기", label: "본점이전등기" },
      { href: "/부산유상증자등기", label: "유상증자 등기" },
      { href: "/부산법인해산청산등기", label: "해산·청산등기" },
    ],
  };

  const add = extras[page.slug];
  if (!add?.length) return page;

  const existing = new Set(page.relatedServiceLinks.map((link) => link.href));
  const merged = [
    ...add.filter((link) => !existing.has(link.href)),
    ...page.relatedServiceLinks,
  ];

  return { ...page, relatedServiceLinks: merged };
}

export function getLocalLandingBySlug(slug: string): LocalLandingPage | null {
  const config = getLocalLandingConfig(slug);
  if (!config) return null;
  return resolveLocalLandingPage(config);
}

export function getAllLocalLandingPages(): LocalLandingPage[] {
  return localLandingConfigs
    .map((c) => resolveLocalLandingPage(c))
    .filter((p): p is LocalLandingPage => p !== null);
}

/** 업무별 기한 안내 — 상속 페이지에 '임원변경' 기한이 섞이지 않게(2026-12-01) */
function deadlinePrecaution(serviceSlug: string): string {
  if (/inheritance|qualified/.test(serviceSlug)) {
    return "상속포기·한정승인은 3개월, 상속 취득세는 원칙적으로 6개월 기한이 있으니 서류 준비를 서두르는 것이 좋습니다.";
  }
  if (/corporate|company|director/.test(serviceSlug)) {
    return "법인 변경등기는 변경일부터 2주 안에 해야 하니 서류 준비를 서두르는 것이 좋습니다.";
  }
  if (/ownership|real-estate/.test(serviceSlug)) {
    return "매매 등 계약을 원인으로 한 등기는 잔금일부터 60일 안에 신청해야 하니 일정을 미리 맞추는 것이 좋습니다.";
  }
  return "법정 기한이 있는 절차는 서류 준비를 서두르는 것이 좋습니다.";
}
