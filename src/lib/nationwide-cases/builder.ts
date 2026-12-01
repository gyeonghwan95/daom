import { isInheritanceTopicPage, partyInfoLine } from "@/lib/pageData/topic-checklists";
import { classifyArticleTopic } from "@/lib/article-visuals/topics";
import { createPageData } from "@/lib/pageData/template-helpers";
import { buildMetaDescription, buildMetaTitle } from "@/lib/pageData/seo";
import type { PageData, PageSection } from "@/lib/pageData/types";
import { getGyeongnamBySlug } from "@/lib/gyeongnam-cases";
import {
  FAQS,
  PROPERTY_TYPES,
  SCENARIOS,
  pickByIds,
} from "./content-pools";
import { caseNationwidePath, type RegionLandingDef } from "./types";
import { josa } from "@/lib/korean/josa";

const DISCLAIMER =
  "아래는 일반적인 안내입니다. 내 사건에 맞는 방법은 서류·관할·등기원인을 함께 보고 말씀드립니다.";

const TRUST_ITEMS = [
  "안윤정 법무사 직접 확인",
  "비대면 필요서류 안내",
  "보수와 공과금 구분",
  "접수부터 완료까지 진행 상황 안내",
  "타지역이라는 이유만으로 비용을 올리지 않음",
];

function hashSlug(slug: string): number {
  let h = 0;
  for (let i = 0; i < slug.length; i += 1) {
    h = (h * 31 + slug.charCodeAt(i)) >>> 0;
  }
  return h;
}

function inquiryHref(def: RegionLandingDef): string {
  const region =
    def.parentRegion && def.regionName !== def.parentRegion
      ? `${def.parentRegion} ${def.regionName}`
      : def.regionName;
  const params = new URLSearchParams({
    from: "nationwide",
    region: region === "전국" ? "" : region,
    field: "inheritance-registration",
  });
  if (!params.get("region")) params.delete("region");
  return `/contact/inquiry?${params.toString()}`;
}

function linkLabel(slug: string, fallback: string): { href: string; label: string } {
  return { href: caseNationwidePath(slug), label: fallback };
}

function resolveRelatedLinks(
  slugs: string[],
  catalog: Map<string, RegionLandingDef>,
): { href: string; label: string }[] {
  return slugs
    .map((slug) => {
      if (slug === "부산상속등기") {
        return { href: "/부산상속등기", label: "부산 상속등기" };
      }
      if (slug.startsWith("/")) {
        return { href: slug, label: slug.replace(/^\//, "") };
      }
      const target = catalog.get(slug);
      if (target) {
        return {
          href: caseNationwidePath(slug),
          label: target.primaryKeyword,
        };
      }
      const gn = getGyeongnamBySlug(slug);
      if (gn) {
        return {
          href: caseNationwidePath(slug),
          label: gn.primaryKeyword,
        };
      }
      return linkLabel(slug, slug);
    })
    .filter((l, i, arr) => arr.findIndex((x) => x.href === l.href) === i);
}

function sectionTitleVariants(def: RegionLandingDef, seed: number): string[] {
  const r = def.regionName;
  // 각 세트는 아래 sections의 본문 순서(도입·관할과 상황·상속인 거주지와 부동산·협의와 서류·비용·진행 순서)와 같은 순서여야 한다.
  const pools = [
    [
      `${r} 상속등기, 부산 법무사에게 맡길 수 있을까`,
      `${r}에서 자주 문의되는 상황`,
      "상속인이 다른 지역에 거주하는 경우",
      "상속재산분할협의와 서류 준비",
      "취득세·국민주택채권·등기신청수수료",
      "비대면으로 진행하는 절차",
    ],
    [
      `${r} 상속부동산, 먼저 살펴볼 점`,
      `${r} 소재 부동산의 관할 특례와 자주 확인하는 상황`,
      `${r} 아파트·토지·상가가 섞인 경우`,
      "협의 내용과 서류 준비",
      "법무사 보수와 공과금 구분",
      "원본서류 전달과 진행 순서",
    ],
    [
      `${r} 상속등기 가능 여부부터 확인하기`,
      "부산 해운대 사무소에 비대면으로 맡기는 이유",
      `${josa(r, "과/와")} 타지역 상속인의 거리 문제`,
      "필요서류 체크리스트",
      "비용 안내 방식",
      "진행 상황 공유와 관련 안내",
    ],
    [
      `${r} 상속등기 시작 전 확인할 것`,
      "관할 특례와 법정 관할의 차이",
      "상속인 거주지와 부동산 종류",
      "협의 내용과 서류 준비",
      "비용 안내 방식",
      "관련 지역·업무로 이어가기",
    ],
  ];
  return pools[seed % pools.length]!;
}

/** 상속이 아닌 사례 페이지 소제목 — 아래 sections 순서(도입·상황·거리·자료·비용·진행)와 같다 */
const GENERAL_SECTION_TITLES = [
  "부산 사무소에 맡기기 전 확인할 것",
  "자주 문의되는 상황",
  "당사자와 부동산·법인이 다른 지역에 있을 때",
  "준비할 자료",
  "비용 안내 방식",
  "진행 순서와 관련 안내",
];

function buildRemoteTableSection(): PageSection {
  return {
    title: "업무별 비대면 진행 범위(일반 안내)",
    body: "「100% 비대면」을 단정하지 않습니다. 사건별로 원본·관할·방문 가능성을 수임 전에 안내합니다.",
    items: [
      "상속·유증등기 — 비대면 상담 가능 · 원본 필요 가능 · 관할 특례 검토 · 전자·우편 여부는 사건별",
      "법인 본점이전 — 비대면 상담 가능 · 법정 관할 유지 · 이사회·주주총회 서류 확인",
      "공동근저당 — 비대면 상담 가능 · 공동담보목록·금융기관 서류 · 묶음 신청은 요건 확인",
      "상속포기·한정승인 등 — 법정 관할 유지 · 상담·서류 조율은 비대면 가능한 경우 많음",
    ],
  };
}

function buildHubExtraSections(def: RegionLandingDef): PageSection[] {
  if (def.kind !== "hub") return [];
  return [
    {
      title: "전국에서 상담할 수 있는 업무",
      body: "상속·유증등기, 여러 지역 상속부동산 정리, 법인 본점이전, 공동근저당, 비대면 수임 가능 업무를 구분해 안내합니다.",
      links: [
        { href: caseNationwidePath("전국상속등기법무사"), label: "전국 상속등기" },
        { href: caseNationwidePath("전국유증등기법무사"), label: "전국 유증등기" },
        {
          href: caseNationwidePath("전국법인본점이전등기"),
          label: "전국 법인 본점이전",
        },
      ],
    },
    {
      title: "관할 특례가 적용될 수 있는 업무",
      body: "상속·유증으로 인한 소유권이전등기는 법에서 정한 범위에서 특례를 검토할 수 있습니다. 「아무 등기소에나 신청」과는 다릅니다.",
    },
    {
      title: "법정 관할은 유지되지만 타지역 수임이 가능한 업무",
      body: "본점이전·일부 법인등기·회생 등은 신청 관할이 정해져 있어도 상담·서류 준비는 비대면으로 진행할 수 있는지 검토합니다.",
    },
    {
      title: "타지역 법무사를 선택할 때 확인할 사항",
      body: "가까운 사무소인지보다 누가 직접 사건을 검토하고, 비용과 진행 상황을 얼마나 구체적으로 설명하는지를 확인하는 것이 중요합니다.",
      links: [
        { href: caseNationwidePath("타지역법무사의뢰"), label: "타지역 법무사 의뢰 안내" },
      ],
    },
    {
      title: "법무사 보수와 공과금 구분",
      body: "처음 보이는 금액만 낮게 제시하기보다 실제 납부할 취득세·국민주택채권·등기신청수수료와 법무사 보수를 구분하여 안내합니다.",
    },
  ];
}

function buildServiceExtraSections(def: RegionLandingDef): PageSection[] {
  switch (def.slug) {
    case "전국유증등기법무사":
      return [
        {
          title: "상속등기와 유증등기의 차이",
          body: "유언에 따른 이전은 포괄·특정유증, 유언집행자, 이미 상속등기가 끝난 경우 등 쟁점이 달라집니다.",
          items: [
            "특정유증과 포괄유증",
            "유언공정증서·자필증서유언",
            "유언집행자 유무",
            "수증자가 법인인 경우",
            "해외 거주 수증자",
          ],
        },
      ];
    case "전국상속부동산일괄등기":
      return [
        {
          title: "여러 지역 부동산을 한 목록으로 관리하는 이유",
          body: "서울 아파트와 지방 토지, 부동산마다 다른 상속인, 일부만 먼저 매도하는 일정이 겹치면 누락이 생기기 쉽습니다.",
          items: [
            "부동산마다 상속받는 사람이 다른 경우",
            "일부는 협의분할·일부는 법정지분",
            "지역별 취득세 신고 일정",
            "여러 사무소가 아닌 한 사무소에서 관리",
          ],
        },
      ];
    case "전국법인본점이전등기":
      return [
        {
          title: "동일 관할과 타관할 이전의 차이",
          body: "종전 본점과 새 본점 소재지 관할을 확인합니다. 서울↔부산·경기·경남 이전처럼 지역이 달라져도 비대면 상담은 가능하지만 법정 관할은 유지됩니다.",
          items: [
            "이사회·주주총회",
            "정관 변경",
            "등록면허세",
            "임원변경·목적변경 동시 신청",
            "사업자등록 정정",
          ],
        },
      ];
    case "전국공동근저당권등기":
      return [
        {
          title: "공동근저당·공동담보목록 검토 포인트",
          body: "여러 지역 부동산을 공동담보로 제공하는 경우 당사자·등기목적·등기원인 구조에 따라 묶음 신청 바로 진행할 수 있는지 안내합니다.",
          items: [
            "담보 부동산 추가·일부 해지",
            "채권최고액·채무자 변경",
            "근저당권 이전·말소",
            "금융기관 서류·법인 소유 부동산",
          ],
        },
      ];
    case "전국비대면법무사":
      return [buildRemoteTableSection()];
    case "타지역법무사의뢰":
      return [
        {
          title: "거리가 있어도 맡기기 전 체크리스트",
          body: "관할 지역 법무사만 선임해야 하는지, 원본·본인확인·인감·진행 공유·추가 비용·방문 필요 여부를 수임 전에 확인합니다.",
        },
      ];
    default:
      return [];
  }
}

export function buildNationwideCasePageData(
  def: RegionLandingDef,
  catalog: Map<string, RegionLandingDef>,
): PageData {
  const seed = hashSlug(def.slug);
  const scenarios = pickByIds(SCENARIOS, def.scenarioIds);
  const faqs = pickByIds(FAQS, def.uniqueFaqIds);
  const properties = pickByIds(PROPERTY_TYPES, def.propertyTypeIds);
  const path = caseNationwidePath(def.slug);
  const inheritancePage = isInheritanceTopicPage({ path, title: def.h1 });
  // 상속이 아닌 사례(법인 본점이전·공동근저당·비대면 안내)는 '상속등기 시작 전' 같은 상속 전용 소제목을 쓰지 않는다
  const titles = inheritancePage ? sectionTitleVariants(def, seed) : GENERAL_SECTION_TITLES;
  const topicKey = classifyArticleTopic({ path, title: def.h1 }).topic.key;
  const remoteGuide = topicKey === "remote";
  const regionLinks = resolveRelatedLinks(def.relatedRegionSlugs, catalog);
  const serviceLinks = resolveRelatedLinks(def.relatedServiceSlugs, catalog);
  const inquiry = inquiryHref(def);
  // 도입문 끝에 이미 '○○에 지점이 없다'는 문장이 있으면 안내 문단에서 같은 문장을 다시 쓰지 않는다
  const disclosureFirst = def.disclosure.split(/(?<=다\.)\s+/)[0] ?? "";
  const disclosure =
    disclosureFirst && def.localIntro.includes(disclosureFirst)
      ? def.disclosure.slice(disclosureFirst.length).trim()
      : def.disclosure;

  const sections: PageSection[] = [
    {
      title: titles[0]!,
      // 서두(localIntro)는 페이지 첫 화면에 이미 있으므로 같은 문단을 반복하지 않고 진행 방식만 안내한다
      body: `${def.regionName} 부동산이어도 상담은 전화·카카오톡으로 시작하고, 서류와 원본은 우편·전자로 주고받는 방식으로 진행할 수 있는지 사건별로 확인합니다. 방문이 필요한 단계가 있으면 맡기시기 전에 미리 안내합니다.`,
      items: TRUST_ITEMS,
    },
    ...(def.localPoints
      ? [{ title: def.localPoints.title, body: "", items: def.localPoints.items.slice(1) }]
      : []),
    {
      title: titles[1]!,
      body: inheritancePage
        ? `${def.regionName} 소재 부동산이어도 부산 해운대 사무소에서 관할 특례·비대면 서류 전달을 검토할 수 있습니다.`
        : `${def.regionName} 소재 부동산·법인 업무도 관할을 확인한 뒤 비대면 서류 전달로 진행할 수 있는지 검토합니다.`,
      // 상속 사례 시나리오는 상속 페이지와, 비대면 진행 일반 안내(상속인이 흩어진 경우가 대표 예)에만 붙인다
      // 앞 두 시나리오는 '일반적인 상담 유형' 카드에 이미 나오므로 목록에서는 뺀다
      items: inheritancePage || remoteGuide ? scenarios.slice(2).map((s) => `${s.title}: ${s.body}`) : [],
    },
    {
      title: titles[2]!,
      body: inheritancePage
        ? "상속인 거주지와 부동산 소재지가 다르면 위임·인감·협의 일정 조율이 핵심입니다."
        : "당사자가 사는 곳과 부동산·본점 소재지가 다르면 위임·인감·일정 조율이 핵심입니다.",
      items: topicKey === "head-office" ? [] : properties.map((p) => `${p.title} — ${p.body}`),
    },
    // 고유 실무 포인트가 있는 시·도 허브는 모든 지역 페이지에 반복되던 협의·비용 일반 설명을 생략한다(비용 안내 블록·지역 포인트가 대신 다룸).
    ...(def.localPoints
      ? []
      : ([
        inheritancePage
          ? {
              title: titles[3]!,
              body: "협의분할 내용과 등기 신청 순서가 모순되지 않게 맞춥니다. 서류가 모두 없어도 개요만으로 먼저 상담할 수 있습니다.",
              items: [
                "가족관계·상속인 목록",
                "부동산 목록(주소·지번)",
                "등기부·권리제한 개요",
                "협의 여부·매도 일정",
              ],
            }
          : {
              title: titles[3]!,
              body: "원인 서류와 등기 신청 순서가 서로 맞는지 먼저 확인합니다. 서류가 모두 없어도 개요만으로 먼저 상담할 수 있습니다.",
              items: [
                "부동산·법인 소재지(주소·지번)",
                "등기부·권리제한 개요",
                "당사자(소유자·채무자·임원) 구성",
                "희망 일정(대출 실행일·결의일 등)",
              ],
            },
        {
          title: titles[4]!,
          body: "법무사 보수와 취득세·국민주택채권·등기신청수수료 등 공과금을 나눠서 알기 쉽게 설명해 드립니다. 정확한 금액은 서류를 확인한 뒤 말씀드립니다.",
        }
        ] as PageSection[])),
    {
      title: titles[5]!,
      body: inheritancePage
        ? "① 지역·상속인 수 확인 ② 관할·서류 안내 ③ 보수·공과금 나눠 견적 ④ 원본 서류 전달 ⑤ 접수부터 완료까지 진행 상황 안내"
        : "① 지역·당사자 확인 ② 관할·서류 안내 ③ 보수·공과금 나눠 견적 ④ 원본 서류 전달 ⑤ 접수부터 완료까지 진행 상황 안내",
      links: [...serviceLinks, ...regionLinks].slice(0, 8),
    },
    ...buildHubExtraSections(def),
    ...buildServiceExtraSections(def),
  ];

  if (def.kind === "region-hub") {
    sections.unshift({
      title: "권역별로 상속등기 안내 찾기",
      body: "아래 검색·카드에서 서울·경기·인천 등 광역과 주요 시·구 안내로 이동할 수 있습니다. 부산 부동산은 부산 상속등기 안내로 연결합니다.",
      links: [
        { href: "/부산상속등기", label: "부산 상속등기 안내" },
        {
          href: caseNationwidePath("전국상속등기법무사"),
          label: "전국 상속등기 법무사",
        },
      ],
    });
  }

  const breadcrumbMid =
    def.kind === "region" || def.kind === "region-hub"
      ? [
          { label: "업무 사례", href: "/업무사례" },
          {
            label: "지역별 상속등기",
            href: caseNationwidePath("지역별상속등기법무사"),
          },
        ]
      : [
          { label: "업무 사례", href: "/업무사례" },
          {
            label: "전국 지역 안내",
            href: caseNationwidePath("전국업무사례"),
          },
        ];

  return createPageData({
    slug: def.slug,
    path,
    category: "case",
    title: def.primaryKeyword,
    metaTitle: buildMetaTitle(def.seoTitle),
    metaDescription: buildMetaDescription(def.metaDescription),
    h1: def.h1,
    intro: def.localIntro,
    breadcrumbs: [
      { label: "홈", href: "/" },
      ...breadcrumbMid,
      { label: def.regionName === "전국" ? def.primaryKeyword : def.regionName },
    ],
    // 시·도 허브는 핵심 요약 결론에 일반 면책 문구 대신 지역 포인트 첫 항목을 쓴다(섹션에서는 그 항목을 뺀다).
    introParagraphs: def.localPoints
      ? [def.localIntro, disclosure, def.localPoints.items[0]!, DISCLAIMER].filter(Boolean)
      : [def.localIntro, disclosure, DISCLAIMER].filter(Boolean),
    procedures: [
      inheritancePage
        ? `${def.regionName} 부동산 소재지와 상속인 거주 지역 확인`
        : `${def.regionName} 소재지와 맡기실 업무 확인`,
      inheritancePage ? "관할 특례·비대면 가능 범위 검토" : "관할·비대면 가능 범위 검토",
      "필요서류·공과금·보수 구분 안내",
      "원본 서류를 받아 접수하고 완료까지 진행 상황 안내",
    ],
    documentsTitle: "첫 상담에 알려주실 정보",
    documents: [
      inheritancePage ? "부동산 소재 지역·종류" : "부동산·법인 소재 지역",
      inheritancePage ? "의뢰인·상속인 거주 지역" : "의뢰인 거주 지역",
      partyInfoLine({ path, title: def.h1 }),
      "현재 준비된 서류(사진 가능)",
    ],
    consultationPoints: inheritancePage
      ? [
          `${def.regionName} 부동산 주소(지번)와 종류`,
          "상속인 수와 각자 사는 지역",
          "협의가 끝났는지, 먼저 팔아야 할 부동산이 있는지",
          "방문이 꼭 필요한 단계가 있는지 (있으면 맡기시기 전에 알려 드립니다)",
        ]
      : [
          `${def.regionName} 부동산 주소 또는 법인 본점`,
          "맡기실 업무와 기한(대출 실행일·결의일 등)",
          "당사자들이 각자 사는 지역",
          "방문이 꼭 필요한 단계가 있는지 (있으면 맡기시기 전에 알려 드립니다)",
        ],
    faqs: [
      ...(def.localFaqs ?? []),
      ...faqs.map((f) => ({ question: f.title, answer: f.body })),
    ].slice(0, def.localFaqs?.length ? def.localFaqs.length + 1 : undefined),
    consultationExample: {
      title: "일반적인 상담 유형",
      body: scenarios
        .slice(0, 2)
        .map((s) => `${s.title} — ${s.body}`)
        .join(" "),
    },
    sections,
    primaryKeywords: [def.primaryKeyword, ...def.secondaryKeywords],
    internalLinks: [
      ...serviceLinks.slice(0, 4),
      ...regionLinks.slice(0, 4),
      { href: inquiry, label: def.ctaTitle },
      { href: "/contact", label: "상담 안내" },
    ],
    ctaTitle: def.ctaTitle,
    ctaText: def.ctaDescription,
    includeFaqSchema: faqs.length > 0,
  });
}

export function buildAllNationwideCasePageData(
  published: RegionLandingDef[],
): PageData[] {
  const catalog = new Map(published.map((d) => [d.slug, d]));
  // include unpublished in catalog for link labels only if needed — use all defs from caller
  return published.map((def) => buildNationwideCasePageData(def, catalog));
}
