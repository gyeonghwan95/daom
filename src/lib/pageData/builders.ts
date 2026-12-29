import { classifyArticleTopic } from "@/lib/article-visuals/topics";
import { getTopicChecklist, serviceSlugForTopic } from "./topic-checklists";
import { getServiceBySlug } from "@/lib/services-data";
import type { LocalLandingPageType } from "@/types/local-landing";
import type { LocalLandingPage } from "@/types/local-landing";
import type { ServiceDetail } from "@/types/service";
import type { ContentMeta } from "@/types/content-mdx";
import type { PressArticle } from "@/lib/press-articles";
import { getPressOriginalLinkLabel } from "@/lib/press-articles";
import type { TopicHubPage } from "@/lib/topic-hubs/types";
import type { NaverBlogPost } from "@/lib/naver-blog/types";
import { getServiceLabel } from "@/lib/content/loader";
import {
  getBlogLandingLinks,
  getCaseLandingLinks,
  getFaqLandingLinks,
} from "@/lib/internal-links/content-landings";
import { faqs as faqEntries } from "@/lib/faq-data";
import {
  HOME_H1,
  HOME_METADATA_DESCRIPTION,
  HOME_METADATA_TITLE,
  buildSeoTitle,
} from "@/lib/seo/metadata";
import { staticPageSeo } from "@/lib/seo/page-seo";
import { getNaverBlogExternalPath } from "@/lib/naver-blog/urls";
import {
  getBlogPostImage,
  getCaseImage,
  getServiceImage,
  siteImages,
} from "@/lib/site-images";
import { getFinanceSectionsForSlug } from "@/data/seo/finance-intent-modules";
import {
  getCostFaqsForSlug,
  getCostSectionsForSlug,
} from "@/data/seo/cost-intent-modules";
import {
  PERSONAL_BANKRUPTCY_SUPPORT_MODULES,
  PERSONAL_REHAB_CHAMPION_MODULES,
} from "@/data/seo/high-intent-rehab-modules";
import { resolveSearchIntentParent } from "./search-intent-parent";
import { buildMetaDescription, buildMetaTitle } from "./seo";
import { createPageData } from "./template-helpers";
import type { PageCategory, PageData, PageSection } from "./types";
import { formatPlaceList } from "@/lib/local-landing/region-label";
import { serviceLinkPath } from "@/lib/seo/service-path";

export function mapLandingPageTypeToCategory(
  pageType: LocalLandingPageType,
): PageCategory {
  switch (pageType) {
    case "conversion":
      return "cost";
    case "court-registry":
      return "court";
    case "business-zone":
      return "businessDistrict";
    case "real-estate-dev":
      return "realEstate";
    case "region-hub":
    case "keyword-hub":
    case "neighborhood-hub":
    case "preservation-registration":
    case "public-agency-registration":
    case "selection-hub":
    case "search-intent":
    case "lecture":
    case "b2b-collaboration":
    case "business":
    case "counsel-intent":
    case "corporate-intent":
    case "special-entity-intent":
    case "service-region":
    default:
      return "local";
  }
}

function sectionsFromLocalLanding(page: LocalLandingPage): PageSection[] {
  if (
    page.pageType === "preservation-registration" ||
    page.pageType === "public-agency-registration" ||
    page.pageType === "selection-hub" ||
    page.pageType === "search-intent" ||
    page.pageType === "lecture" ||
    page.pageType === "business" ||
    page.pageType === "counsel-intent" ||
    page.pageType === "corporate-intent" ||
    page.pageType === "special-entity-intent" ||
    page.pageType === "b2b-collaboration"
  ) {
    return [];
  }

  if (page.pageType === "keyword-hub") {
    const sections: PageSection[] = [];
    if (page.slug === "부산등기법무사") {
      sections.push({
        title: "신축건물 보존등기",
        body: "신축 건물·집합건물·상가·오피스텔은 사용승인 후 보존등기로 등기부를 처음 만드는 경우가 많습니다. 건축주·건축사사무소·시행사가 고객에게 안내하기 좋은 전용 페이지로 연결됩니다.",
        links: [
          {
            href: "/부산신축건물보존등기",
            label: "부산 신축건물 보존등기 절차·서류 안내",
          },
        ],
      });
      sections.push({
        title: "공공기관 등기업무",
        body: "공기업·지방공기업·출자·출연기관·공사·공단 담당자를 위한 법인등기·부동산등기·촉탁등기 안내입니다. 내부 결재와 등기 실무를 함께 검토할 때 참고할 수 있습니다.",
        links: [
          {
            href: "/공공기관등기업무",
            label: "공공기관 등기업무 종합 안내",
          },
        ],
      });
    }
    const isRegistryHub = page.slug === "부산등기법무사";
    const isInheritanceHub = page.slug === "부산상속법무사";
    sections.push(
      ...(page.extraPageSections ?? []).map((s) => ({
        title: s.title,
        body: s.body,
        items: s.items,
        table: s.table,
        links: s.links,
        ...(s.images?.length ? { images: s.images } : {}),
        ...(s.lead ? { id: s.id, lead: true } : {}),
      })),
    );
    if (isInheritanceHub) {
      // 상속 허브: extraPageSections(상황·비교·전문 판단) 중심으로 TOC를 짧게 유지
      sections.push(
        {
          title: "비용이 달라지는 요소",
          body: page.costGuide,
          items: page.costFactors ?? page.precautions,
        },
        {
          title: "법무사 의견",
          body: page.lawyerOpinion,
        },
      );
      return sections;
    }
    sections.push(
      {
        title: isRegistryHub
          ? "상담이 필요한 등기 상황"
          : "이런 경우 필요한 절차입니다",
        body: `${page.regionLabel}에서 아래와 같은 상황이면 ${page.title} 절차를 검토해 보시면 좋습니다. 등기부·계약서를 함께 확인하면 필요 여부와 순서를 정하기 쉽습니다.`,
        items: page.whenNeeded,
      },
      {
        title: "비용이 달라지는 요소",
        body: page.costGuide,
        items: page.costFactors ?? page.precautions,
      },
      {
        title: "법무사 상담이 필요한 경우",
        body: `다음과 같은 상황에서는 혼자 진행하기보다 ${page.regionLabel} 등기 법무사와 상담하시는 것이 안전합니다. 기한·순서·서류 오류를 줄이는 데 도움이 됩니다.`,
        items: page.legalIssues,
      },
      {
        title: "관할·접근 안내",
        body: page.jurisdictionGuide.jurisdictionNote,
        items: page.jurisdictionGuide.practicalNotes,
      },
      {
        title: "법무사 의견",
        body: page.lawyerOpinion,
      },
    );
    return sections;
  }

  if (page.pageType === "neighborhood-hub") {
    const sections: PageSection[] = [
      ...(page.extraPageSections ?? []),
      {
        title: "지역 생활권 안내",
        body: page.neighborhoodLivingArea ?? page.problemStatement,
      },
      {
        title: "이 생활권에서 상담하는 업무",
        body: `${page.regionLabel} 생활권에서는 아래 업무를 중심으로 안내합니다. 사건마다 필요 서류와 관할이 달라지므로 상담 시 확인합니다.`,
        items: page.whenNeeded,
      },
      {
        title: "관할·등기소 안내",
        body: page.jurisdictionGuide.jurisdictionNote,
        items: page.jurisdictionGuide.practicalNotes,
      },
      {
        title: "법무사 상담이 필요한 경우",
        body: `등기부 권리관계·가족 협의·채무·기한이 얽히면 ${page.regionLabel} 사건도 전문가 상담이 도움이 됩니다.`,
        items: page.legalIssues,
      },
      {
        title: "법무사 의견",
        body: page.lawyerOpinion,
      },
      ...(page.stationSections ?? []).map((s) => ({
        id: s.id,
        title: s.title,
        body: s.body,
        items: s.items,
        links: s.links,
      })),
    ];
    return sections;
  }

  const baseSections: PageSection[] = [
    ...(page.extraPageSections ?? []),
    {
      title: "비용 안내",
      body: page.costGuide,
      links:
        page.slug === "부산상속포기"
          ? [{ href: "/상속포기비용", label: "상속포기 법무사 비용 구성 확인" }]
          : undefined,
    },
    ...(page.slug === "부산법무사보수표" || page.slug === "부산법무사비용"
      ? []
      : [
          {
            title: "관할·접근 안내",
            body: page.jurisdictionGuide.jurisdictionNote,
            items: page.jurisdictionGuide.practicalNotes,
          },
        ]),
    {
      title: "법무사 의견",
      body: page.lawyerOpinion,
    },
    ...(page.stationSections ?? []).map((s) => ({
      id: s.id,
      title: s.title,
      body: s.body,
      items: s.items,
      links: s.links,
    })),
  ];
  return baseSections;
}

/**
 * 지역·기관 허브(금정구법무사, 동부지원등기과 등)는 대표 업무 하나(상속등기·법인등기 등)의 절차·서류가 그대로 붙어
 * '핵심 절차'가 글과 어긋났다. 서비스 목록을 그대로 가져온 페이지 중 주제가 그 서비스와 다르면 주제에 맞는 목록으로
 * 바꾼다(여러 업무를 다루는 허브는 상담 전에 알려 줄 내용과 상담 진행 순서). 직접 쓴 목록은 그대로 둔다(2026-12-01).
 */
function genericHubChecklist(page: LocalLandingPage) {
  const service = getServiceBySlug(page.serviceSlug);
  if (!service) return undefined;
  const stripped = page.procedures.map((step) => step.replace(/^\[[^\]]+\]\s*/, ""));
  const fromService =
    stripped.length === service.procedures.length &&
    stripped.every((step, i) => step === service.procedures[i]);
  if (!fromService) return undefined;
  const { topic } = classifyArticleTopic({ path: page.path, title: page.h1 });
  if (serviceSlugForTopic(topic.key) === page.serviceSlug) return undefined;
  return getTopicChecklist({ path: page.path, title: page.h1 });
}

export function buildPageDataFromLocalLanding(
  page: LocalLandingPage,
): PageData {
  const category = mapLandingPageTypeToCategory(page.pageType);

  const metaTitle =
    page.metaTitle ??
    (page.pageType === "court-registry" && page.slug.endsWith("법무사")
      ? buildMetaTitle(`${page.slug.replace(/법무사$/, "")} 법무사`)
      : buildMetaTitle(page.h1 || page.title));

  const introParagraphs =
    page.summaryParagraphs && page.summaryParagraphs.length > 0
      ? page.summaryParagraphs
      : page.serviceSlug === "personal-rehabilitation" ||
          page.serviceSlug === "bankruptcy"
        ? [
            page.description,
            `${page.regionLabel}에서 개인회생·파산은 부산회생법원 사건을 기준으로 상담합니다. 소득·채무·재산 현황만 알려 주셔도 대략적인 방향을 나눌 수 있습니다.`,
          ]
        : [
            page.description,
            `${formatPlaceList(page.regionLabel, page.neighborhoods.slice(0, 3)).replace(/, /g, "·")} 일대에서 해당 업무의 서류·기한·관할을 상담합니다.`,
          ];

  const hubChecklist = genericHubChecklist(page);

  const consultationPoints =
    page.pageType === "keyword-hub" ||
    page.pageType === "neighborhood-hub" ||
    page.pageType === "preservation-registration" ||
    page.pageType === "public-agency-registration" ||
    page.pageType === "selection-hub" ||
    page.pageType === "search-intent" ||
    page.pageType === "lecture"
      ? page.legalIssues.slice(0, 6)
      : [...page.legalIssues, ...page.precautions].slice(0, 6);

  const primaryKeywords =
    page.primaryKeywords && page.primaryKeywords.length > 0
      ? page.primaryKeywords
      : [
          page.regionLabel,
          page.title.replace(page.regionLabel, "").trim(),
          "다옴법무사사무소",
        ].filter(Boolean);

  const keepAllFaqs =
    page.pageType === "preservation-registration" ||
    page.pageType === "public-agency-registration" ||
    page.pageType === "selection-hub" ||
    page.pageType === "search-intent" ||
    page.pageType === "lecture" ||
    page.pageType === "region-hub" ||
    page.pageType === "neighborhood-hub" ||
    page.slug === "부산법인법무사" ||
    page.slug === "부산기업법무사" ||
    page.slug === "부산등기법무사" ||
    page.slug === "부산법무사" ||
    page.slug === "부산상속포기" ||
    page.pageType === "conversion" ||
    page.slug === "부산개인회생" ||
    page.slug === "부산한정승인" ||
    page.slug === "부산상속법무사" ||
    page.slug === "부산상속등기" ||
    page.slug === "부산부동산등기" ||
    page.slug === "부산법인등기" ||
    getCostFaqsForSlug(page.slug).length > 0;

  const baseFaqs = keepAllFaqs
    ? page.faqs.map((f) => ({ question: f.question, answer: f.answer }))
    : page.faqs.slice(0, 3).map((f) => ({
        question: f.question,
        answer: f.answer,
      }));
  const specialLandingFaqs = [...baseFaqs];
  for (const faq of getCostFaqsForSlug(page.slug)) {
    if (!specialLandingFaqs.some((row) => row.question === faq.question)) {
      specialLandingFaqs.push(faq);
    }
  }

  const extraSections = [...sectionsFromLocalLanding(page)];
  if (page.slug === "부산부동산등기") {
    extraSections.unshift({
      title: "공공기관 부동산등기·촉탁등기",
      body: "공유재산 취득·처분, 공공사업 보상, 기부채납, 도시개발·산업단지 관련 부동산 등기는 원인서류와 촉탁 가능 여부를 함께 검토합니다. 공공기관 담당자는 내부 결재·공문과 등기 실무를 맞춰 진행하는 것이 좋습니다.",
      links: [
        {
          href: "/공공기관등기업무",
          label: "공공기관 등기업무 안내",
        },
      ],
    });
    extraSections.unshift({
      title: "신축 소유권보존등기",
      body: "신축 건물·집합건물·상가·오피스텔은 사용승인 후 보존등기로 등기부를 처음 만드는 경우가 많습니다. 이후 매매·담보대출·분양·소유권이전의 기초가 되므로, 건축물대장과 소유권 서류를 사용승인 직후부터 정리하는 것이 좋습니다.",
      links: [
        {
          href: "/부산신축건물보존등기",
          label: "부산 신축건물 보존등기 안내",
        },
        {
          href: "/부산신축아파트소유권이전등기",
          label: "신축 아파트 소유권이전등기",
        },
      ],
    });
    extraSections.unshift({
      title: "지금 필요한 등기가 어떤 건가요?",
      body: "매매·증여·상속·근저당·전세권·보존등기는 서류와 접수 순서가 다릅니다. 정확한 등기명을 몰라도 지금 상황에 가까운 안내를 고르시면 됩니다.",
      links: [
        { href: "/부산소유권이전등기", label: "매매·소유권이전" },
        { href: "/부산증여등기", label: "증여등기" },
        { href: "/부산상속등기", label: "상속으로 인한 이전" },
        { href: "/부산근저당설정등기", label: "근저당설정" },
        { href: "/부산전세권설정등기", label: "전세권설정" },
        { href: "/부산신축건물보존등기", label: "보존등기" },
      ],
    });
  }
  if (page.slug === "부산법인등기") {
    // 변경 유형별 기한 표를 맨 앞에 — 법령 원문 확인 2026-10-28(상법 시행 2026-09-10 기준)
    extraSections.unshift(
      {
        title: "변경 유형별 등기 기한과 근거",
        body: "회사의 등기사항이 바뀌면 본점 소재지에서 2주 안에 변경등기를 해야 하고(상법 제183조), 기한을 넘기면 500만 원 이하 과태료 대상이 됩니다(상법 제635조 제1항 제1호). 부산광역시 안의 법인등기(상업등기)는 본점이 어느 구에 있든 부산지방법원 등기국이 처리합니다(등기소의 설치와 관할구역에 관한 규칙 제4조 제1항).",
        table: {
          caption: "법인 변경 유형별 등기 기한",
          columns: [
            { key: "change", header: "바뀐 사항" },
            { key: "from", header: "기한을 세는 날" },
            { key: "deadline", header: "기한·장소" },
            { key: "law", header: "근거" },
          ],
          rows: [
            {
              change: "대표이사·이사·감사 취임·퇴임, 대표이사 주소",
              from: "변경이 생긴 날",
              deadline: "2주 안, 본점 소재지",
              law: "상법 제317조 제2항·제4항, 제183조",
            },
            {
              change: "상호·목적·자본금 등 등기사항",
              from: "변경이 생긴 날",
              deadline: "2주 안, 본점 소재지",
              law: "상법 제183조",
            },
            {
              change: "본점 이전",
              from: "이전한 날",
              deadline: "2주 안. 다른 관할로 옮겨도 한 등기소에 동시 신청",
              law: "상법 제182조 제1항, 상업등기법 제31조 제2항",
            },
            { change: "해산", from: "해산사유가 생긴 날", deadline: "2주 안", law: "상법 제228조·제521조의2" },
            { change: "청산인 선임", from: "선임된 날 등", deadline: "2주 안", law: "상법 제253조·제542조" },
            {
              change: "청산 종결",
              from: "결산보고서 주주총회 승인일",
              deadline: "2주 안",
              law: "상법 제540조·제264조·제542조",
            },
            { change: "기한을 넘긴 경우", from: "—", deadline: "500만 원 이하 과태료 대상", law: "상법 제635조 제1항 제1호" },
          ],
          note: "법령 확인 2026-10-28(상법 시행 2026-09-10 기준). 실제 과태료 금액은 법원이 정합니다.",
        },
        links: [
          { href: "/부산임원변경등기", label: "임원변경 기한·과태료" },
          { href: "/부산본점이전등기", label: "본점이전 관할" },
          { href: "/부산법인해산청산등기", label: "해산·청산 순서" },
        ],
      },
      {
        title: "대표자가 먼저 확인할 변경 등기사항",
        body: "최신 등기사항전부증명서와 정관을 대조해 설립·임원변경·본점이전·목적·상호·유상증자·감자·지점·해산·청산·외국인 주주·임원 중 무엇이 필요한지부터 가릅니다.",
        links: [
          { href: "/부산법인설립등기", label: "법인설립" },
          { href: "/부산임원변경등기", label: "임원변경" },
          { href: "/부산본점이전등기", label: "본점이전" },
          { href: "/부산유상증자등기", label: "유상증자" },
          { href: "/부산감자등기", label: "감자" },
        ],
      },
    );
    extraSections.push({
      title: "공공기관 법인등기",
      body: "공기업·지방공기업·출자·출연기관의 임원변경, 본점이전, 명칭·목적 변경, 해산·청산 등 법인등기는 내부 의결서와 정관을 함께 확인합니다. 등기기한과 과태료도 사전에 검토하는 것이 좋습니다.",
      links: [
        {
          href: "/공공기관등기업무",
          label: "공공기관 법인등기·등기업무 안내",
        },
        { href: "/부산임원변경등기", label: "부산 임원변경등기" },
      ],
    });
  }
  if (page.slug === "부산법무사") {
    extraSections.unshift({
      title: "법무사를 고르기 전에 먼저 확인할 기준",
      body: "업무 범위·서류 안내·기한 설명·비용 구분을 확인하는 기준을 정리해 두었습니다. 특정 사무소를 대신 골라 주는 페이지가 아니라, 상담 전 스스로 비교할 체크리스트입니다.",
      links: [
        { href: "/", label: "부산 법무사" },
        { href: "/부산법무사추천", label: "부산 법무사 추천" },
        { href: "/부산법무사비교", label: "부산 법무사 비교 기준" },
        { href: "/부산법무사상담", label: "부산 법무사 상담" },
        { href: "/부산법무사후기", label: "후기를 볼 때 확인할 기준" },
      ],
    });
  }
  if (page.slug === "부산등기법무사") {
    extraSections.unshift({
      title: "부산에서 등기 법무사를 찾을 때 업무부터 구분해야 하는 이유",
      body: "부동산·상속·법인·보상 등기는 등기부와 원인 서류가 다릅니다. 지금 바꾸려는 등기부부터 고른 뒤 해당 안내로 이어가면 됩니다. 원인별 부동산등기는 부동산등기전문 담당 안내, 이미 있는 회사의 임원·본점 변경은 법인등기 안내에서 이어집니다.",
      links: [
        { href: "/부산부동산등기", label: "부동산등기" },
        { href: "/부산부동산등기전문법무사", label: "부동산등기 원인별 선택" },
        { href: "/부산상속등기", label: "상속등기" },
        { href: "/부산법인등기", label: "법인등기" },
        { href: "/부산보상등기", label: "공익사업·협의취득 과정의 보상등기" },
      ],
    });
    extraSections.unshift({
      title: "법무사 선택 기준이 궁금하다면",
      body: "부산 등기업무의 종류·절차·준비자료를 안내합니다. 사무소를 고르는 비교 기준은 선택 기준 안내에서 따로 정리했습니다.",
      links: [
        { href: "/부산등기법무사추천", label: "등기 법무사 선택 기준" },
      ],
    });
  }
  const REGISTRY_COURT_SLUGS = [
    "부산지방법원등기국",
    "남부산등기소법무사",
    "북부산등기소법무사",
    "중부산등기소법무사",
    "부산진등기소법무사",
    "부산지방법원동부지원등기과",
  ];
  if (REGISTRY_COURT_SLUGS.includes(page.slug)) {
    extraSections.unshift({
      title: "등기업무 자체를 맡길 법무사를 찾는다면",
      body: "관할 등기소·접수 위치·오시는 길을 안내합니다. 부동산·상속·법인 등기업무를 맡기실 때는 부산 등기 법무사 안내에서 업무별 절차를 확인하실 수 있습니다.",
      links: [
        { href: "/부산등기법무사", label: "부산 등기업무 전체 안내" },
      ],
    });
  }
  if (page.slug === "부산개인회생") {
    extraSections.unshift(...PERSONAL_REHAB_CHAMPION_MODULES);
    extraSections.unshift({
      title: "회생·파산 중 어디부터 볼지",
      body: "개인회생과 개인파산을 아직 나누지 못했다면 비교 안내를 먼저 보세요. 여기서는 개인회생 신청·서류·상황별 확인을 안내합니다.",
      links: [
        { href: "/개인회생파산", label: "회생·파산 비교 안내" },
        { href: "/부산개인회생법무사", label: "소득·채무·재산으로 가능성 보기" },
      ],
    });
  }
  if (page.slug === "부산개인파산" || page.slug === "부산파산") {
    extraSections.unshift(...PERSONAL_BANKRUPTCY_SUPPORT_MODULES);
  }
  if (page.slug === "부산개인회생" || page.slug === "부산개인파산") {
    extraSections.push({
      title: "회생·파산 관련 안내",
      body: "개인회생·파산 법무사 상담, 신청 준비, 면책·비용처럼 조금 더 구체적인 안내는 아래 페이지에서 이어서 확인하실 수 있습니다.",
      links: [
        { href: "/search-guides#guide-rehab", label: "개인회생·파산 안내 더 보기" },
        { href: "/부산개인회생법무사", label: "부산 개인회생 법무사" },
        { href: "/부산개인파산법무사", label: "부산 개인파산 법무사" },
        { href: "/개인회생필요서류", label: "개인회생 필요서류" },
        { href: "/왜개인회생비용이다를까", label: "왜 개인회생 비용이 다를까" },
      ],
    });
  }
  if (page.slug === "공공기관등기업무") {
    extraSections.unshift({
      title: "공공기관·촉탁등기 세부 키워드",
      body: "공공기관 법인등기·부동산등기·촉탁등기·지방공기업 등기는 업무별 안내에서 더 자세히 보실 수 있습니다.",
      links: [
        { href: "/search-guides#guide-public", label: "공공기관 검색의도" },
        { href: "/촉탁등기", label: "촉탁등기" },
        { href: "/공공기관법인등기", label: "공공기관 법인등기" },
        { href: "/공공기관부동산등기", label: "공공기관 부동산등기" },
      ],
    });
  }
  if (page.slug === "부산신축건물보존등기") {
    extraSections.unshift({
      title: "건축주·보존등기 검색의도",
      body: "신축·건물·집합건물·오피스텔·상가 보존등기, 건축주 준비서류, 사용승인 후 등기 등 세부 키워드는 아래 검색의도 페이지에서 이어서 확인하세요.",
      links: [
        { href: "/search-guides#guide-builder", label: "건축주 검색의도" },
        { href: "/신축보존등기", label: "신축 보존등기" },
        { href: "/건축주준비서류", label: "건축주 준비서류" },
        { href: "/신축보존등기체크리스트", label: "신축 보존등기 체크리스트" },
      ],
    });
  }
  if (page.slug === "부산법무사비용" || page.slug === "부산법무사보수표") {
    extraSections.unshift({
      title: "수임료·보수·세금·공과금의 차이",
      body: "법무사 수임료(보수)와 취득세·등록면허세·국민주택채권·인지·등기신청수수료는 성격이 다릅니다. 견적을 받을 때는 무엇이 포함되고 무엇이 별도인지 항목별로 확인하세요. 보정·출장·복대리가 있으면 추가될 수 있습니다. 업무명과 핵심 정보만 남겨 주셔도 평일 2시간 안에 항목별 예상 금액을 나눠 회신합니다.",
      items: [
        "수임료·착수금·잔금(사건별 약정)",
        "등록면허세·취득세 등 세금",
        "국민주택채권·인지·증지",
        "등기신청수수료·송달료",
        "보정·출장·복대리 등 실비성 비용",
      ],
      links: [
        { href: "/부산법무사보수표", label: "부산 법무사 보수표 안내" },
        { href: "/부산법무사수임료", label: "수임료 뜻과 비용 구성" },
        { href: "/등기비용", label: "등기 비용 항목" },
        { href: "/왜상속등기비용이다를까", label: "왜 상속등기 비용이 다를까" },
        { href: "/부산법무사상담", label: "상담 전 비용·준비서류" },
        { href: "/contact/inquiry?from=부산법무사비용&intent=비용 구성 확인", label: "준비서류와 비용 문의하기" },
      ],
    });
    extraSections.unshift({
      title: "먼저 알려 드리는 비용 구성",
      body: "업무명과 핵심 정보만 남겨 주셔도 평일 2시간 안에 보수와 공과금을 나눠 회신합니다. 지나치게 낮은 금액만으로 사무소를 고를 때는 포함 범위(말소·보정·출장·복대리)를 확인하세요.",
      items: [
        "바로 안내 가능: 보수와 공과금의 구성",
        "서류 사진을 보내 주시면: 항목별 예상 금액",
        "사건별로 달라지는 항목: 말소·보정·출장 여부",
      ],
      links: [
        { href: "/법무사상담전준비", label: "상담 전 준비" },
        { href: "/자가진단", label: "업무별 자가진단" },
      ],
    });
    extraSections.unshift({
      title: "견적을 받을 때 알려 주시면 좋은 정보",
      body: "사건 유형, 부동산·법인 정보, 명의·대출·말소 여부, 기한, 보유 서류를 알려 주시면 항목별 안내가 수월합니다. 금액은 실제 상황을 확인한 뒤 항목별로 설명해 드립니다.",
      links: [
        { href: "/법무사상담전준비", label: "상담 전 준비" },
        { href: "/자가진단", label: "업무별 자가진단" },
      ],
    });
  }
  if (page.slug === "부산개인회생" || page.slug === "개인회생파산") {
    extraSections.push({
      title: "함께 확인하면 좋은 절차",
      body: "법무사 상담, 신청 자격, 보정, 면책 등 세부 안내는 관련 페이지와 자가진단에서 이어서 확인하세요. 인가·면책 여부는 법원이 판단합니다.",
      links: [
        { href: "/부산개인회생법무사", label: "소득·채무·재산으로 가능성 보기" },
        { href: "/부산개인파산법무사", label: "개인파산 법무사 상담 안내" },
        { href: "/개인회생필요서류", label: "개인회생 필요서류" },
        { href: "/개인회생자가진단", label: "개인회생 자가진단" },
        { href: "/개인파산자가진단", label: "개인파산 자가진단" },
      ],
    });
  }

  for (const section of getFinanceSectionsForSlug(page.slug)) {
    extraSections.unshift(section);
  }
  extraSections.unshift(...getCostSectionsForSlug(page.slug));

  return createPageData({
    slug: page.slug,
    path: page.path,
    category,
    title: page.title,
    metaTitle,
    metaDescription: buildMetaDescription(page.description),
    h1: page.h1,
    intro: page.problemStatement,
    breadcrumbs:
      page.pageType === "region-hub" || page.pageType === "neighborhood-hub"
        ? [
            { label: "홈", href: "/" },
            { label: "부산 법률지도", href: "/busan-legal-map" },
            ...(page.breadcrumbParent && page.breadcrumbParent.href !== "/busan-legal-map"
              ? [
                  {
                    label: page.breadcrumbParent.label,
                    href: page.breadcrumbParent.href,
                  },
                ]
              : []),
            { label: page.title },
          ]
      : page.pageType === "lecture"
        ? page.slug === "법률강의" || page.slug === "부산법률전문가"
          ? [{ label: "홈", href: "/" }, { label: page.title }]
          : [
              { label: "홈", href: "/" },
              { label: "법률 강의", href: "/법률강의" },
              { label: page.title },
            ]
        : page.pageType === "search-intent"
          ? [
              { label: "홈", href: "/" },
              page.breadcrumbParent
                ? {
                    label: page.breadcrumbParent.label,
                    href: page.breadcrumbParent.href,
                  }
                : resolveSearchIntentParent(page.slug, page.serviceSlug),
              { label: page.title },
            ]
          : page.pageType === "b2b-collaboration"
            ? page.slug === "partners"
              ? [
                  { label: "홈", href: "/" },
                  { label: "협업문의" },
                ]
              : page.slug === "협업문의"
                ? [
                    { label: "홈", href: "/" },
                    { label: "협업문의", href: "/partners" },
                    { label: "협업 문의서" },
                  ]
                : [
                    { label: "홈", href: "/" },
                    { label: "협업문의", href: "/partners" },
                    { label: page.title },
                  ]
            : page.slug === "부산개인회생"
              ? [
                  { label: "홈", href: "/" },
                  { label: "회생·파산", href: "/개인회생파산" },
                  { label: "개인회생" },
                ]
              : page.slug === "부산상속법무사"
                ? [
                    { label: "홈", href: "/" },
                    { label: "상속", href: "/상속" },
                    { label: "부산 상속" },
                  ]
                : page.slug === "부산상속포기"
                  ? [
                      { label: "홈", href: "/" },
                      { label: "상속", href: "/상속" },
                      { label: "상속 절차 선택", href: "/부산상속법무사" },
                      { label: "부산 상속포기" },
                    ]
                : page.slug === "부산등기법무사"
                  ? [
                      { label: "홈", href: "/" },
                      { label: "등기업무", href: "/등기실무" },
                      { label: "부산 등기" },
                    ]
            : [{ label: "홈", href: "/" }, { label: page.title }],
    introParagraphs,
    ...(hubChecklist
      ? {
          procedures: hubChecklist.procedures,
          documents: hubChecklist.documents,
          ...(hubChecklist.documentsTitle ? { documentsTitle: hubChecklist.documentsTitle } : {}),
          ...(hubChecklist.proceduresTitle ? { proceduresTitle: hubChecklist.proceduresTitle } : {}),
        }
      : {
          procedures: page.procedures,
          ...(page.proceduresTitle ? { proceduresTitle: page.proceduresTitle } : {}),
          documents: page.documents,
          ...(page.documentsTitle ? { documentsTitle: page.documentsTitle } : {}),
        }),
    consultationPoints,
    faqs: specialLandingFaqs,
    includeFaqSchema:
      page.pageType === "preservation-registration" ||
      page.pageType === "public-agency-registration" ||
      page.pageType === "selection-hub" ||
      page.pageType === "search-intent" ||
      page.pageType === "lecture" ||
      page.pageType === "region-hub" ||
      page.pageType === "neighborhood-hub" ||
      page.slug === "부산법인법무사" ||
      page.slug === "부산등기법무사" ||
      page.slug === "부산법무사" ||
      page.slug === "부산상속포기" ||
      page.slug === "부산개인회생" ||
      page.slug === "부산상속법무사" ||
      page.slug === "부산상속등기" ||
      page.slug === "부산한정승인" ||
      page.slug === "부산부동산등기" ||
      page.slug === "부산법인등기",
    consultationExample: {
      title: page.consultationCase.title,
      body: page.consultationCase.summary,
      href: page.consultationCase.href,
    },
    consultationExamples:
      page.slug === "부산상속법무사" || page.slug === "부산상속포기"
        ? page.consultationCases.map((caseItem) => ({
            title: caseItem.title,
            body: caseItem.summary,
            href: caseItem.href,
          }))
        : undefined,
    internalLinks: [
      ...page.relatedServiceLinks,
      ...page.relatedRegionLinks,
      ...page.relatedBlogHrefs,
      ...page.consultationCases.flatMap((caseItem) =>
        caseItem.href
          ? [{ href: caseItem.href, label: `${caseItem.title} 자세히 보기` }]
          : [],
      ),
    ],
    sections: extraSections,
    primaryKeywords,
    serviceSlug: page.serviceSlug,
    landingPageType: page.pageType,
    regionKey: page.regionKey,
    // 상담 의도 페이지(/부산법률상담)는 serviceSlug가 상속으로 고정돼 상속 사진이 대표로 쓰이던 것을 상담 사진으로(2026-10-14)
    ogImage:
      page.pageType === "counsel-intent"
        ? "/image/상담-메인.jpg"
        : getServiceImage(page.serviceSlug).src,
    ctaTitle:
      page.slug === "부산상속법무사"
        ? "등기·포기·한정승인 중 무엇이 필요한지 확인"
        : page.slug === "부산상속포기"
          ? "3개월 기한·가족관계 확인"
          : undefined,
    ctaText:
      page.slug === "부산상속법무사" || page.slug === "부산상속포기"
        ? page.ctaDescription
        : undefined,
  });
}

/** 허브 title('법인설립·임원변경·본점이전｜부산 법인등기')에서 본문용 짧은 이름만 쓴다 */
function hubShortName(title: string): string {
  return title.split("｜")[0].replace(" 종합 안내", "").trim();
}

/** 토픽 허브 '상담 예시'의 상황 문장 — 허브 업무에 맞춘다(상속 문장이 법인·회생 허브에 섞이던 문제, 2026-10-13). */
const TOPIC_HUB_SITUATION: Record<string, string> = {
  상속: "상속인 구성·채무·부동산 유무에 따라 필요한 절차가 달라지므로",
  법인등기: "법인의 현재 등기 내용과 바꿀 사항(임원·본점·목적·자본)에 따라 필요한 결의와 서류가 달라지므로",
  부동산등기: "등기 원인(매매·증여·상속 등)과 부동산 권리관계에 따라 필요한 서류가 달라지므로",
  개인회생파산: "소득·채무·재산 상황에 따라 개인회생과 파산 중 맞는 절차가 달라지므로",
  민사소송: "채권 증빙과 상대방 상황에 따라 지급명령·소송 등 맞는 절차가 달라지므로",
  임대차전세: "계약 내용·보증금·등기 상황에 따라 필요한 절차가 달라지므로",
  공탁채권회수: "공탁 원인과 채권 증빙에 따라 필요한 절차가 달라지므로",
  가족후견: "가족 관계와 가정법원 신청 요건에 따라 필요한 서류가 달라지므로",
  특수등기: "등기 대상과 원인에 따라 필요한 서류와 관할이 달라지므로",
  창업법무: "회사 형태·자본·임원 구성에 따라 필요한 서류와 순서가 달라지므로",
};

export function buildPageDataFromTopicHub(page: TopicHubPage): PageData {
  const isInheritanceHub = page.slug === "상속";
  const sections: PageSection[] = page.sections.map((section) => ({
    title: section.title,
    body: section.intro,
    links: section.links,
  }));

  return createPageData({
    slug: page.slug,
    path: page.path,
    category: "pillar",
    // 본문·breadcrumb·Service 이름에는 '｜' 앞 업무명만(검색 title은 그대로)
    title: hubShortName(page.title),
    metaTitle: isInheritanceHub
      ? buildSeoTitle(page.title)
      : buildMetaTitle(page.title),
    metaDescription: buildMetaDescription(page.description),
    h1: page.h1,
    intro: page.intro,
    breadcrumbs: [
      { label: "홈", href: "/" },
      { label: "업무안내", href: "/services" },
      { label: hubShortName(page.title) },
    ],
    introParagraphs: isInheritanceHub
      ? [
          "상속은 부동산 명의를 옮기는 상속등기, 빚까지 물려받을지 정하는 상속포기·한정승인(안 날부터 3개월), 상속 취득세 신고(상속개시일이 속한 달의 말일부터 6개월)로 나뉩니다. 상속 법무사를 찾는 이유는 대개 이 중 무엇을 먼저 할지 모르기 때문입니다. 부산에서 상담하시려면 부산 상속 법무사 안내를, 부동산이 다른 시·도에 있으면 전국 상속등기 안내를 보시면 됩니다.",
          "법무사는 등기·신청 서류 작성과 접수 대리를 합니다. 소송으로 분할·유류분을 다툴 일은 변호사 소송대리 범위입니다. 법원·지자체 무료 법률상담은 짧은 절차 안내에 가깝고, 이 사무소 상담은 수임 전 사건 확인입니다. 무료라고 볼 수는 없습니다.",
          "상속 법무사 추천을 비교할 때는 자격·담당자·업무 범위·보수 설명 방식·연락 수단을 확인하면 됩니다. 익명 후기나 ‘최고·전문’ 순위를 만들지 않습니다.",
        ]
      : [page.ctaDescription],
    ...(page.documents ? { documents: page.documents } : {}),
    consultationPoints: page.sections.flatMap((s) => s.links.map((l) => l.label)).slice(0, 5),
    faqs: page.faqs.map((f) => ({
      question: f.question,
      answer: f.answer,
    })),
    consultationExample: {
      title: isInheritanceHub
        ? "상속 법무사 상담에서 먼저 나누는 질문"
        : `${hubShortName(page.title)} 상담 예시`,
      body: isInheritanceHub
        ? "사망일, 배우자·자녀 구성, 알고 있는 부동산 주소, 대출·보증 통지 여부만 있으면 등기·포기·한정승인 중 어디를 볼지 먼저 나눕니다. 확정 보수나 세금 액수는 등기부·가족관계 확인 전 단정하지 않습니다."
        : `부산 전역에서 ${hubShortName(page.title)} 관련 문의가 이어지고 있습니다. ${TOPIC_HUB_SITUATION[page.slug] ?? "사건 내용과 준비된 서류에 따라 필요한 절차가 달라지므로"}, 먼저 상황을 정리한 뒤 서류·비용·기한을 단계별로 안내드립니다.`,
    },
    internalLinks: [
      ...(page.jurisdictionHref
        ? [{ href: page.jurisdictionHref, label: "관할·법원 안내" }]
        : []),
      ...(page.costHref
        ? [{ href: page.costHref, label: "비용 안내" }]
        : []),
      ...(page.documentsHref
        ? [{ href: page.documentsHref, label: "필요 서류" }]
        : []),
      ...page.relatedHubLinks,
      ...page.sections.flatMap((s) => s.links).slice(0, 4),
    ],
    sections,
    primaryKeywords: isInheritanceHub
      ? [
          "상속 법무사",
          "법무사 상속",
          "상속 법무사 추천",
          "상속등기",
          "상속포기",
        ]
      : [
          page.title.replace(" 종합 안내", ""),
          "부산 법무사",
          "해운대 법무사",
          "센텀 법무사",
        ],
    ogImage: getServiceImage(page.primaryServiceSlug).src,
    serviceSlug: page.primaryServiceSlug,
  });
}

const SERVICE_PAGE_SEO: Record<
  string,
  { metaTitle: string; h1: string }
> = {
  "inheritance-registration": {
    metaTitle: "전국 상속등기 법무사｜부산 방문 없이 타지역 부동산도 진행",
    h1: "전국 상속등기 상담",
  },
  "inheritance-renunciation": {
    metaTitle: "상속포기 업무 범위｜신고 대행과 준비 안내",
    h1: "상속포기 업무 안내 — 신고 대행 범위",
  },
  "qualified-acceptance": {
    metaTitle: "한정승인 절차｜재산 범위 내 채무·재산목록",
    h1: "한정승인 — 재산 범위 내 채무만 책임질 때",
  },
  "real-estate-registration": {
    metaTitle: "부동산등기 절차·서류｜소유권·담보·말소",
    h1: "부동산등기 — 소유권·담보·말소 상담",
  },
  "ownership-transfer": {
    metaTitle: "소유권이전등기｜매매·잔금 후 명의이전 서류",
    h1: "소유권이전등기 — 매매·증여 명의변경",
  },
  "corporate-registration": {
    metaTitle: "법인등기｜설립·임원변경·본점이전 절차",
    h1: "법인등기 — 설립·임원·본점 변경 상담",
  },
  "company-establishment": {
    metaTitle: "법인설립등기 서류·절차｜정관·납입·인감",
    h1: "법인설립등기 — 준비서류와 설립 순서",
  },
  "director-change": {
    metaTitle: "임원변경등기 기한·과태료｜대표이사·이사 변경",
    h1: "임원변경등기 — 임기 만료·과태료 주의",
  },
  "personal-rehabilitation": {
    metaTitle: "개인회생 가능 여부｜소득·채무·변제계획 기준",
    h1: "개인회생 — 빚을 감당하기 어려울 때 판단 기준",
  },
  bankruptcy: {
    metaTitle: "개인파산·면책｜신청 자격·회생과의 선택",
    h1: "개인파산·면책 — 신청 자격과 절차",
  },
};

export function buildPageDataFromService(service: ServiceDetail): PageData {
  const seo = SERVICE_PAGE_SEO[service.slug] ?? {
    metaTitle: `${service.title} 절차·서류·비용｜부산 법무사`,
    h1: `부산 ${service.title} — 절차·서류 상담`,
  };

  return createPageData({
    slug: service.slug,
    path: `/services/${service.slug}`,
    category: "service",
    title: service.title,
    metaTitle: buildMetaTitle(seo.metaTitle),
    metaDescription: buildMetaDescription(service.description),
    h1: seo.h1,
    intro: service.intro,
    breadcrumbs: [
      { label: "홈", href: "/" },
      { label: "업무안내", href: "/services" },
      { label: service.title },
    ],
    introParagraphs: [service.whenNeeded, service.ourApproach],
    procedures: service.procedures,
    documents: service.documents,
    consultationPoints: service.commonIssues,
    faqs: service.faqs.map((f) => ({
      question: f.question,
      answer: f.answer,
    })),
    consultationExample: service.relatedCase
      ? {
          title: service.relatedCase.label,
          body: `${service.title} 업무를 어떤 순서로 진행했는지 사례 페이지에 정리해 두었습니다.`,
          href: service.relatedCase.href,
        }
      : undefined,
    internalLinks: [
      ...service.relatedLinks,
      ...(service.relatedCase
        ? [{ href: service.relatedCase.href, label: service.relatedCase.label }]
        : []),
      { href: "/services", label: "업무안내 목록" },
      { href: "/faq", label: "FAQ" },
    ],
    sections: [
      { title: "진행 방식", body: service.ourApproach },
    ],
    primaryKeywords:
      service.slug === "inheritance-renunciation"
        ? ["상속포기 업무", "가정법원 신고 대행", "상속포기 준비"]
        : [
            `부산 ${service.title}`,
            "부산 법무사",
            "해운대 법무사",
            service.title,
          ],
    ogImage: getServiceImage(service.slug).src,
    includeFaqSchema: true,
    serviceSlug: service.slug,
  });
}

export function buildPageDataFromBlogMeta(meta: ContentMeta): PageData {
  return createPageData({
    slug: meta.slug,
    path: meta.href,
    category: "blog",
    title: meta.title,
    metaTitle: buildMetaTitle(meta.seoTitle ?? meta.title),
    metaDescription: buildMetaDescription(
      meta.seoDescription ?? meta.description,
    ),
    h1: meta.title,
    intro: meta.description,
    breadcrumbs: [
      { label: "홈", href: "/" },
      { label: "블로그", href: "/blog" },
      { label: meta.title },
    ],
    introParagraphs: [
      `${meta.area ?? "부산"} 지역 의뢰인을 위한 ${meta.category} 글입니다.`,
      "상속등기·부동산등기·법인등기·개인회생 등 실무 기준으로 정리했습니다.",
    ],
    consultationPoints: meta.tags.slice(0, 5),
    internalLinks: [
      ...getBlogLandingLinks(meta.slug),
      ...(meta.relatedServices ?? []).map((slug) => ({
        href: serviceLinkPath(slug),
        label: getServiceLabel(slug),
      })),
      { href: "/blog", label: "블로그 안내" },
      { href: "/faq", label: "FAQ" },
      { href: "/contact", label: "상담 문의" },
    ],
    sections: [
      {
        title: meta.category,
        body: "아래 상세 안내에서 절차·주의사항·준비 포인트를 확인하실 수 있습니다.",
        items: meta.tags,
      },
    ],
    primaryKeywords: [...meta.tags, "다옴법무사사무소", meta.category],
    ogImage: getBlogPostImage(meta.slug).src,
    openGraphType: "article",
    serviceSlug: meta.relatedServices?.[0],
  });
}

export function buildPageDataFromCaseMeta(meta: ContentMeta): PageData {
  return createPageData({
    slug: meta.slug,
    path: `/services/cases/${meta.slug}`,
    category: "case",
    title: meta.title,
    metaTitle: buildMetaTitle(meta.seoTitle ?? `부산 ${meta.title}`),
    metaDescription: buildMetaDescription(
      meta.seoDescription ?? meta.description,
    ),
    h1: meta.title,
    intro: meta.description,
    breadcrumbs: [
      { label: "홈", href: "/" },
      { label: "업무 사례", href: "/업무사례" },
      { label: meta.title },
    ],
    introParagraphs: [
      `${meta.area ?? "부산"}에서 진행한 ${meta.category} 유형 사례입니다.`,
    ],
    consultationExample: {
      title: meta.title,
      body: meta.description,
    },
    internalLinks: [
      ...getCaseLandingLinks(meta.slug),
      ...(meta.relatedServices ?? []).map((slug) => ({
        href: serviceLinkPath(slug),
        label: getServiceLabel(slug),
      })),
      { href: "/업무사례", label: "업무 사례" },
      { href: "/services", label: "업무안내" },
      { href: "/contact", label: "상담 문의" },
    ],
    sections: [
      {
        title: "사례 배경",
        body: "상담 시 확인한 쟁점과 진행 경과를 바탕으로 정리했습니다. 동일한 상황이라도 세부 사항에 따라 절차가 달라질 수 있습니다.",
        items: meta.tags,
      },
    ],
    primaryKeywords: [...meta.tags, "다옴법무사사무소", "상담 사례"],
    ogImage: getCaseImage(meta.slug).src,
    openGraphType: "article",
    serviceSlug: meta.relatedServices?.[0],
  });
}

export function buildPageDataFromFaqMeta(meta: ContentMeta): PageData {
  const faqEntry = faqEntries.find((f) => f.slug === meta.slug);

  return createPageData({
    slug: meta.slug,
    path: meta.href,
    category: "faq",
    title: meta.title,
    metaTitle: buildMetaTitle(meta.seoTitle ?? meta.title),
    metaDescription: buildMetaDescription(
      meta.seoDescription ?? meta.description,
    ),
    h1: meta.title,
    intro: meta.description,
    breadcrumbs: [
      { label: "홈", href: "/" },
      { label: "FAQ", href: "/faq" },
      { label: meta.title },
    ],
    faqs: faqEntry
      ? [{ question: faqEntry.question, answer: faqEntry.answer }]
      : [{ question: meta.title, answer: meta.description }],
    internalLinks: [
      ...getFaqLandingLinks(meta.slug),
      ...(meta.relatedServices ?? []).map((slug) => ({
        href: serviceLinkPath(slug),
        label: getServiceLabel(slug),
      })),
      { href: "/faq", label: "FAQ 목록" },
      { href: "/blog", label: "블로그 안내" },
      { href: "/contact", label: "상담 문의" },
    ],
    sections: [
      {
        // 서두(intro)가 이미 meta.description이므로 같은 문장을 다시 쓰지 않고 함께 확인할 주제만 둔다
        title: "함께 확인할 주제",
        body: "이 질문과 함께 자주 확인하시는 주제입니다.",
        items: meta.tags,
      },
    ],
    primaryKeywords: [...meta.tags, "다옴법무사사무소", "FAQ"],
    ogImage: siteImages.faq.cover.src,
    includeFaqSchema: true,
    openGraphType: "article",
    serviceSlug: meta.relatedServices?.[0],
  });
}

export function buildPageDataFromPress(article: PressArticle): PageData {
  const intro = article.paragraphs[0] ?? article.seoDescription ?? "";

  return createPageData({
    slug: article.slug,
    path: `/media/${article.slug}`,
    category: "media",
    title: article.title,
    metaTitle: buildMetaTitle(`${article.source} — ${article.title}`),
    metaDescription: buildMetaDescription(
      article.seoDescription ?? intro,
    ),
    h1: article.title,
    intro,
    breadcrumbs: [
      { label: "홈", href: "/" },
      { label: "언론·활동", href: "/media" },
      { label: article.title },
    ],
    introParagraphs: article.paragraphs.slice(1, 3),
    consultationExample: {
      title: `${article.source} 보도 관련 안내`,
      body: "언론 보도 내용은 당시 활동을 기록한 것이며, 개별 법률 사건 상담과는 별도입니다. 상속·등기·회생 등 구체적 문의는 상담 채널을 이용해 주세요.",
    },
    internalLinks: [
      ...(article.originalUrl
        ? [
            {
              href: article.originalUrl,
              label: getPressOriginalLinkLabel(article, "short"),
            },
          ]
        : []),
      { href: "/media", label: "언론·활동 목록" },
      { href: "/about", label: "법무사 소개" },
      { href: "/services", label: "업무안내" },
      { href: "/contact", label: "상담 문의" },
    ],
    sections: [
      ...(article.originalUrl
        ? [
            {
              title: "원문 기사",
              body: `${article.source} 원문(또는 방송)을 아래 링크에서 확인하실 수 있습니다.`,
              links: [
                {
                  href: article.originalUrl,
                  label: getPressOriginalLinkLabel(article, "short"),
                },
              ],
            },
          ]
        : []),
      ...article.paragraphs.map((paragraph, index) => ({
        title: index === 0 ? "보도 내용" : `이어지는 내용`,
        body: paragraph,
      })),
    ],
    primaryKeywords: [
      article.source,
      "안윤정 법무사",
      "부산 법무사",
      "언론보도",
    ],
    ogImage: article.image.src,
    openGraphType: "article",
  });
}

export function buildPageDataFromNaverExternal(
  post: NaverBlogPost & { postId: string },
): PageData {
  const path = getNaverBlogExternalPath(post.postId);

  return createPageData({
    slug: post.postId,
    path,
    category: "external",
    title: post.title,
    metaTitle: buildMetaTitle(post.title),
    metaDescription: buildMetaDescription(
      post.description
        ? `${post.title}. ${post.description}`
        : post.title,
    ),
    h1: post.title,
    intro: post.description,
    breadcrumbs: [
      { label: "홈", href: "/" },
      { label: "블로그", href: "/blog" },
      { label: "네이버 블로그" },
      { label: post.title },
    ],
    internalLinks: [
      { href: "/blog", label: "블로그 안내" },
      { href: post.link, label: "네이버 블로그 원문" },
      { href: "/services", label: "업무안내" },
      { href: "/contact", label: "상담 문의" },
    ],
    sections: [
      {
        title: post.category ?? "법률 칼럼",
        body: "네이버 블로그에 게시된 글을 사이트에서 요약해 안내합니다. 아래 상세 안내와 원문을 함께 참고해 주세요.",
        links: [{ href: post.link, label: "네이버 블로그 원문 보기" }],
      },
    ],
    primaryKeywords: [
      post.category ?? "법률 칼럼",
      "부산 법무사",
      "네이버 블로그",
    ],
    ogImage: siteImages.blog.defaultThumb.src,
    openGraphType: "article",
  });
}

type StaticCoreKey = keyof typeof staticPageSeo;

const coreH1Map: Record<StaticCoreKey, string> = {
  about: "안윤정 법무사 소개",
  office: "다옴법무사사무소 안내",
  services: "부산 등기·상속·회생 업무안내",
  cases: "부산 등기·상속 업무 사례",
  blog: "다옴법무사사무소 네이버 블로그",
  reviews: "고객후기",
  faq: "자주 묻는 질문",
  notices: "공지사항",
  media: "언론·활동",
  contact: "상담 문의",
  contactInquiry: "상담 신청",
  location: "오시는 길 · 센텀",
  privacy: "개인정보처리방침",
  terms: "이용약관",
  searchGuides: "상황별로 확인할 안내",
};

export function buildCorePageData(
  key: StaticCoreKey,
  options?: { pathOverride?: string; slugOverride?: string },
): PageData {
  const seo = staticPageSeo[key];
  const path = options?.pathOverride ?? seo.path.split("#")[0];
  const slug = options?.slugOverride ?? key;

  return createPageData({
    slug,
    path,
    category: "core",
    title: seo.title.split("|")[0]?.trim() ?? key,
    metaTitle: seo.title,
    metaDescription: buildMetaDescription(seo.description),
    h1: coreH1Map[key],
    intro: seo.description,
    breadcrumbs: [{ label: "홈", href: "/" }, { label: coreH1Map[key] }],
    internalLinks: [
      { href: "/services", label: "업무안내" },
      { href: "/contact", label: "상담 문의" },
      { href: "/about", label: "법무사 소개" },
      { href: "/location", label: "오시는 길" },
    ],
    sections: [
      {
        title: coreH1Map[key],
        body: seo.description,
        items: [...seo.keywords],
      },
    ],
    primaryKeywords: [...seo.keywords],
  });
}

export function buildHomePageData(): PageData {
  return createPageData({
    slug: "home",
    path: "/",
    category: "core",
    title: "다옴법무사사무소",
    metaTitle: HOME_METADATA_TITLE,
    metaDescription: buildMetaDescription(HOME_METADATA_DESCRIPTION),
    h1: HOME_H1,
    intro: HOME_METADATA_DESCRIPTION,
    breadcrumbs: [{ label: "홈" }],
    internalLinks: [
      { href: "/services", label: "업무안내" },
      { href: "/about", label: "법무사 소개" },
      { href: "/contact", label: "상담 문의" },
      { href: "/location", label: "오시는 길" },
    ],
    sections: [
      {
        title: "주요 업무",
        body: "상속등기·부동산등기·법인등기·개인회생·파산 등 부산 전역 사건을 상담합니다.",
        items: [
          "상속등기·상속포기·한정승인",
          "부동산등기·소유권이전등기",
          "법인설립·임원변경등기",
          "개인회생·파산",
        ],
      },
    ],
    primaryKeywords: [
      "부산 법무사",
      "다옴법무사사무소",
      "안윤정 법무사",
      "상속등기",
    ],
  });
}

export function buildLegacyRedirectPageData(
  slug: string,
  path: string,
  targetPath: string,
  title: string,
  intro: string,
): PageData {
  return createPageData({
    slug,
    path,
    category: "core",
    title,
    metaTitle: buildMetaTitle(title),
    metaDescription: buildMetaDescription(intro),
    h1: title,
    intro,
    breadcrumbs: [{ label: "홈", href: "/" }, { label: title }],
    internalLinks: [{ href: targetPath, label: "이동 대상 페이지" }],
    sections: [
      {
        title: "페이지 이동",
        body: intro,
        links: [{ href: targetPath, label: "바로 이동하기" }],
      },
    ],
    primaryKeywords: ["다옴법무사사무소"],
  });
}
