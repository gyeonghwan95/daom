import facts from "@/data/geo/busan-dong-facts.json";

/**
 * 부산 동별 사실 데이터 — 행정동·법정동 관계, 행정복지센터 주소, 인구(조사 시점), 아파트·교통·주요 시설.
 * 출처: 위키백과 한국어판 각 동 문서의 정보상자·목록(문장은 옮기지 않고 항목만 추림), 2026-11-28 확인.
 * 업무사례 동 페이지(case-regions/builder.ts)의 '동네 정보'에 쓴다. 값이 없으면 비워 둔다(지어내지 않음).
 */
export type DongFacts = {
  dong: string;
  gu: string;
  districtKey: string;
  legalDongOnly: boolean;
  managingAdminDongs: {
    name: string;
    center: string;
    population: number | null;
    populationAsOf: string | null;
    area: number | null;
    legalDongs: string[];
  }[];
  apartments: string[];
  transport: string[];
  facilities: string[];
  /** 그 동에 있는 학교(폐교·이전 제외) */
  schools?: string[];
  areaKm2: number | null;
  source: { title: string; url: string; checked: string };
};

const TABLE = facts as Record<string, DongFacts>;

export function getDongFacts(gu: string, dong: string): DongFacts | null {
  return TABLE[`${gu}|${dong}`] ?? null;
}
