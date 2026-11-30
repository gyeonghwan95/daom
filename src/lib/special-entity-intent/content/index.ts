import { getTopicChecklist } from "@/lib/pageData/topic-checklists";
import type { SpecialEntityPageContent } from "../types";
import { SPECIAL_BODY_ENRICHMENTS } from "./body-enrichments";
import { specialEntityComparisonPages } from "./comparisons";
import { specialEntityHubPages } from "./hubs";
import { specialEntityIntentPages } from "./intents";
import { phase2AgriculturePages } from "./phase2-agriculture";
import { phase2ChangePages } from "./phase2-change";
import { phase2ComparisonPages } from "./phase2-comparisons";
import { phase2HubPages } from "./phase2-hubs";
import { phase2ProfessionalPages } from "./phase2-professional";
import { phase2SectorPages } from "./phase2-sector";
import { phase2SpecialLawPages } from "./phase2-special-law";
import { phase3BusanRegionalPages } from "./phase3-busan-regional";
import { phase3ProfessionalBoundaryPage } from "./phase3-professional-boundary";
import { phase3ProfessionalCorpPages } from "./phase3-professional-corps";
import { phase3ReligionExtensionPages } from "./phase3-religion-extension";
import {
  phase3RedevelopmentPages,
  phase3SocialEconomyPages,
} from "./phase3-social-redev";
import { phase3RegionalPages } from "./phase3-regional";
import { phase3ReligionPages } from "./phase3-religion";

const rawSpecialEntityPages: SpecialEntityPageContent[] = [
  ...specialEntityHubPages,
  ...phase2HubPages,
  ...specialEntityIntentPages,
  ...phase2SpecialLawPages,
  ...phase2AgriculturePages,
  ...phase2ProfessionalPages,
  ...phase3ProfessionalCorpPages,
  phase3ProfessionalBoundaryPage,
  ...phase2SectorPages,
  ...phase2ChangePages,
  ...phase3ReligionPages,
  ...phase3ReligionExtensionPages,
  ...phase3BusanRegionalPages,
  ...phase3RegionalPages,
  ...phase3SocialEconomyPages,
  ...phase3RedevelopmentPages,
  ...specialEntityComparisonPages,
  ...phase2ComparisonPages,
];

export const specialEntityPages: SpecialEntityPageContent[] =
  rawSpecialEntityPages.map((page) => {
    const extras = SPECIAL_BODY_ENRICHMENTS[page.slug];
    if (!extras?.length) return page;
    return {
      ...page,
      heroParagraphs: [...page.heroParagraphs, ...extras],
    };
  });

export function getSpecialEntityContent(
  slug: string,
): SpecialEntityPageContent | undefined {
  const page = specialEntityPages.find((p) => p.slug === slug);
  return page ? fillThinLists(page) : undefined;
}

const NONPROFIT_COST = [
  "주무관청 허가·승인 서류를 보완해야 하는지",
  "임원 수(취임승낙서·인감증명서 등 서류 수가 늘어납니다)",
  "재단법인은 기본재산 가액(등록면허세 기준)",
];
const COMPANY_COST = [
  "자본금 또는 출자금 규모(등록면허세 기준)",
  "구성원·임원 수",
  "인가·등록 서류를 함께 준비해야 하는지",
];

/**
 * '1 허가 2 등기'처럼 두 줄짜리 절차, 한 줄짜리 비용 요인은 섹션만 있고 내용이 없는 것처럼 보였다(2026-12-01).
 * 설립·변경 안내는 같은 주제의 정식 목록으로 채우고, '○○과 ○○ 차이' 비교 글은 얇은 목록을 비워 섹션을 숨긴다.
 */
function fillThinLists(page: SpecialEntityPageContent): SpecialEntityPageContent {
  if (page.kind === "comparison") {
    return {
      ...page,
      documents: page.documents.length >= 3 ? page.documents : [],
      procedures: page.procedures.length >= 3 ? page.procedures : [],
      costFactors: page.costFactors.length >= 2 ? page.costFactors : [],
    };
  }
  const topical = getTopicChecklist({ path: `/${page.slug}`, title: page.h1 });
  const nonprofit = topical?.topic === "nonprofit" || topical?.topic === "nonprofit-change";
  const merge = (base: string[], extra: readonly string[], max: number) => {
    const out = [...base];
    for (const item of extra) {
      if (out.length >= max) break;
      if (!out.some((x) => x.includes(item) || item.includes(x))) out.push(item);
    }
    return out;
  };
  return {
    ...page,
    procedures:
      page.procedures.length >= 3 || !topical ? page.procedures : topical.procedures,
    documents:
      page.documents.length >= 3 || !topical ? page.documents : merge(page.documents, topical.documents, 5),
    costFactors:
      page.costFactors.length >= 3 ? page.costFactors : merge(page.costFactors, nonprofit ? NONPROFIT_COST : COMPANY_COST, 4),
  };
}

export function getAllSpecialEntitySlugs(): string[] {
  return specialEntityPages.map((p) => p.slug);
}
