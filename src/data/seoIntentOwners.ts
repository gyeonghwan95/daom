/**
 * 검색 의도 → 대표 URL 고정표 (내부 운영용, meta keywords로 출력하지 않는다).
 * 같은 query를 다른 URL의 title·H1 primary로 새로 잡지 않는다.
 * 대표 URL의 title·H1·description은 여기 값이 기준이며 TITLE_FROZEN 동안 임의로 바꾸지 않는다.
 */
export const TITLE_FROZEN = true;

export const SEO_INTENT_OWNERS_REVIEWED_ON = "2026-10-02";

export type SeoIntentRole = "PROVIDER_SELECTION" | "ACTION_PROCEDURE" | "LOCAL_PROVIDER";

export type SeoIntentOwner = {
  query: string;
  role: SeoIntentRole;
  path: string;
  secondaryQueries: readonly string[];
  /** 같은 query를 primary로 잡으면 안 되는 내부 URL (참조 링크만 허용) */
  supportingPaths: readonly string[];
  titleFrozen: boolean;
  metaTitle: string;
  h1: string;
  description: string;
};

export const SEO_INTENT_OWNERS: readonly SeoIntentOwner[] = [
  {
    query: "부산 상속전문 법무사",
    role: "PROVIDER_SELECTION",
    path: "/부산상속전문법무사",
    secondaryQueries: ["부산 상속 법무사 선택"], // 추천 의도는 /부산상속법무사추천 담당
    supportingPaths: ["/부산상속법무사", "/부산상속포기", "/부산한정승인"],
    titleFrozen: TITLE_FROZEN,
    // 2026-11-23 사용자 요청: '전문' 표현 허용 + 안윤정 법무사가 직접 진행한다는 점을 제목에 둔다.
    // 2026-12-14: 11-23 제목("…｜상속등기·상속포기·한정승인 직접 진행")이 /부산상속법무사("…｜상속등기·상속포기·한정승인 직접 상담")와
    // 사실상 같아, 네이버가 두 문서를 한 묶음으로 처리했다(각 제목으로 검색하면 서로 다른 쪽이 노출됨, 두 헤드 검색어 모두 웹 순위 없음).
    // 제목 뒷부분·설명을 이 페이지 고유 내용(업무범위·처리 기록·비교 기준)으로 바꾼다. H1·URL은 유지.
    metaTitle: "부산 상속전문 법무사 안윤정｜업무범위·처리 기록·맡기기 전 비교 기준",
    h1: "부산 상속전문 법무사 안윤정, 맡기기 전에 확인할 업무범위와 기준",
    // 2026-12-31: 옛 설명은 "비교 중이라면 …확인하세요"라 누가 맡는지가 뒤에 있었다. 네이버는 이 문장을 그대로 보여 준다.
    // 본문에 실제로 있는 것(서류 네 장, 업무 범위, 자격·보수 확인)을 앞에 적는다. 제목·H1은 그대로다.
    description:
      "부산 상속전문 법무사 안윤정(다옴법무사사무소, 해운대 센텀)이 직접 작성하고 받은 상속등기 신청서, 등기완료통지서, 상속포기 위임장과 심판문을 공개합니다. 맡는 업무 범위와 자격·보수를 확인하는 방법까지 정리했습니다.",
  },
  {
    query: "부산 상속포기 법무사",
    role: "ACTION_PROCEDURE",
    path: "/부산상속포기",
    secondaryQueries: ["부산 상속포기", "상속포기 3개월", "상속포기 후순위"],
    supportingPaths: ["/상속포기비용", "/부산가정법원상속포기", "/상속포기자가진단", "/부산한정승인"],
    titleFrozen: TITLE_FROZEN,
    metaTitle: "부산 상속포기 법무사｜3개월·후순위 상속인부터 확인",
    h1: "부산 상속포기 법무사 상담, 3개월과 다음 상속인부터 확인하세요",
    description:
      "부산 상속포기 법무사 안윤정(다옴법무사사무소, 해운대 센텀)이 3개월 기한, 포기하면 넘어가는 다음 상속인, 예금 인출·처분 이력, 한정승인과의 비교부터 확인하고 부산가정법원 신고서를 준비합니다.",
  },
  {
    query: "해운대구 법무사",
    role: "LOCAL_PROVIDER",
    path: "/해운대법무사",
    secondaryQueries: ["해운대 법무사", "부산 해운대 법무사"],
    supportingPaths: ["/센텀법무사", "/재송동법무사", "/해운대구부동산등기", "/해운대구상속등기", "/업무사례/해운대구법무사"],
    titleFrozen: TITLE_FROZEN,
    // 2026-12-22 실측: '해운대 법무사'에서 이 페이지가 1쪽에 없고 송정동 안내가 대신 잡혔다(제목에 '해운대 법무사'가 붙어 있지 않았음).
    // '해운대구'·'센텀'은 그대로 두고 앞머리만 '해운대 법무사'로 바꾼다.
    metaTitle: "해운대 법무사｜해운대구 센텀·재송·반여 상속·부동산·법인등기",
    h1: "해운대 법무사, 해운대구에서 어떤 업무를 맡길 수 있을까요?",
    description:
      "해운대 법무사 안윤정(다옴법무사사무소)이 센텀동로 사무소에서 해운대구 아파트·오피스텔 매매등기, 상속등기, 근저당, 법인설립·임원변경을 직접 상담합니다. 방문 예약, 동부지원 등기과 관할, 준비서류를 안내합니다.",
  },
];

function normalizeOwnerPath(input: string): string {
  let value = String(input || "").split("?")[0].split("#")[0];
  try {
    value = decodeURIComponent(value);
  } catch {
    /* keep raw */
  }
  if (!value.startsWith("/")) value = `/${value}`;
  if (value.length > 1 && value.endsWith("/")) value = value.slice(0, -1);
  return value;
}

const ownerByPath = new Map(SEO_INTENT_OWNERS.map((owner) => [owner.path, owner] as const));

export function getSeoIntentOwnerByPath(pathOrSlug: string): SeoIntentOwner | undefined {
  return ownerByPath.get(normalizeOwnerPath(pathOrSlug));
}

/** usePathname은 정적 export SSR에서 인코딩된 경로를 줄 수 있어 디코드 후 비교한다. */
export function isNaverRecoveryTargetPath(pathOrSlug: string): boolean {
  return ownerByPath.has(normalizeOwnerPath(pathOrSlug));
}
