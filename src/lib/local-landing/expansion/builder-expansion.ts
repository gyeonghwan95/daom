import { getAllContent } from "@/lib/content/loader";
import { consultationCopy } from "@/lib/consultation";
import { lawyerProfileMeta } from "@/lib/lawyer-profile";
import { officeLocation } from "@/lib/office-location";
import { getServiceBySlug } from "@/lib/services-data";
import type {
  LocalLandingConfig,
  LocalLandingJurisdictionGuide,
  LocalLandingPage,
} from "@/types/local-landing";
import type { ServiceFaq } from "@/types/service";
import { districtProfiles, serviceLabels } from "../districts";
import {
  businessZoneTopics,
  conversionTopics,
  institutionTopics,
  realEstateDevTopics,
  type ConversionTopic,
} from "./institutions";
import { buildBusanLawyerFlagshipPage } from "../flagship-busan-lawyer";
import { buildStationSectionsForHost } from "@/lib/seo/station-sections";
import { consultHubLinkForLocalPage } from "@/lib/seo/consult-hub-link";
import { isBusanDistrictHubPath, ADJACENT_DISTRICT_HUBS } from "@/lib/geo/busan-district-hubs";
import {
  getRegionHubCoverage,
  isRegionHubIdentityLocked,
  neighborhoodSlugToLabel,
  fitRegionHubDescription,
} from "../region-hub-coverage";
import {
  fallbackRegionHubMeta,
  getRegionHubIdentity,
} from "../region-hub-identity";
import {
  BUSAN_FAMILY_COURT,
  buildJurisdictionGuideForRegionKey,
  busanFamilyCourtFiling,
  getRegistryOfficeForRegionKey,
} from "@/lib/geo/busan-registry";
import { GU_OFFICE_PHOTOS, REGISTRY_PHOTOS } from "@/lib/geo/busan-office-photos";
import { formatPlaceList, withRegionLabel } from "../region-label";
import { serviceLinkPath } from "@/lib/seo/service-path";
import { josa } from "@/lib/korean/josa";

/** 관할 안내에서 법인 본점(상업등기) 문장 대신 상속등기 관할을 쓰는 상속 안내 페이지(같은 builder의 /부산법무사비용 등은 그대로) */
const INHERITANCE_GUIDE_SLUGS = new Set(["상속등기비용", "상속등기필요서류", "상속등기기간"]);

export function getJurisdictionGuide(
  config: LocalLandingConfig,
  institutionKey?: string,
): LocalLandingJurisdictionGuide {
  if (institutionKey && institutionTopics[institutionKey]) {
    const inst = institutionTopics[institutionKey];
    return {
      title: inst.institutionName,
      address: inst.address,
      accessNote: inst.accessNote,
      jurisdictionNote: inst.jurisdictionNote,
      practicalNotes: inst.practicalNotes,
    };
  }

  if (
    config.serviceSlug === "inheritance-renunciation" ||
    config.serviceSlug === "qualified-acceptance"
  ) {
    const label =
      config.serviceSlug === "inheritance-renunciation" ? "상속포기" : "한정승인";
    // 부산 16개 구·군 모두 부산가정법원 한 곳(지원 없음, 별표 5). 고인의 마지막 주소가 부산 밖이면 그 지역 가정법원
    const filing = busanFamilyCourtFiling("부산", null, label);
    return {
      title: `부산 ${label} 관할`,
      address: `${BUSAN_FAMILY_COURT.name} · ${BUSAN_FAMILY_COURT.address}`,
      accessNote: `${filing.where} 고인의 마지막 주소가 부산 밖이면 그 지역 가정법원에 신고합니다.`,
      // 화면에는 jurisdictionNote·practicalNotes만 나오므로(pageData/builders.ts "관할·접근 안내") 신고처를 맨 앞에 둔다
      jurisdictionNote: `${filing.where} ${josa(label, "은/는")} 가정법원 신고 사건이라 부동산 등기소 접수와 창구가 다릅니다.`,
      practicalNotes: [
        "3개월 기한을 달력에 표시하세요.",
        "가족관계·처분 이력을 신고 전에 맞춰 주세요.",
        "부동산 등기 일정과 섞지 않습니다.",
      ],
    };
  }

  const fromSsot = buildJurisdictionGuideForRegionKey(config.regionKey, {
    inheritance: INHERITANCE_GUIDE_SLUGS.has(config.slug),
  });

  return {
    ...fromSsot,
  };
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

function buildLawyerOpinion(regionLabel: string, topic: string): string {
  const labeled = withRegionLabel(regionLabel, topic);
  return `${lawyerProfileMeta.fullTitle}는 ${lawyerProfileMeta.officeArea}에서 ${labeled} 상담을 직접 진행합니다. 관할·기한·준비서류는 확인된 사실만 안내합니다.`;
}

function buildDirectionsNote(config: LocalLandingConfig): string {
  const district = districtProfiles[config.regionKey];
  const custom = district?.directionsFromOffice;
  if (custom) return custom;
  return `다옴법무사사무소는 ${officeLocation.fullAddress}에 있습니다. ${config.regionLabel} 사건도 센텀 사무소(동해선 재송역·센텀역 도보 5분)에서 방문 상담할 수 있으며, 전화·카카오톡·네이버 예약이 가능합니다.`;
}

/** 보조 키워드만. 동 전용 페이지가 가져갈 `{동} 법무사` exact는 넣지 않는다. */
const regionRecommendKeywords: Record<string, string[]> = {
  해운대법무사: ["해운대 법무사 추천", "해운대 등기 상담"],
  센텀법무사: ["센텀 법무사 추천", "센텀 법인등기"],
  재송동법무사: ["재송동 법무사 추천", "재송동 상속등기"],
  반여동법무사: ["반여동 법무사 추천"],
  수영구법무사: ["수영구 법무사 추천"],
  연제구법무사: ["연제구 법무사 추천"],
  동래구법무사: ["동래구 법무사 추천"],
  부산진구법무사: ["부산진구 법무사 추천"],
  남구법무사: ["남구 법무사 추천"],
  금정구법무사: ["금정구 법무사 추천"],
  북구법무사: ["북구 법무사 추천"],
  기장군법무사: ["기장군 법무사 추천", "기장군 상속등기"],
  사상구법무사: ["사상구 법무사 추천"],
  사하구법무사: ["사하구 법무사 추천"],
  중구법무사: ["중구 법무사 추천"],
  서구법무사: ["서구 법무사 추천"],
  영도구법무사: ["영도구 법무사 추천"],
  강서구법무사: ["강서구 법무사 추천"],
  동구법무사: ["동구 법무사 추천"],
};

/** 생활권 허브 regionKey → 구청 사진 키(GU_OFFICE_PHOTOS)와 구 이름 */
const REGION_KEY_TO_GU: Record<string, { photoKey: string; gu: string }> = {
  haeundae: { photoKey: "haeundae", gu: "해운대구" },
  centum: { photoKey: "haeundae", gu: "해운대구" },
  jaesong: { photoKey: "haeundae", gu: "해운대구" },
  banyeo: { photoKey: "haeundae", gu: "해운대구" },
  suyeong: { photoKey: "suyeong", gu: "수영구" },
  gwanganri: { photoKey: "suyeong", gu: "수영구" },
  yeonje: { photoKey: "yeonje", gu: "연제구" },
  dongnae: { photoKey: "dongnae", gu: "동래구" },
  busanjin: { photoKey: "busanjin", gu: "부산진구" },
  namgu: { photoKey: "nam", gu: "남구" },
  nam: { photoKey: "nam", gu: "남구" },
  munhyeon: { photoKey: "nam", gu: "남구" },
  geumjeong: { photoKey: "geumjeong", gu: "금정구" },
  buk: { photoKey: "buk", gu: "북구" },
  gijang: { photoKey: "gijang", gu: "기장군" },
  jeonggwan: { photoKey: "gijang", gu: "기장군" },
  sasang: { photoKey: "sasang", gu: "사상구" },
  saha: { photoKey: "saha", gu: "사하구" },
  junggu: { photoKey: "jung", gu: "중구" },
  jung: { photoKey: "jung", gu: "중구" },
  seogu: { photoKey: "seo", gu: "서구" },
  seo: { photoKey: "seo", gu: "서구" },
  yeongdo: { photoKey: "yeongdo", gu: "영도구" },
  gangseo: { photoKey: "gangseo", gu: "강서구" },
  myeongji: { photoKey: "gangseo", gu: "강서구" },
  donggu: { photoKey: "dong", gu: "동구" },
  dong: { photoKey: "dong", gu: "동구" },
};

type RegionOfficeSection = {
  title: string;
  body: string;
  items?: string[];
  images?: { src: string; alt: string; caption: string }[];
};

/**
 * 구·생활권 허브의 '등기를 접수하는 곳' — 관할 등기소(SSOT: busan-registry)와 취득세 신고 구청을 사무소가 찍은 사진과 함께 보여 준다.
 * 사진이 없는 구청(동구·서구·북구·사상구)은 등기소 사진만 둔다. 사진·관할이 없으면 섹션을 만들지 않는다.
 */
export function buildRegionOfficeSection(regionKey: string, regionLabel: string, hasFilingTable: boolean): RegionOfficeSection | null {
  const office = getRegistryOfficeForRegionKey(regionKey);
  const guInfo = REGION_KEY_TO_GU[regionKey];
  if (!office || !guInfo) return null;
  const gu = guInfo.gu;
  const place = gu.startsWith(regionLabel) ? `부산 ${gu}` : `${regionLabel}(${gu})`;
  const registryPhoto = REGISTRY_PHOTOS[office.id];
  const guPhoto = GU_OFFICE_PHOTOS[guInfo.photoKey];
  const images = [
    ...(registryPhoto
      ? [{
          src: registryPhoto.src,
          alt: `${place} 부동산등기를 접수하는 ${registryPhoto.label}`,
          caption: `${place} 부동산등기를 접수하는 ${registryPhoto.label}(${office.address}). 다옴법무사사무소가 직접 다니며 접수하는 곳입니다.`,
        }]
      : []),
    ...(guPhoto
      ? [{
          src: guPhoto.src,
          alt: `${place} 부동산 취득세를 신고하는 ${guPhoto.label}`,
          caption: `${place} 부동산을 상속·매매·증여로 받으면 등기 전에 ${guPhoto.label}에 취득세를 신고·납부합니다.`,
        }]
      : []),
  ];
  const sameOffice = office.districts.filter((d) => d !== gu);
  return {
    title: `${regionLabel} 등기를 접수하는 곳`,
    body: hasFilingTable
      ? ""
      : `${place} 부동산의 상속·매매·증여·근저당 등기는 ${office.name}(${office.address})에 접수합니다. 취득세는 등기 신청 전에 ${gu}청에 신고·납부합니다. 법인 설립·변경등기와 상속포기·한정승인은 부동산과 접수처가 다릅니다.`,
    items: hasFilingTable
      ? undefined
      : [
          `부동산등기: ${office.name} — ${office.address}${sameOffice.length ? ` (${sameOffice.join("·")}도 같은 곳)` : ""}`,
          ...(office.note ? [office.note] : []),
          `취득세 신고: ${gu}청 세무 부서 — 등기 신청 전에 신고·납부`,
          "법인 설립·변경(상업등기): 부산지방법원 등기국 — 부산광역시 연제구 법원로 8 (부산 전역 같은 곳)",
          `상속포기·한정승인: ${BUSAN_FAMILY_COURT.name} — ${BUSAN_FAMILY_COURT.address} (돌아가신 분의 마지막 주소가 부산이면 16개 구·군 모두 같은 곳)`,
        ],
    ...(images.length ? { images } : {}),
  };
}

function buildRegionHubPage(config: LocalLandingConfig): LocalLandingPage | null {
  if (config.slug === "부산법무사") {
    return buildBusanLawyerFlagshipPage(config);
  }

  const district = districtProfiles[config.regionKey];
  if (!district) return null;

  const coverage = getRegionHubCoverage(config.slug);
  const identity = getRegionHubIdentity(config.slug);
  const identityLocked = isRegionHubIdentityLocked(config.slug);
  const service = getServiceBySlug(config.serviceSlug);
  const serviceLabel = serviceLabels[config.serviceSlug] ?? "등기·상속";
  const coreNeighborhoods = [
    ...new Set([...config.neighborhoods, ...district.neighborhoods]),
  ].slice(0, 8);
  const neighborhoodText = coreNeighborhoods.join(", ");
  const fallbackMeta = fallbackRegionHubMeta(config.regionLabel, coreNeighborhoods);
  const title = `${config.regionLabel} 법무사`;
  const h1 = identity?.h1 ?? fallbackMeta.h1;
  const metaTitle = identity?.metaTitle ?? fallbackMeta.metaTitle;
  const description =
    identity?.description ??
    (identityLocked
      ? fallbackMeta.description
      : coverage?.description
        ? fitRegionHubDescription(coverage.description)
        : fallbackMeta.description);

  const problemStatement =
    identity?.answerBlock ??
    `${district.context} ${config.regionLabel} 생활권(${neighborhoodText}) 안내는 부동산·법인 소재지 관할을 기준으로 합니다. 다옴법무사사무소는 해운대 센텀에서 ${config.regionLabel} 사건을 상담합니다.`;

  const expandParagraphs =
    identity?.expandParagraphs ??
    (!identityLocked && coverage?.summaryParagraphs.length
      ? coverage.summaryParagraphs
      : [
          `${config.regionLabel}에서 상담할 때는 상속·매매·법인 중 어떤 업무인지와 부동산·법인 주소를 먼저 알려 주시면 됩니다.`,
        ]);

  const practiceFocus = identity?.practiceFocus ?? [
    { label: "상속등기", href: "/부산상속등기", note: "명의 이전·협의분할" },
    { label: "부동산등기", href: "/부산부동산등기", note: "매매·담보" },
    { label: "법인등기", href: "/부산법인등기", note: "설립·임원·본점" },
  ];

  const whenNeeded =
    identity?.checkFirst.map(
      (item) => `${config.regionLabel} 상담 전: ${item}`,
    ) ??
    [
      `${config.regionLabel} 부동산·법인 소재지`,
      `${config.regionLabel}에서 상속·매매·법인 중 어떤 업무인지`,
      "기한(상속 3개월, 임원변경 등기)이 있는지",
    ];

  const consultationCases = (
    identity?.typicalSituations ?? [
      {
        title: `${config.regionLabel}에서 자주 검토하는 상황`,
        summary: `${config.regionLabel} 생활권에서 ${josa(serviceLabel, "을/를")} 진행할 때는 관할·서류·일정을 사건 내용에 맞춰 확인합니다.`,
      },
    ]
  ).map((row) => ({
    title: row.title,
    summary: `${row.summary} 실제 상담 기록이 아니라 절차를 이해하기 위한 예시입니다.`,
  }));

  const faqs: ServiceFaq[] = [
    ...(identity?.faqs ?? []),
    {
      question: `${config.regionLabel} 법무사 사무소는 어디에 있나요?`,
      answer: `다옴법무사사무소는 부산 해운대구 센텀에 있습니다. ${config.regionLabel} 사건은 전화·카카오톡·방문(예약)으로 상담합니다.`,
    },
    {
      question: `${config.regionLabel} 관할 등기소는 어디인가요?`,
      answer: getJurisdictionGuide(config).jurisdictionNote,
    },
    {
      question: `${config.regionLabel} 비용은 바로 나오나요?`,
      answer:
        "수임료와 세금·공과금은 별도입니다. 부동산 가액·상속인 수·법인 변경 내용에 따라 달라지며, 확정 금액은 서류 확인 후 안내합니다.",
    },
  ];
  if (coverage?.faqs.length) {
    faqs.push(...coverage.faqs);
  }

  const primaryKeywords = [
    `${config.regionLabel} 법무사`,
    ...(coverage?.extraKeywords ?? []),
    ...(regionRecommendKeywords[config.slug] ?? []),
  ].filter((item, index, list) => list.indexOf(item) === index);

  const neighborhoodLinks = (config.linkedNeighborhoodSlugs ?? []).map((slug) => ({
    href: `/${slug}`,
    label: neighborhoodSlugToLabel(slug),
  }));

  // 구 허브의 업무별 접수처 — 부동산등기 등기소는 SSOT(busan-registry), 법인등기는 부산 전역 등기국
  const registryOffice = identity?.filingTable ? getRegistryOfficeForRegionKey(config.regionKey) : null;
  const filingSection = registryOffice
    ? [
        {
          title: `${config.regionLabel}에서 맡기는 업무별 접수처`,
          body: `같은 ${config.regionLabel} 사건이라도 업무에 따라 접수하는 기관이 다릅니다. 부동산은 소재지, 회사는 본점, 상속포기·한정승인은 고인의 마지막 주소를 기준으로 봅니다.`,
          table: {
            caption: `${config.regionLabel} 업무별 접수처`,
            columns: [
              { key: "work", header: "업무" },
              { key: "office", header: "접수처" },
              { key: "basis", header: "기준" },
            ],
            rows: [
              {
                work: "부동산등기(상속·매매·증여·근저당)",
                office: `${registryOffice.name}(${registryOffice.address})`,
                basis: `${config.regionLabel} 부동산 소재지`,
              },
              {
                work: "법인등기(설립·임원변경·본점이전)",
                office: "부산지방법원 등기국(부산광역시 연제구 법원로 8)",
                basis: "부산광역시 안 본점 — 등기소의 설치와 관할구역에 관한 규칙 제4조 제1항",
              },
              {
                work: "상속포기·한정승인",
                office: "고인의 마지막 주소지 가정법원(부산이면 부산가정법원)",
                basis: "상속인 주소지가 아니라 고인의 마지막 주소",
              },
              {
                work: "개인회생·파산",
                office: "부산회생법원",
                basis: "부산 거주 채무자 사건 대부분(사건별 확인)",
              },
            ],
          },
        },
      ]
    : [];

  // 2026-12-22: 구·생활권 허브에 사무소가 직접 찍은 관할 등기소·구청 사진과 실제 접수처를 둔다.
  // 같은 사진·접수처 문장은 업무사례 동 페이지에만 있었고, 구 허브 본문은 구 이름만 다른 공통 문장이 대부분이었다.
  const officeSection = buildRegionOfficeSection(config.regionKey, config.regionLabel, Boolean(registryOffice));
  if (registryOffice && officeSection?.images && filingSection[0]) {
    Object.assign(filingSection[0], { images: officeSection.images });
  }

  const extraPageSections = [
    ...filingSection,
    ...(!registryOffice && officeSection ? [officeSection] : []),
    {
      title: `${config.regionLabel}에서 자주 맡기시는 업무`,
      body: `${config.regionLabel}에서 자주 문의하시는 아래 업무를 중심으로 안내합니다.`,
      items: practiceFocus.map((item) => `${item.label}: ${item.note}`),
      links: practiceFocus.map((item) => ({ href: item.href, label: item.label })),
    },
    {
      title: `${config.regionLabel}에서 먼저 확인할 사항`,
      body: "상담 전에 아래만 정리해 주셔도 다음 절차를 나눌 수 있습니다.",
      items: identity?.checkFirst ?? whenNeeded,
    },
    ...(coverage
      ? [
          {
            title: `${config.regionLabel} 동·생활권에서 찾는 경우`,
            body: coverage.coverageBody,
            items: coverage.coverageItems,
            links: [
              ...neighborhoodLinks,
              { href: "/busan-legal-map", label: "부산 구·군 법률지도" },
            ],
          },
        ]
      : []),
    {
      title: "안윤정 법무사가 직접 확인하는 부분",
      body: identity?.trustLine ?? buildLawyerOpinion(config.regionLabel, "등기·상속"),
      links: [{ href: "/about", label: "안윤정 법무사 소개" }],
    },
  ];

  const relatedServiceLinks = [
    ...(isBusanDistrictHubPath(`/${config.slug}`)
      ? [{ href: "/", label: "부산 법무사" }]
      : []),
    consultHubLinkForLocalPage(config.slug),
    { href: "/busan-legal-map", label: "부산 구·군 법률지도" },
    ...practiceFocus.slice(0, 4).map((item) => ({
      href: item.href,
      label: item.label,
    })),
    { href: "/about", label: "안윤정 법무사 소개" },
  ];

  return {
    slug: config.slug,
    path: `/${config.slug}`,
    pageType: "region-hub",
    serviceSlug: config.serviceSlug,
    title,
    metaTitle,
    h1,
    description,
    summaryParagraphs: expandParagraphs,
    extraPageSections,
    primaryKeywords,
    regionLabel: config.regionLabel,
    regionKey: config.regionKey,
    neighborhoods: config.neighborhoods,
    problemStatement,
    whenNeeded,
    jurisdictionGuide: getJurisdictionGuide(config),
    consultationCase: consultationCases[0],
    consultationCases,
    legalIssues: (identity?.checkFirst ?? whenNeeded).slice(0, 4),
    precautions: [
      "관할 등기소·법원과 접수 절차, 준비서류를 사건에 맞춰 알려 드립니다.",
      "서류를 직접 보고 가능한 방법을 말씀드립니다. 서류가 아직 없어도 상황만으로 먼저 물어보셔도 됩니다.",
    ],
    procedures: service?.procedures ?? [
      "전화·카카오톡·방문(예약)으로 지역·업무·기한 확인",
      "등기부·가족관계 등 기본 자료 확인",
      "관할 기관·필요 서류·비용 항목 안내",
      "신청서 작성·접수",
      "완료 확인",
    ],
    documents: service?.documents ?? ["등기부등본", "가족관계증명서", "인감증명서", "신분증"],
    costGuide: `${config.regionLabel} 사건도 수임료와 세금·공과금을 구분해 안내합니다. ${serviceLabel} 금액은 가액·상속인 수·변경 내용에 따라 달라집니다.`,
    faqs: faqs
      .filter(
        (faq, index, list) =>
          list.findIndex((row) => row.question === faq.question) === index,
      )
      .slice(0, 8),
    lawyerOpinion: identity?.trustLine ?? buildLawyerOpinion(config.regionLabel, "등기·상속"),
    directionsNote: buildDirectionsNote(config),
    ctaDescription:
      "지역과 업무(상속·매매·법인 등), 알고 있는 주소만 알려 주셔도 다음 확인 항목을 정리합니다.",
    relatedBlogHrefs: getRelatedBlogPosts(config.serviceSlug).slice(0, 2),
    relatedServiceLinks,
    relatedRegionLinks: [
      ...neighborhoodLinks.slice(0, 6),
      ...(ADJACENT_DISTRICT_HUBS[`/${config.slug}`] ?? []),
    ].filter(
      (link, index, list) => list.findIndex((row) => row.href === link.href) === index,
    ),
    breadcrumbParent: { href: "/busan-legal-map", label: "부산 법률지도" },
    stationSections: buildStationSectionsForHost(`/${config.slug}`),
  };
}

function topicParticle(word: string): "은" | "는" {
  const code = word.trim().charCodeAt(word.trim().length - 1);
  if (code < 0xac00 || code > 0xd7a3) return "는";
  return (code - 0xac00) % 28 === 0 ? "는" : "은";
}

function buildConversionGuidePage(
  config: LocalLandingConfig,
  topic: ConversionTopic,
): LocalLandingPage {
  const summaryParagraphs = topic.summaryParagraphs ?? [topic.description ?? topic.title];
  const consultationCases = topic.consultationCases ?? [
    {
      title: `${topic.title} — 이해를 위한 예시`,
      summary: "상황을 단순화한 예시입니다. 실제 사건은 서류를 확인한 뒤 진행 순서를 정합니다.",
    },
  ];
  return {
    slug: config.slug,
    path: `/${config.slug}`,
    pageType: "conversion",
    serviceSlug: topic.serviceSlug,
    title: topic.title,
    metaTitle: topic.metaTitle,
    h1: topic.h1 ?? topic.title,
    description: topic.description ?? summaryParagraphs[0],
    summaryParagraphs,
    extraPageSections: topic.sections,
    regionLabel: config.regionLabel,
    regionKey: config.regionKey,
    neighborhoods: config.neighborhoods,
    problemStatement: summaryParagraphs[0],
    whenNeeded: topic.whenNeeded ?? [],
    jurisdictionGuide: getJurisdictionGuide(config),
    consultationCase: consultationCases[0],
    consultationCases,
    legalIssues: topic.checkPoints ?? [],
    precautions: [
      "사건마다 필요한 서류와 기한이 달라질 수 있어, 등기부와 가족관계·결의 서류를 확인한 뒤 안내합니다.",
    ],
    procedures: topic.procedures ?? [],
    documents: topic.documentList,
    costGuide: topic.costNote ?? "",
    faqs: topic.uniqueFaqs ?? [],
    lawyerOpinion: buildLawyerOpinion("부산", topic.title),
    directionsNote: buildDirectionsNote(config),
    relatedBlogHrefs: getRelatedBlogPosts(topic.serviceSlug),
    relatedServiceLinks: topic.relatedServiceLinks ?? [],
    ctaDescription:
      topic.ctaDescription ??
      "지금 상황과 가지고 계신 서류만 알려 주셔도 다음에 확인할 내용을 정리해 드립니다.",
    relatedRegionLinks: [],
  };
}

function buildConversionPage(config: LocalLandingConfig): LocalLandingPage | null {
  const topic = config.conversionKey ? conversionTopics[config.conversionKey] : null;
  if (!topic) return null;

  if (topic.kind === "guide") return buildConversionGuidePage(config, topic);

  const serviceLabel =
    topic.key === "lawyer-fee-busan" || topic.key === "lawyer-fee-table"
      ? "등기·상속·법인"
      : (serviceLabels[topic.serviceSlug] ?? topic.title);
  const neighborhoodArea = formatPlaceList("부산", config.neighborhoods);

  const problemStatement = topic.uniqueProblemStatement
    ? topic.uniqueProblemStatement
    : `${topic.title} 비용은 사건마다 다릅니다. 보수와 실비를 구분해 안내하며, 상담 후 예상 범위를 설명합니다. 다옴법무사사무소는 ${neighborhoodArea} 일대를 포함한 부산 전역 의뢰인을 상담합니다.`;

  const isRenunciationCost = topic.key === "renunciation-cost";

  const whenNeeded = topic.whenNeeded?.length
    ? topic.whenNeeded
    : [
        `${josa(serviceLabel, "을/를")} 진행하기 전 예상 비용을 비교하고 싶을 때`,
        `가족·동업자와 비용 분담을 논의해야 할 때`,
        `등기 수수료·세금·법무사 보수를 구분해 알고 싶을 때`,
        `보정·병행 등기 등 추가 비용 가능성을 확인하고 싶을 때`,
      ];

  const consultationCases = topic.consultationCases?.length
    ? topic.consultationCases
    : topic.skipMortgageExample
    ? [
        {
          title: `${topic.title} — 이해를 위한 예시`,
          summary: `상황을 단순화한 예시입니다. ${neighborhoodArea} 일대에서 ${serviceLabel} 비용을 문의하는 경우, ${config.caseAngle ?? "관련 자료와 당사자 구성을 확인한 뒤"} 법무사 보수와 사건별 실비를 항목별로 구분해 안내하고 진행 여부를 결정하는 흐름이 일반적입니다. 개별 사정에 따라 결론이 달라질 수 있습니다.`,
        },
        {
          title: `서류 확인 후 확정 — 이해를 위한 예시`,
          summary: `전화로는 구성만 안내하고, 등기부·가족관계·결의서류 확인 뒤에야 항목이 정해지는 경우가 있습니다. 실제 금액은 사건별 확인이 필요합니다.`,
        },
        {
          title: `비대면 견적 문의 — 이해를 위한 예시`,
          summary: `카카오톡으로 등기부·가족관계증명서를 보내주신 뒤 대략적인 구성을 안내하고, 방문 없이 진행하는 경우도 있습니다. 확정 견적은 서류 확인 후입니다.`,
        },
      ]
    : [
        {
          title: `${topic.title} — 이해를 위한 예시`,
          summary: `상황을 단순화한 예시입니다. ${neighborhoodArea} 일대에서 ${serviceLabel} 비용을 문의하는 경우, ${config.caseAngle ?? "등기부와 상황을 확인한 뒤"} 법무사 보수·등기 수수료·세금을 항목별로 구분해 안내하고 진행 여부를 결정하는 흐름이 일반적입니다. 개별 사정에 따라 결론이 달라질 수 있습니다.`,
        },
        {
          title: `복합 사건 견적 — 이해를 위한 예시`,
          summary: `상속등기와 저당권 말소가 함께 필요한 사건에서 단계별 비용 구성을 미리 안내해 일정과 예산을 맞추는 경우가 있습니다. 실제 금액은 사건별 확인이 필요합니다.`,
        },
        {
          title: `비대면 견적 문의 — 이해를 위한 예시`,
          summary: `카카오톡으로 등기부·가족관계증명서를 보내주신 뒤 대략적인 구성을 안내하고, 방문 없이 진행하는 경우도 있습니다. 확정 견적은 서류 확인 후입니다.`,
        },
      ];

  const factorsAreSentences = topic.costFactors.every((f) => /[.다]$/.test(f.trim()));
  const genericFaqs: ServiceFaq[] = [
    {
      question: `${topic.title}${topicParticle(topic.title)} 얼마나 드나요?`,
      // 문장형 요인은 상담 포인트 목록에 이미 나오므로 FAQ는 직접 답만 둔다(같은 문장 3회 반복 방지).
      answer: factorsAreSentences
        ? "업무 종류와 부동산 가액·상속인 수·법인 변경사항 등을 알려 주시면 평일 2시간 안에 보수·세금·공과금을 항목별 예상 금액으로 나눠 회신합니다."
        : `${topic.costFactors.join(", ")} 등에 따라 달라집니다. 업무명과 핵심 정보만 남겨 주셔도 평일 2시간 안에 항목별 예상 금액을 나눠 회신합니다.`,
    },
    isRenunciationCost
      ? {
          question: "상속포기 법무사 수수료와 보수는 별도인가요?",
          answer:
            "네. 상속포기 법무사 수수료는 가정법원 인지대·송달료와 증명서 발급 실비이고, 보수는 신고서 작성·접수 수임료입니다. 비용은 그 둘의 합입니다. 취득세·등기신청수수료는 상속포기 신고에 들지 않습니다.",
        }
      : {
          question: `법무사 수임료와 등기 수수료는 별도인가요?`,
          answer:
            "네. 법무사 수임료, 등기신청 수수료, 등록면허세·취득세 등 세금은 별도 항목입니다. 해당 사건에 실제로 발생하는 항목만 안내합니다.",
        },
    {
      question: `견적은 어떻게 받나요?`,
      answer: "전화·카카오톡·방문 상담 후 사건 내용을 확인하고 항목별로 안내합니다. 업무명과 핵심 정보만 보내주셔도 어떤 항목이 필요한지부터 구분합니다.",
    },
    {
      question: `추가 비용이 발생할 수 있나요?`,
      answer: "보정명령·병행 등기·해외 서류 인증 등 부가 업무가 있으면 추가될 수 있으며, 사전에 설명합니다.",
    },
    {
      question: `기한이 촉박하면 비용이 더 드나요?`,
      answer: "긴급 진행 자체로 수임료가 달라지지는 않습니다. 다만 세금 신고 기한 등을 넘기면 가산세처럼 별도 부담이 생길 수 있어, 기한이 있는 절차인지 먼저 확인합니다.",
    },
  ];
  const faqs: ServiceFaq[] = topic.uniqueFaqs?.length
    ? [...topic.uniqueFaqs, ...genericFaqs].filter(
        (faq, index, arr) =>
          arr.findIndex((row) => row.question === faq.question) === index,
      )
    : genericFaqs;

  const isLawyerFeeBusan = topic.key === "lawyer-fee-busan";
  const feeProblemStatement = isLawyerFeeBusan
    ? `부산 법무사 비용·수수료를 검색하시는 분들은 대개 ‘얼마가 드는지’보다 ‘무엇을 내는 돈인지’를 먼저 알고 싶어 하십니다. 법무사 보수와 취득세·등록면허세·국민주택채권·증명서·등기신청수수료는 성격이 다릅니다. 같은 업무라도 부동산 가액, 상속인 수, 법인 변경사항, 채권자 수, 말소·보정 병행 여부에 따라 달라집니다. 업무명과 핵심 정보만 남겨 주셔도 평일 2시간 안에 항목별 예상 금액을 나눠 회신합니다. 다옴법무사사무소는 ${neighborhoodArea} 일대를 포함한 부산 전역 의뢰인에게 항목별 구성을 구분해 설명합니다. 견적에서는 포함 항목(말소·보정·출장·복대리)을 같이 적어 드립니다.`
    : problemStatement;

  return {
    slug: config.slug,
    path: `/${config.slug}`,
    pageType: "conversion",
    serviceSlug: topic.serviceSlug,
    title: topic.title,
    metaTitle: isLawyerFeeBusan
      ? "부산 법무사 비용은 어떻게 정해질까｜보수·세금·공과금을 구분해서 확인하세요"
      : topic.metaTitle,
    h1: isLawyerFeeBusan
      ? "부산 법무사 비용은 어떻게 정해질까"
      : (topic.h1 ?? topic.title),
    primaryKeywords: topic.focusKeywords,
    description: isLawyerFeeBusan
      ? "부산 법무사 비용·수수료는 보수와 세금·공과금이 다릅니다. 같은 업무라도 달라지는 이유와 견적 전 준비자료를 안내합니다. 업무명만 남겨 주셔도 평일 2시간 안에 항목별 예상 금액을 나눠 회신합니다."
      : (topic.description ??
        `${topic.title}${topicParticle(topic.title)} 법무사 보수와 세금·공과금을 나눠 봐야 전체 금액을 판단할 수 있습니다. ${topic.costFactors.slice(0, 3).join(", ")} 등 금액이 달라지는 요인을 정리했습니다.`),
    regionLabel: config.regionLabel,
    regionKey: config.regionKey,
    neighborhoods: config.neighborhoods,
    problemStatement: feeProblemStatement,
    whenNeeded,
    jurisdictionGuide: getJurisdictionGuide(config),
    consultationCase: consultationCases[0],
    consultationCases,
    legalIssues: factorsAreSentences
      ? topic.costFactors
      : topic.costFactors.map((f) => `금액이 달라지는 요인: ${f}`),
    precautions: [
      "지나치게 낮은 금액만으로 비교하기보다 포함 항목(말소·보정·출장·복대리)을 확인하세요.",
      "인터넷 평균 비용과 실제 사건 비용은 차이가 날 수 있습니다.",
      "업무명과 핵심 정보만 남겨 주셔도 평일 2시간 안에 항목별 예상 금액을 나눠 회신합니다.",
    ],
    procedures: topic.procedures?.length
      ? topic.procedures
      : [
          "상담(전화·카카오톡·방문)으로 업무·기한·보유 자료를 확인합니다",
          "등기부 등 관련 자료를 확인합니다",
          "보수·세금·공과금을 구분해 항목별로 안내합니다",
          "포함 범위와 별도 항목을 확인한 뒤 진행 여부를 정합니다",
        ],
    proceduresTitle:
      topic.proceduresTitle ??
      (topic.procedures?.length ? "핵심 절차" : "견적을 나누는 순서"),
    documents: topic.documentList,
    documentsTitle: topic.documentsTitle ?? "견적 전에 알려주실 내용",
    costGuide: factorsAreSentences
      ? `비용은 법무사 보수와 세금·공과금을 나눠서 봅니다. ${topic.timelineNotes.join(" ")}`
      : `${topic.title}${topicParticle(topic.title)} ${topic.costFactors.join(", ")}에 따라 달라집니다. ${topic.timelineNotes.join(" ")}`,
    faqs: faqs.slice(0, 10),
    lawyerOpinion: buildLawyerOpinion("부산", topic.title),
    directionsNote: buildDirectionsNote(config),
    relatedBlogHrefs: getRelatedBlogPosts(topic.serviceSlug),
    relatedServiceLinks: isLawyerFeeBusan
      ? [
          { href: "/부산법무사상담", label: "상담 전 비용·준비서류 안내" },
          { href: "/부산법무사보수표", label: "부산 법무사 보수표 참고" },
          { href: "/부산법률상담", label: "부산 법률상담 절차" },
          { href: "/부동산등기비용", label: "부동산등기 비용 항목" },
        ]
      : (topic.relatedServiceLinks ?? []),
    ctaDescription: isLawyerFeeBusan
      ? "확인하고 싶은 비용 항목과 준비된 자료를 남겨 주시면, 접수 가능 여부와 보수·공과금의 대략적 구성을 먼저 안내합니다. 확정 견적은 서류 확인 후입니다."
      : (topic.ctaDescription ??
        "업무명과 핵심 정보를 보내주시면 어떤 항목이 필요한지부터 구분합니다. 확정 금액은 자료 확인 후입니다."),
    relatedRegionLinks: [],
  };
}

function buildCourtRegistryPage(config: LocalLandingConfig): LocalLandingPage | null {
  const inst = config.institutionKey ? institutionTopics[config.institutionKey] : null;
  if (!inst) return null;

  const service = getServiceBySlug(inst.primaryServiceSlug);
  const serviceLabel = serviceLabels[inst.primaryServiceSlug] ?? "등기·상속";
  const neighborhoods = config.neighborhoods.join(", ");

  const problemStatement = `${inst.institutionName} 관련 절차를 앞두고 계신가요? ${inst.jurisdictionNote} 방문 전에 관할, 서류, 신청 순서를 미리 확인하는 것이 중요합니다. 다옴법무사사무소는 부산 해운대 센텀에 있으며, ${neighborhoods} 일대를 포함해 ${inst.institutionName} 접수 전 상담과 관련 신청서·첨부서류 작성 및 제출 대행을 지원합니다. 공식 기관 사이트는 아니며, 실무상 접수 절차와 준비서류를 법무사 관점에서 안내합니다.`;

  const whenNeeded = [
    `${inst.institutionName}에 ${serviceLabel} 관련 서류를 접수해야 할 때`,
    `관할이 맞는지 확인이 필요할 때`,
    `신청서 작성·첨부 서류를 점검하고 싶을 때`,
    `보정명령을 받아 대응 방법을 알고 싶을 때`,
  ];

  const consultationCases = [
    {
      title: `${inst.institutionName} 접수 전 확인`,
      summary: `${inst.institutionName.startsWith(config.regionLabel) ? inst.institutionName : `${config.regionLabel}에서 ${inst.institutionName}`} 접수를 앞둔 경우 관할과 서류를 먼저 확인하는 흐름입니다.`,
    },
    {
      title: `보정명령이 있는 경우`,
      summary: `신청서 보완이 필요하면 보정 기한 내 서류를 준비해 재접수하는 흐름입니다.`,
    },
    {
      title: `방문 전 서류 검토`,
      summary: `방문 전 카카오톡으로 서류를 검토하고 당일 접수만 방문하는 경우도 있습니다. 일반적 진행 안내입니다.`,
    },
  ];

  const faqs: ServiceFaq[] = [
    {
      question: `${inst.institutionName} 주소와 찾아가는 방법은?`,
      answer: `${inst.address}. ${inst.accessNote}`,
    },
    {
      question: `관할은 어떻게 정해지나요?`,
      answer: inst.jurisdictionNote,
    },
    {
      question: `어떤 서류가 필요한가요?`,
      answer: inst.documentTips.join(", "),
    },
    {
      question: `법무사가 대리 접수할 수 있나요?`,
      answer: "위임장을 작성하시면 대리 접수가 가능한 사건이 많습니다. 사건 유형별로 상담해 드립니다.",
    },
    {
      question: `인터넷등기소로 대체할 수 있나요?`,
      answer: "전자등기 가능 여부는 사건에 따라 다릅니다. 방문 없이 진행 가능한지 먼저 확인합니다.",
    },
    {
      question: `접수 전 확인할 실무 사항은?`,
      answer: inst.practicalNotes.join(" "),
    },
  ];

  return {
    slug: config.slug,
    path: `/${config.slug}`,
    pageType: "court-registry",
    serviceSlug: inst.primaryServiceSlug,
    title: `${inst.institutionName} ${serviceLabel}`,
    h1: `${inst.institutionName} — 접수 절차·서류 안내`,
    description: `${inst.institutionName} 관할·접수 절차·준비서류 — 부산 다옴법무사사무소. ${neighborhoods} 상담. 공식 기관이 아닌 법무사 실무 안내.`,
    regionLabel: config.regionLabel,
    regionKey: config.regionKey,
    neighborhoods: config.neighborhoods,
    problemStatement,
    whenNeeded,
    jurisdictionGuide: getJurisdictionGuide(config, config.institutionKey),
    consultationCase: consultationCases[0],
    consultationCases,
    legalIssues: inst.practicalNotes,
    precautions: [
      "본 사무소는 법원·등기소와 공식 제휴 관계가 아닙니다.",
      "법원이나 등기소가 지정한 곳이 아니라, 의뢰인이 직접 선택하는 개인 법무사사무소입니다.",
      "접수 마감 시각·휴무일은 당일 기관 안내를 확인하세요.",
    ],
    procedures: service?.procedures ?? [
      "관할·사건 유형 확인",
      "필요 서류 목록 작성",
      "신청서·첨부서류 준비",
      "접수(방문 또는 전자)",
      "보정·완료 확인",
    ],
    documents: inst.documentTips,
    costGuide: `법무사 수임료는 사건 유형에 따라 다릅니다. ${inst.institutionName} 접수 수수료·인지대는 별도이며 상담 시 안내합니다.`,
    faqs,
    lawyerOpinion: buildLawyerOpinion(config.regionLabel, `${inst.institutionName} 관련 ${serviceLabel}`),
    directionsNote: `${inst.address} — ${inst.accessNote} ${buildDirectionsNote(config)}`,
    ctaDescription:
      "법원·등기소 접수 전에는 관할, 서류, 신청 순서를 미리 확인하는 것이 중요합니다. 다옴법무사사무소 안윤정 법무사가 현재 상황에 맞는 절차를 안내해드리겠습니다.",
    relatedBlogHrefs: getRelatedBlogPosts(inst.primaryServiceSlug),
    relatedServiceLinks: [
      ...(config.institutionKey?.includes("registry")
        ? [{ href: "/부산등기법무사", label: "부산 등기 상담" }]
        : []),
      ...inst.relatedServiceSlugs.map((slug) => ({
        href: serviceLinkPath(slug),
        label: serviceLabels[slug] ?? slug,
      })),
    ],
    relatedRegionLinks: [],
  };
}

function buildBusinessZonePage(config: LocalLandingConfig): LocalLandingPage | null {
  const zone = config.businessZoneKey ? businessZoneTopics[config.businessZoneKey] : null;
  if (!zone) return null;

  const service = getServiceBySlug(zone.serviceSlug);
  const serviceLabel = serviceLabels[zone.serviceSlug] ?? zone.title;
  const neighborhoods = config.neighborhoods.join(", ");

  const problemStatement = `${zone.zoneName} 일대에서 ${zone.title} 수요가 꾸준합니다. ${zone.zoneContext} 창업·입주·투자 유치 과정에서 법인 설립등기·임원변경·본점 이전등기가 필요한 경우가 많습니다. ${neighborhoods} 인근 기업·스타트업·전문서비스 업체가 문의하시는 ${serviceLabel} 절차를 다옴법무사사무소가 상담·진행합니다. 정관·주주총회 결의·등기신청서 작성 오류는 보정과 지연으로 이어질 수 있어 사전 점검이 중요합니다.`;

  const whenNeeded = zone.commonCases.map(
    (c) => `${zone.zoneName}에서 ${c}가 필요한 경우`,
  );

  const consultationCases = zone.commonCases.slice(0, 3).map((c, i) => ({
    title: `${zone.zoneName} ${serviceLabel} 사례 ${i + 1}`,
    summary: `${zone.zoneName} 소재 의뢰인이 ${josa(c, "을/를")} 진행하셨습니다. ${config.caseAngle ?? "정관·결의서를 확인한 뒤"} 관할 등기소에 접수했습니다.`,
  }));

  const faqs: ServiceFaq[] = [
    {
      question: `${zone.zoneName} 법인등기 관할 등기소는?`,
      answer: getJurisdictionGuide(config).jurisdictionNote,
    },
    {
      question: `${zone.title} 기간은?`,
      answer: "서류 준비가 되면 보통 1~2주 내외입니다. 보정 여부에 따라 달라집니다.",
    },
    {
      question: `설립 후 사업자등록도 도와주나요?`,
      answer: "등기 완료 후 사업자등록·계좌 개설 안내까지 설명해 드립니다.",
    },
    {
      question: `1인 법인도 가능한가요?`,
      answer: "1인 주식회사 설립이 가능합니다. 자본금·정관 설계를 상담해 드립니다.",
    },
    {
      question: `임원변경 지연 시 과태료가 있나요?`,
      answer: "결의 후 등기 기한을 넘기면 과태료가 부과될 수 있습니다. 빠른 접수를 권합니다.",
    },
  ];

  return {
    slug: config.slug,
    path: `/${config.slug}`,
    pageType: "business-zone",
    serviceSlug: zone.serviceSlug,
    title: zone.title,
    h1: `${zone.title} — ${zone.zoneName} 법인 설립·등기`,
    description: `${withRegionLabel("부산", zone.title)} — ${zone.zoneName} 법인 설립·등기·임원변경. 다옴법무사사무소 안윤정 법무사.`,
    regionLabel: config.regionLabel,
    regionKey: config.regionKey,
    neighborhoods: config.neighborhoods,
    problemStatement,
    whenNeeded,
    jurisdictionGuide: getJurisdictionGuide(config),
    consultationCase: consultationCases[0],
    consultationCases,
    legalIssues: [
      `${zone.zoneName} 법인은 본점 주소 변경 시 관할 등기소가 바뀔 수 있습니다.`,
      "정관과 등기부 불일치는 거래·대출에서 문제가 됩니다.",
      "임원 자격·결의 요건 미충족 시 반려됩니다.",
    ],
    precautions: [
      "투자 유치·지분 변동 시 정관·주주명부를 함께 점검하세요.",
      "사업자등록 업종·본점 주소는 등기와 일치해야 합니다.",
    ],
    procedures: service?.procedures ?? [
      "상담·정관 검토",
      "주주총회·이사회 결의",
      "등기신청서 작성",
      "관할 등기소 접수",
      "등기 완료·사업자등록 안내",
    ],
    documents: service?.documents ?? ["정관", "주주총회 의사록", "인감증명서"],
    costGuide: `${zone.zoneName} ${serviceLabel} 비용은 자본금·임원 수·변경 항목에 따라 다릅니다. 상담 후 견적을 안내합니다.`,
    faqs,
    lawyerOpinion: buildLawyerOpinion(zone.zoneName, zone.title),
    directionsNote: buildDirectionsNote(config),
    ctaDescription: consultationCopy.default,
    relatedBlogHrefs: getRelatedBlogPosts(zone.serviceSlug),
    relatedServiceLinks: zone.relatedServiceSlugs.map((slug) => ({
      href: serviceLinkPath(slug),
      label: serviceLabels[slug] ?? slug,
    })),
    relatedRegionLinks: (config.linkedNeighborhoodSlugs ?? []).map((slug) => ({
      href: `/${slug}`,
      label: neighborhoodSlugToLabel(slug),
    })),
  };
}

function buildRealEstateDevPage(config: LocalLandingConfig): LocalLandingPage | null {
  const topic = config.realEstateDevKey ? realEstateDevTopics[config.realEstateDevKey] : null;
  if (!topic) return null;

  const service = getServiceBySlug(topic.serviceSlug);
  const neighborhoods = config.neighborhoods.join(", ");
  const topicLead = topic.title.startsWith("부산")
    ? topic.title
    : `부산에서 ${topic.title}`;

  const problemStatement = `${topicLead} 관련 문의가 늘고 있습니다. ${topic.topicContext} 재개발·재건축·신축 분양·토지 상속 등은 일반 매매와 권리 관계가 다릅니다. ${neighborhoods} 일대 사건도 조합원 지위·분양권·저당권·상속인 협의가 겹치면 절차가 복잡해집니다. 다옴법무사사무소는 ${topic.legalPoints.join(" ")} 등 실무 포인트를 중심으로 상담·진행합니다.`;

  const whenNeeded = [
    `${topic.title}가 필요한 부동산·상속 상황`,
    `조합원 지위·분양권 승계가 필요할 때`,
    `신축 입주 후 최초 등기를 진행할 때`,
    `토지·농지 상속 후 명의 정리가 필요할 때`,
  ];

  const consultationCases = [
    {
      title: `${topic.title} 상담 사례`,
      summary: `${config.regionLabel}에서 ${josa(topic.title, "을/를")} 검토할 때는 ${config.caseAngle ?? "관련 자료와 당사자 구성을 확인한 뒤"} 법무사 보수와 사건별 실비를 항목별로 구분해 안내하는 흐름이 일반적입니다.`,
      href: config.relatedCaseSlug
        ? `/services/cases/${config.relatedCaseSlug}`
        : undefined,
    },
    {
      title: `상속·매매 병행 사례`,
      summary: `상속등기 완료 후 매매까지 일정을 맞춘 사례입니다.`,
    },
    {
      title: `저당권 정리 후 등기 사례`,
      summary: `대출·근저당 말소를 선행한 뒤 소유권이전등기를 진행한 사례입니다.`,
    },
  ];

  const faqs: ServiceFaq[] = [
    {
      question: `${josa(topic.title, "과/와")} 일반 매매 등기의 차이는?`,
      answer: topic.legalPoints.join(" "),
    },
    {
      question: `관할 등기소는 어디인가요?`,
      answer: getJurisdictionGuide(config).jurisdictionNote,
    },
    {
      question: `필요 서류는?`,
      answer: service?.documents.join(", ") ?? "등기부등본, 원인증서, 인감증명서 등 사건에 따라 다릅니다.",
    },
    {
      question: `기간은 얼마나 걸리나요?`,
      answer: "서류·저당권 정리·보정 여부에 따라 수 주 내외입니다.",
    },
    {
      question: `상속포기·한정승인과 함께 진행할 수 있나요?`,
      answer: "채무가 우려되면 상속포기·한정승인을 먼저 검토한 뒤 등기 순서를 정합니다.",
    },
  ];

  return {
    slug: config.slug,
    path: `/${config.slug}`,
    pageType: "real-estate-dev",
    serviceSlug: topic.serviceSlug,
    title: topic.title,
    h1: `${topic.title} 절차·서류 안내`,
    description: `${withRegionLabel("부산", topic.title)} — ${topic.topicContext}. 다옴법무사사무소 안윤정 법무사. ${neighborhoods} 상담.`,
    regionLabel: config.regionLabel,
    regionKey: config.regionKey,
    neighborhoods: config.neighborhoods,
    problemStatement,
    whenNeeded,
    jurisdictionGuide: getJurisdictionGuide(config),
    consultationCase: consultationCases[0],
    consultationCases,
    legalIssues: topic.legalPoints,
    precautions: [
      "조합·시행사 서류와 등기 원인증서 내용이 일치해야 합니다.",
      "재개발·재건축 단계에 따라 필요 서류가 달라집니다.",
      "농지·임야는 취득 자격·분할 규정을 추가로 확인하세요.",
    ],
    procedures: service?.procedures ?? [
      "등기부·조합 서류 확인",
      "상속인·매수인 협의",
      "세금·말소 등기 정리",
      "등기신청·접수",
      "완료 확인",
    ],
    documents: service?.documents ?? ["등기부등본", "계약서·협의서", "인감증명서"],
    costGuide: `${topic.title} 비용은 부동산 가액·말소 등기·상속인 수에 따라 다릅니다. 상담 후 견적을 안내합니다.`,
    faqs,
    lawyerOpinion: buildLawyerOpinion(config.regionLabel, topic.title),
    directionsNote: buildDirectionsNote(config),
    ctaDescription: consultationCopy.default,
    relatedBlogHrefs: getRelatedBlogPosts(topic.serviceSlug),
    relatedServiceLinks: topic.relatedServiceSlugs.map((slug) => ({
      href: serviceLinkPath(slug),
      label: serviceLabels[slug] ?? slug,
    })),
    relatedRegionLinks: [],
  };
}

export function buildExpansionLandingPage(
  config: LocalLandingConfig,
): LocalLandingPage | null {
  const pageType = config.pageType ?? "service-region";

  switch (pageType) {
    case "region-hub":
      return buildRegionHubPage(config);
    case "conversion":
      return buildConversionPage(config);
    case "court-registry":
      return buildCourtRegistryPage(config);
    case "business-zone":
      return buildBusinessZonePage(config);
    case "real-estate-dev":
      return buildRealEstateDevPage(config);
    default:
      return null;
  }
}
