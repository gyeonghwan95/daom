/**
 * 검색 의도 페이지의 이동 경로 상위 항목(2026-12-25).
 *
 * breadcrumbParent를 따로 적지 않은 159쪽이 업무와 관계없이 모두 '관련 안내'(/search-guides) 아래로 표시됐다.
 * '부산 상속전문 법무사'도 상속이 아닌 '관련 안내'로 분류됐다. 업무가 분명한 페이지만 업무 담당 페이지 아래에 두고,
 * 여러 업무에 걸친 페이지(등기 보정·전자등기·비용 확인 등)는 그대로 '관련 안내'에 둔다.
 */
type Parent = { href: string; label: string };

const GUIDES: Parent = { href: "/search-guides", label: "관련 안내" };

/** 부산 밖 부동산·상속인을 다루는 상속 안내는 전국 상속 안내 아래에 둔다 */
const NATIONWIDE_INHERITANCE = /경상도|제주|타지역|여러지역|주소지가다른/;

const RULES: readonly { services: readonly string[]; slug: RegExp; parent: Parent }[] = [
  {
    services: ["inheritance-registration", "inheritance-renunciation", "qualified-acceptance", "ownership-transfer"],
    slug: /상속|한정승인|사망후|사망신고|사망자|장례/,
    parent: { href: "/부산상속법무사", label: "부산 상속 법무사" },
  },
  {
    services: ["corporate-registration", "company-establishment", "director-change"],
    slug: /법인|임원|대표이사|본점|공기업|유상증자/,
    parent: { href: "/부산법인등기", label: "부산 법인등기" },
  },
  {
    services: ["personal-rehabilitation", "bankruptcy"],
    slug: /회생|파산|면책/,
    parent: { href: "/개인회생파산", label: "개인회생·파산" },
  },
  {
    services: ["ownership-transfer", "real-estate-registration"],
    slug: /^부산(?!.*복대리).*(등기|매수인|부동산|근저당)|부동산등기|증여등기|소유권이전/,
    parent: { href: "/부산부동산등기", label: "부산 부동산등기" },
  },
];

export function resolveSearchIntentParent(slug: string, serviceSlug: string): Parent {
  const rule = RULES.find((r) => r.services.includes(serviceSlug) && r.slug.test(slug));
  if (!rule || rule.parent.href === `/${slug}`) return GUIDES;
  if (rule.parent.href === "/부산상속법무사" && NATIONWIDE_INHERITANCE.test(slug)) {
    return { href: "/상속", label: "상속" };
  }
  return rule.parent;
}
