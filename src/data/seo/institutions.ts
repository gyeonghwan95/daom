import { seoEntity } from "./helpers";
import type { SeoIntentEntity } from "./types";

/**
 * 법원·등기소 키워드 DB
 * 관할 문장은 src/lib/geo/busan-registry.ts(부동산등기)와 src/lib/case-file/kinds.ts(법원 지원)에 맞춘다.
 * 2027-01-01: 중부산·북부산·남부산등기소 관할이 틀려 있었고, 네이버 관련질문이 이 문장이 든 쪽을 인용하고 있었다.
 */
export const seoInstitutions: SeoIntentEntity[] = [
  seoEntity({
    id: "inst-busan-district-court",
    name: "부산지방법원",
    slug: "inst-busan-district-court",
    type: "institution",
    parentRegion: "busan",
    keywords: ["부산지방법원", "부산지방법원 법무사", "센텀 법원"],
    description:
      "부산의 민사·형사 1심을 맡는 법원입니다. 해운대구·남구·수영구·기장군은 동부지원, 서구·북구·사상구·사하구·강서구는 서부지원 관할이며 지급명령·가압류 등 민사 절차와 연계됩니다.",
    relatedServices: ["payment-order", "inheritance-registration", "debt-collection"],
    relatedRegions: ["busan", "haeundae-gu", "centum"],
    searchIntent: "institution-proximity",
    priority: 82,
  }),
  seoEntity({
    id: "inst-busan-registry-office",
    name: "부산지방법원 등기국",
    slug: "inst-busan-registry-office",
    type: "institution",
    parentRegion: "busan",
    keywords: ["부산지방법원 등기국", "연제 등기국", "부산 등기국"],
    description:
      "부산 연제구 법원로에 있는 중앙 등기 접수 기관입니다. 부동산등기는 구·군에 따라 지원·등기소로 나뉘지만, 부산광역시 안의 법인등기(상업등기)는 모두 이곳에서 처리합니다(등기소의 설치와 관할구역에 관한 규칙 제4조 제1항).",
    relatedServices: ["real-estate-registration", "corporate-registration", "inheritance-registration"],
    relatedRegions: ["busan", "yeonje-gu"],
    searchIntent: "institution-proximity",
    priority: 84,
  }),
  seoEntity({
    id: "inst-busan-east-branch-court",
    name: "부산지방법원 동부지원",
    slug: "inst-busan-east-branch-court",
    type: "institution",
    parentRegion: "busan",
    keywords: ["부산지방법원 동부지원", "동부지원 법무사", "해운대 법원"],
    description:
      "해운대·수영·기장 등 동부 지역 관련 일부 민사·형사 사건을 관할합니다.",
    relatedServices: ["payment-order", "debt-collection"],
    relatedRegions: ["busan", "haeundae-gu", "centum"],
    searchIntent: "institution-proximity",
    priority: 80,
  }),
  seoEntity({
    id: "inst-busan-east-registry",
    name: "동부지원 등기과",
    slug: "inst-busan-east-registry",
    type: "institution",
    parentRegion: "busan",
    keywords: ["동부지원 등기과", "부산 동부 등기", "센텀 등기소"],
    description:
      "부산지방법원 동부지원 등기과는 동부권 부동산등기를 접수합니다. 부산에 본점을 둔 회사의 법인등기(상업등기)는 동부지원이 아니라 부산지방법원 등기국이 처리합니다(등기소의 설치와 관할구역에 관한 규칙 제4조 제1항).",
    relatedServices: ["real-estate-registration", "corporate-registration"],
    relatedRegions: ["busan", "haeundae-gu", "centum"],
    searchIntent: "institution-proximity",
    priority: 78,
  }),
  seoEntity({
    id: "inst-busan-rehab-court",
    name: "부산회생법원",
    slug: "inst-busan-rehab-court",
    type: "institution",
    parentRegion: "busan",
    keywords: ["부산회생법원", "회생법원 법무사", "부산 개인회생 법원"],
    description:
      "부산·경남 일대 개인회생·개인파산·법인회생 사건을 관할하는 전문 법원입니다.",
    relatedServices: ["personal-rehabilitation", "bankruptcy"],
    relatedRegions: ["busan", "yeonje-gu"],
    searchIntent: "institution-proximity",
    priority: 86,
  }),
  seoEntity({
    id: "inst-busan-family-court",
    name: "부산가정법원",
    slug: "inst-busan-family-court",
    type: "institution",
    parentRegion: "busan",
    keywords: ["부산가정법원", "가정법원 상속포기", "부산 가정법원 법무사"],
    description:
      "상속포기·한정승인·성년후견 등 가사 사건을 관할하는 법원입니다.",
    relatedServices: ["inheritance-renunciation", "qualified-acceptance", "adult-guardianship"],
    relatedRegions: ["busan", "yeonje-gu"],
    searchIntent: "institution-proximity",
    priority: 84,
  }),
  seoEntity({
    id: "inst-nam-busan-registry",
    name: "남부산등기소",
    slug: "inst-nam-busan-registry",
    type: "institution",
    parentRegion: "busan",
    keywords: ["남부산등기소", "남구 등기소", "수영로 등기소"],
    description:
      "남구·수영구 부동산등기를 접수하는 등기소입니다. 해운대구 부동산은 부산지방법원 동부지원 등기과에 접수합니다.",
    relatedServices: ["real-estate-registration", "ownership-transfer"],
    relatedRegions: ["busan", "nam-gu", "suyeong-gu", "haeundae-gu"],
    searchIntent: "institution-proximity",
    priority: 80,
  }),
  seoEntity({
    id: "inst-buk-busan-registry",
    name: "북부산등기소",
    slug: "inst-buk-busan-registry",
    type: "institution",
    parentRegion: "busan",
    keywords: ["북부산등기소", "북구 등기소", "덕천 등기소"],
    description:
      "북구·사상구 부동산등기를 접수하는 등기소입니다. 금정구는 부산지방법원 등기국, 강서구는 서부지원 등기과에 접수합니다.",
    relatedServices: ["inheritance-registration", "real-estate-registration"],
    relatedRegions: ["busan", "buk-gu", "geumjeong-gu", "gangseo-gu"],
    searchIntent: "institution-proximity",
    priority: 78,
  }),
  seoEntity({
    id: "inst-jung-busan-registry",
    name: "중부산등기소",
    slug: "inst-jung-busan-registry",
    type: "institution",
    parentRegion: "busan",
    keywords: ["중부산등기소", "동래 등기소", "연제 등기"],
    description:
      "중부산등기소 사무는 2021년 부산지방법원 등기국(연제구 법원로 8)으로 통합되어 따로 접수하지 않습니다. 부산의 법인등기는 모두 등기국에서, 부동산등기는 부동산이 있는 구·군의 관할 등기소에서 접수합니다.",
    relatedServices: ["corporate-registration", "director-change", "real-estate-registration"],
    relatedRegions: ["busan", "dongnae-gu", "yeonje-gu"],
    searchIntent: "institution-proximity",
    priority: 78,
  }),
  seoEntity({
    id: "inst-busanjin-registry",
    name: "부산진등기소",
    slug: "inst-busanjin-registry",
    type: "institution",
    parentRegion: "busan",
    keywords: ["부산진등기소", "서면 등기소", "부전동 등기"],
    description:
      "부산진등기소 사무는 2021년 부산지방법원 등기국(연제구 법원로 8)으로 통합되어 따로 접수하지 않습니다. 부산진구·서면 일대 상가·오피스·주택 등기는 등기국에 접수합니다.",
    relatedServices: ["real-estate-registration", "ownership-transfer"],
    relatedRegions: ["busan", "busanjin-gu", "seomyeon"],
    searchIntent: "institution-proximity",
    priority: 82,
  }),
];
