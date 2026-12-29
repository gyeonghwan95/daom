import { getSeoEntityById } from "@/data/seo";
import { getLocalChampionOverlay } from "@/data/seo/local-champion-overlays";
import { getSeoLandingSlugOverlay } from "@/data/seo/region-service-overlays";
import { getSeoLandingFactSheet } from "@/data/seo/seo-landing-fact-sheets";
import { getDistrictInheritanceSheet } from "./district-inheritance";
import { buildMetaDescription, buildMetaTitle } from "@/lib/pageData/seo";
import { createPageData, ensureMinContent } from "@/lib/pageData/template-helpers";
import type { PageData, PageRelatedLink } from "@/lib/pageData/types";
import { buildStationSectionsForHost } from "@/lib/seo/station-sections";
import { getServiceImage } from "@/lib/site-images";
import { getLawyerSlugLabel, resolveServiceSiteSlug } from "./labels";
import { buildSeoLandingContent } from "./content";
import { applyServiceIntentFixes } from "./service-intent-fixes";
import type { SeoLandingSpec } from "./types";
import { buildRegionJurisdictionSection } from "./region-jurisdiction";
import { buildRegionOfficeSection } from "@/lib/local-landing/expansion/builder-expansion";
import { serviceLinkPath } from "@/lib/seo/service-path";

/**
 * 구 상속등기 페이지(틀 경로) 제목·H1 — '부산 ○○구 상속등기 법무사'로 시작하게 한다(2026-12-22).
 * 2026-12-14 실측: '사하구 상속 법무사' 2위, 1위는 '/사하구-상속-변호사' 주소의 사이트. 제목이 '사하구 상속등기 안내'뿐이었다.
 * 덧씌움(region-service-overlays)이 제목을 정한 남구·부산진구·기장·센텀시티역은 여기서 다루지 않는다.
 */
const BUSAN_GU_INHERIT_SEO_HEADINGS: Record<string, { metaTitle: string; h1: string }> = {
  사하구상속등기: {
    metaTitle: "부산 사하구 상속등기 법무사｜하단·괴정·다대 관할 등기소와 서류",
    h1: "부산 사하구 상속등기 법무사, 하단·괴정·다대 부동산 명의를 정리할 때",
  },
  강서구상속등기: {
    metaTitle: "부산 강서구 상속등기 법무사｜명지·대저·녹산 관할 등기소와 서류",
    h1: "부산 강서구 상속등기 법무사, 명지·대저 아파트와 농지 명의를 정리할 때",
  },
  동구상속등기: {
    metaTitle: "부산 동구 상속등기 법무사｜초량·수정·범일 관할 등기소와 서류",
    h1: "부산 동구 상속등기 법무사, 초량·수정·범일 부동산 명의를 정리할 때",
  },
  서구상속등기: {
    metaTitle: "부산 서구 상속등기 법무사｜대신·암남·남부민 관할 등기소와 서류",
    h1: "부산 서구 상속등기 법무사, 대신·암남·남부민 부동산 명의를 정리할 때",
  },
  중구상속등기: {
    metaTitle: "부산 중구 상속등기 법무사｜남포·중앙·영주 관할 등기소와 서류",
    h1: "부산 중구 상속등기 법무사, 남포·중앙·영주 부동산 명의를 정리할 때",
  },
  영도구상속등기: {
    metaTitle: "부산 영도구 상속등기 법무사｜동삼·영선·청학 관할 등기소와 서류",
    h1: "부산 영도구 상속등기 법무사, 동삼·영선·청학 부동산 명의를 정리할 때",
  },
};

function metaTitleForSeoLanding(
  spec: SeoLandingSpec,
  overlay?: ReturnType<typeof getLocalChampionOverlay>,
): string {
  const slugOverlay = getSeoLandingSlugOverlay(spec.slug);
  if (slugOverlay?.metaTitle) return slugOverlay.metaTitle;
  const guInherit = BUSAN_GU_INHERIT_SEO_HEADINGS[spec.slug];
  if (guInherit) return guInherit.metaTitle;
  if (overlay?.metaTitle) return overlay.metaTitle;
  if (spec.slug === "등기소근처법무사") {
    return "등기소 근처 법무사 | 관할·위치 확인 - 다옴법무사사무소";
  }
  if (spec.slug === "기장법무사") {
    return "기장읍 생활권 법무사 | 기장 해안·주택 등기";
  }
  if (spec.slug === "부산가정법원상속포기") {
    return "부산가정법원 상속포기 | 관할·접수 창구 확인";
  }
  switch (spec.type) {
    case "institution-lawyer":
      return buildMetaTitle(
        `${spec.institutionShortName ?? spec.institutionName} 법무사 상담`,
      );
    case "institution-service":
      return buildMetaTitle(
        `${spec.institutionShortName ?? spec.institutionName} ${spec.serviceName} 절차`,
      );
    case "service-intent":
      return buildMetaTitle(`${spec.serviceName} ${spec.intentSuffix} 안내`);
    default:
      return buildMetaTitle(spec.h1);
  }
}

function metaDescriptionFor(
  spec: SeoLandingSpec,
  overlay?: ReturnType<typeof getLocalChampionOverlay>,
): string {
  const slugOverlay = getSeoLandingSlugOverlay(spec.slug);
  if (slugOverlay?.metaDescription) return slugOverlay.metaDescription;
  if (overlay?.metaDescription) return overlay.metaDescription;
  const region = spec.regionLabel ?? "부산";
  const service = spec.serviceName ?? "법무사 업무";

  if (spec.slug === "기장법무사") {
    return buildMetaDescription(
      "기장읍 해안·주택 상속·매매 등기 상담. 군 전체는 기장군 법무사 안내, 정관·일광은 각 생활권 페이지에서 이어집니다.",
    );
  }
  if (spec.slug === "부산가정법원상속포기") {
    return "상속포기 신고의 가정법원 관할·접수 창구를 확인합니다. 3개월 기한과 가족관계 판단은 부산 상속포기 안내에서 이어집니다.";
  }
  if (spec.slug === "상속등기과태료") {
    return "상속등기에는 법정 신청기한과 과태료가 없습니다. 대신 상속 취득세는 상속개시일이 속한 달의 말일부터 6개월(외국에 주소를 둔 상속인이 있으면 9개월) 안에 신고·납부해야 하고, 늦으면 가산세가 붙습니다.";
  }

  switch (spec.type) {
    case "region-lawyer": {
      const regionEntity = spec.regionId ? getSeoEntityById(spec.regionId) : undefined;
      const localAngle = regionEntity?.description
        ? regionEntity.description.replace(/\s+/g, " ").slice(0, 42)
        : `${region} 생활권 상속·등기`;
      return buildMetaDescription(
        `${region} 법무사 상담. ${localAngle} 다옴법무사사무소는 해운대 센텀에서 직접 상담합니다.`,
      );
    }
    case "region-service":
      return buildMetaDescription(
        `${region} ${service} 절차·필요서류·비용·관할 등기소 안내. 해운대·센텀 다옴법무사사무소에서 상담 가능합니다.`,
      );
    case "service-intent":
      return buildMetaDescription(
        `${service} ${spec.intentSuffix} 정리. 사건별 준비 서류·기한·수임료 범위를 투명하게 설명드립니다.`,
      );
    case "institution-lawyer":
      return buildMetaDescription(
        `${spec.institutionName} 인근 법무사 상담. 접수 전 서류·관할·일정을 정리해 드립니다.`,
      );
    case "institution-service":
      return buildMetaDescription(
        `${spec.institutionShortName} ${service} 안내. 관할·제출 서류·접수 절차를 사건별로 설명합니다.`,
      );
    case "special":
      if (spec.slug === "등기소근처법무사") {
        return "등기소 근처 법무사 안내. 관할 등기소·전자등기·방문 필요 여부를 정리합니다. 등기업무 종류는 부산 등기 법무사 페이지에서 이어집니다.";
      }
      if (spec.slug === "부산가정법원상속포기") {
        return "상속포기 신고의 가정법원 관할·접수 창구를 확인합니다. 3개월 기한과 가족관계 판단은 부산 상속포기 안내에서 이어집니다.";
      }
      return buildMetaDescription(
        `${spec.title} 관련 절차·비용·서류 안내. 부산 전역 사건 상담, 전화·카카오톡 문의 가능합니다.`,
      );
    default:
      return buildMetaDescription(`${spec.title} 안내`);
  }
}

/** 네이버가 담당 페이지 대신 고른 페이지(2026-12-29 '부산 상속포기 법무사' 5번째)의 링크 글자를 담당 업무 이름으로 적는다 */
const OWNER_LINK_LABELS: Record<string, string> = {
  상속포기필요서류: "부산 상속포기 법무사 상담 안내",
};

function relatedLinksFor(spec: SeoLandingSpec): PageRelatedLink[] {
  const links: PageRelatedLink[] = [];

  const siteSlug = resolveServiceSiteSlug(spec.serviceId ?? "");
  if (siteSlug) {
    links.push({
      href: serviceLinkPath(siteSlug),
      label: OWNER_LINK_LABELS[spec.slug] ?? `${spec.serviceName ?? "업무"} 상세`,
    });
  }

  if (spec.regionId) {
    const region = getSeoEntityById(spec.regionId);
    if (region && region.type === "district") {
      const label = getLawyerSlugLabel(region);
      const lawyerSlug = `${label}법무사`;
      links.push({ href: `/${lawyerSlug}`, label: `${label} 법무사` });
    }
  }

  if (spec.slug === "수영구법인설립등기") {
    links.unshift({
      href: "/services/cases/suyeong-company-establishment-case",
      label: "수영구 법인설립등기 사례",
    });
  }

  if (
    spec.serviceId === "payment-order" ||
    spec.slug.includes("지급명령")
  ) {
    const paymentLinks: PageRelatedLink[] = [
      { href: "/situations/payment-order-certified-mail", label: "지급명령·내용증명·소장 선택" },
      { href: "/blog/payment-order-application-pre-check", label: "지급명령 신청 전 확인" },
      { href: "/glossary/payment-order", label: "지급명령 용어" },
      { href: "/지급명령자가진단", label: "지급명령 자가진단" },
      { href: "/내용증명작성준비", label: "내용증명 작성 준비" },
      { href: "/지급명령이의신청준비", label: "지급명령 이의신청 준비" },
      { href: "/부산가압류신청", label: "부산 가압류 신청" },
      { href: "/tools/payment-order-fee-check", label: "지급명령 준비금액 체크" },
      { href: "/민사소송", label: "민사·채권 안내" },
    ];
    if (spec.slug === "부산지방법원지급명령") {
      paymentLinks.push({
        href: "/부산지방법원동부지원지급명령",
        label: "동부지원 지급명령",
      });
    } else if (spec.slug === "부산지방법원동부지원지급명령") {
      paymentLinks.push({
        href: "/부산지방법원지급명령",
        label: "부산지방법원 지급명령",
      });
    }
    for (const link of paymentLinks.reverse()) {
      if (!links.some((item) => item.href === link.href)) {
        links.unshift(link);
      }
    }
  }

  links.push(
    { href: "/services", label: "업무안내" },
    { href: "/faq", label: "FAQ" },
    { href: "/contact", label: "상담 문의" },
  );

  return links;
}

function mapLandingPageType(spec: SeoLandingSpec) {
  if (spec.type === "region-lawyer" && spec.isHub) return "region-hub" as const;
  if (spec.type === "region-service") return "service-region" as const;
  if (spec.category === "cost") return "conversion" as const;
  if (spec.category === "court") return "court-registry" as const;
  if (spec.category === "businessDistrict") return "business-zone" as const;
  if (spec.category === "realEstate") return "real-estate-dev" as const;
  return "service-region" as const;
}

/**
 * 동 단위 담당 페이지(덧씌움 경로로 만들어지는 곳)에도 구 허브·동 허브와 같은 '등기를 접수하는 곳' 사진 섹션을 붙인다.
 * 2026-12-22: 동 검색어에서 구 허브가 동 페이지를 이기던 곳 — 동 페이지에 그 동의 실제 접수처·관공서 사진이 없었다.
 * 역 페이지는 동 페이지와 겹치지 않도록 넣지 않는다.
 */
const NEIGHBORHOOD_OFFICE_SECTION: Record<string, { regionKey: string; label: string }> = {
  광안동법무사: { regionKey: "suyeong", label: "광안동" },
  민락동법무사: { regionKey: "suyeong", label: "민락동" },
  온천동법무사: { regionKey: "dongnae", label: "온천동" },
  부전동법무사: { regionKey: "busanjin", label: "부전동" },
  양정동법무사: { regionKey: "busanjin", label: "양정동" },
  중동법무사: { regionKey: "haeundae", label: "해운대 중동" },
  송정동법무사: { regionKey: "haeundae", label: "송정동" },
  명지동법무사: { regionKey: "gangseo", label: "명지동" },
  장전동법무사: { regionKey: "geumjeong", label: "장전동" },
  기장법무사: { regionKey: "gijang", label: "기장읍" },
};

export function buildPageDataFromSeoLanding(spec: SeoLandingSpec): PageData {
  const content = buildSeoLandingContent(spec);
  const siteSlug = resolveServiceSiteSlug(spec.serviceId ?? "");
  const overlay = getLocalChampionOverlay(spec.regionId, spec.slug);
  const overlayMeta =
    overlay && overlay.slug === spec.slug ? overlay : undefined;
  const stationSections = buildStationSectionsForHost(spec.path);
  const regionJurisdiction = buildRegionJurisdictionSection(spec);
  const officeTarget = NEIGHBORHOOD_OFFICE_SECTION[spec.slug];
  const officeSection = officeTarget
    ? buildRegionOfficeSection(officeTarget.regionKey, officeTarget.label, false)
    : null;
  // 업무×의도 자동 생성 문구가 모든 페이지에서 같아 구체적 서류·기한·조문이 없던 페이지에 사실 정리 블록을 앞쪽에 더한다
  const districtSheet = getDistrictInheritanceSheet(spec.slug);
  const factSheet = getSeoLandingFactSheet(spec.slug) ?? districtSheet;
  const sections = [
    ...(factSheet ? [factSheet.section] : []),
    ...stationSections.map((s) => ({
      title: s.title,
      body: s.body,
      items: s.items,
      links: s.links,
    })),
    // 구별 '가는 곳' 표가 접수처를 이미 답하므로 같은 내용을 되풀이하는 관할 단락은 뺀다
    ...(regionJurisdiction && !districtSheet ? [regionJurisdiction] : []),
    ...(officeSection ? [{ id: "region-office", ...officeSection, body: officeSection.body }] : []),
    ...content.sections,
  ];

  const internalLinks = relatedLinksFor(spec);
  if (overlay?.serviceLinks) {
    for (const link of overlay.serviceLinks) {
      if (!internalLinks.some((l) => l.href === link.href)) {
        internalLinks.unshift(link);
      }
    }
  }

  if (spec.slug === "등기소근처법무사") {
    if (!internalLinks.some((l) => l.href === "/부산등기법무사")) {
      internalLinks.unshift({
        href: "/부산등기법무사",
        label: "부산 등기 법무사 안내",
      });
    }
  }

  // exact 「부산 법무사」는 HOME(`/`)만 — thin SEO 랜딩 meta keywords에 도배하지 않음
  const primaryKeywords = [
    ...new Set(
      [...(factSheet?.keywords ?? []), ...spec.keywords, "다옴법무사사무소"].filter(
        (k) => k !== "부산 법무사" && k !== "부산법무사",
      ),
    ),
  ].slice(0, 8);

  const page = createPageData({
    slug: spec.slug,
    path: spec.path,
    category: spec.category,
    title:
      spec.slug === "기장법무사"
        ? "기장읍 생활권 법무사"
        : spec.title,
    metaTitle: factSheet?.metaTitle ?? metaTitleForSeoLanding(spec, overlayMeta),
    metaDescription: factSheet?.metaDescription ?? metaDescriptionFor(spec, overlayMeta),
    h1:
      factSheet?.h1 ??
      getSeoLandingSlugOverlay(spec.slug)?.h1 ??
      BUSAN_GU_INHERIT_SEO_HEADINGS[spec.slug]?.h1 ??
      overlayMeta?.h1 ??
      (spec.slug === "등기소근처법무사"
        ? "등기소 근처 법무사를 찾을 때 먼저 확인할 것"
        : spec.slug === "기장법무사"
          ? "기장읍·기장 해안에서 법무사 상담이 필요할 때"
          : spec.slug === "부산가정법원상속포기"
            ? "부산가정법원 상속포기, 관할과 접수 창구부터 확인"
            : spec.h1),
    // 결론 우선 페이지는 결론 → 요점 → 자동 생성 도입 문장 순서로 둔다(앞의 세 문단만 화면에 나온다)
    intro: factSheet?.leadFirst ? factSheet.lead : content.intro,
    breadcrumbs: [
      { label: "홈", href: "/" },
      { label: spec.title },
    ],
    introParagraphs: factSheet
      ? [...(factSheet.leadFirst ? [factSheet.leadFirst.summary, content.intro] : [factSheet.lead]), ...content.introParagraphs]
      : content.introParagraphs,
    procedures: factSheet?.procedures ?? content.procedures,
    documents: factSheet?.documents ?? content.documents,
    ...(!factSheet?.documents && "documentsTitle" in content && content.documentsTitle
      ? { documentsTitle: content.documentsTitle }
      : {}),
    consultationPoints: content.consultationPoints,
    faqs: factSheet?.faqs
      ? [...factSheet.faqs, ...content.faqs.filter((faq) => !factSheet.faqs?.some((f) => f.question === faq.question))]
      : content.faqs,
    consultationExample: content.consultationExample,
    internalLinks,
    sections,
    primaryKeywords,
    ogImage: getServiceImage(siteSlug ?? "inheritance-registration").src,
    serviceSlug: siteSlug ?? spec.serviceId,
    landingPageType: mapLandingPageType(spec),
    regionKey: spec.regionKey,
    seoLandingType: spec.type,
    intentSuffix: spec.intentSuffix,
    includeFaqSchema: true,
  });

  // 상속포기·한정승인·회생·파산: 등기용 공통 문장이 섞인 업무·관할 오류만 같은 자리에서 바꾼다.
  return applyServiceIntentFixes(ensureMinContent(page, content.minContentLength), spec.serviceId, spec.type);
}
