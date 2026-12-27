import { DISTRICT_INHERITANCE_FACTS } from "@/data/seo/district-inheritance-facts";
import { isRankFrozen } from "@/data/seo/rank-frozen-paths";
import type { SeoLandingFactSheet } from "@/data/seo/seo-landing-fact-sheets";
import { BUSAN_FAMILY_COURT, BUSAN_REGISTRY_OFFICES } from "@/lib/geo/busan-registry";
import { BUSAN_TAX_DESKS } from "@/lib/geo/busan-tax-desks";
import { GU_OFFICE_PHOTOS, REGISTRY_PHOTOS } from "@/lib/geo/busan-office-photos";

/**
 * 구 상속등기 페이지의 사실 정리표 — 결론, '할 일·가는 곳·기한' 표, 관공서 사진, 구별 확인 사항.
 * 검색 결과에 나온 적이 있는 페이지는 예전 화면을 그대로 둔다(isRankFrozen).
 */
export function getDistrictInheritanceSheet(slug: string): SeoLandingFactSheet | undefined {
  const fact = DISTRICT_INHERITANCE_FACTS[slug.normalize("NFC")];
  if (!fact || isRankFrozen(`/${slug}`)) return undefined;
  const office = BUSAN_REGISTRY_OFFICES[fact.registry];
  const registryPhoto = REGISTRY_PHOTOS[fact.registry];
  const guPhoto = fact.photoKey ? GU_OFFICE_PHOTOS[fact.photoKey] : undefined;
  return {
    lead: fact.lead,
    leadFirst: { summary: fact.summary },
    section: {
      id: "district-inheritance-offices",
      title: `${fact.district} 부동산을 상속받았을 때 가는 곳`,
      body: "일마다 맡는 기관이 다릅니다. 위에서부터 차례로 진행하면 같은 서류를 두 번 떼는 일을 줄일 수 있습니다.",
      table: {
        caption: `${fact.district} 부동산 상속, 할 일과 맡는 기관`,
        columns: [
          { key: "task", header: "할 일" },
          { key: "where", header: "가는 곳" },
          { key: "when", header: "기한" },
        ],
        rows: [
          { task: "빚이 많을 때 상속포기·한정승인", where: `${BUSAN_FAMILY_COURT.name}(${BUSAN_FAMILY_COURT.address}). 고인의 마지막 주소가 부산일 때`, when: "상속이 시작된 것을 안 날부터 3개월 안(민법 제1019조 제1항)" },
          { task: "고인 이름의 땅 찾기", where: `안심상속 조회 또는 조상 땅 찾기(${fact.landDesk})`, when: "정해진 기한 없음. 협의서를 쓰기 전에 확인" },
          { task: "상속 취득세 신고·납부", where: BUSAN_TAX_DESKS[fact.district], when: "돌아가신 달의 말일부터 6개월 안(지방세법 제20조 제1항)" },
          { task: "상속등기 신청", where: `${office.name}(${office.address})`, when: "법으로 정한 마감일은 없음. 취득세를 낸 뒤 이어서 신청" },
        ],
        note: "해외에 주소를 둔 상속인이 있으면 취득세 기한은 9개월입니다. 부서 이름은 부산시 담당자 조회 기준, 확인일 2026-12-27.",
      },
      items: fact.points,
      images: [
        ...(guPhoto ? [{ src: guPhoto.src, alt: `${guPhoto.label} — ${fact.district} 부동산의 상속 취득세를 신고하는 곳`, caption: `${guPhoto.label}. 상속 취득세를 신고합니다` }] : []),
        { src: registryPhoto.src, alt: `${registryPhoto.label} — ${fact.district} 부동산의 상속등기를 접수하는 곳`, caption: `${registryPhoto.label}. 상속등기를 접수합니다` },
      ],
      links: [
        { href: "/부산상속등기", label: "부산 상속등기 절차" },
        { href: "/상속등기필요서류", label: "상속등기 필요서류" },
        { href: "/상속등기비용", label: "상속등기 비용" },
      ],
    },
    faqs: fact.faqs,
  };
}
