import facts from "@/data/geo/busan-landmark-facts.json";

/**
 * 업무사례 명소형 페이지(역·시장·산업단지·법원·관광지 등) 사실 데이터.
 * 출처: 위키백과 한국어판 각 문서의 정보상자 항목(위치·개업/설립·면적·관리·인접 역), 2026-11-28 확인.
 * 같은 대상을 다룬 문서만 채택했고, 문장은 옮기지 않는다. 값이 없으면 섹션을 만들지 않는다.
 */
export type LandmarkFacts = {
  name: string;
  items: string[];
  source: { title: string; url: string; checked: string };
};

const TABLE = facts as Record<string, LandmarkFacts>;

export function getLandmarkFacts(slug: string): LandmarkFacts | null {
  return TABLE[slug] ?? null;
}
