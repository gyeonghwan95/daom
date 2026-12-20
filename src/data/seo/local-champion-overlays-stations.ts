import type { PageFaqItem, PageSection } from "@/lib/pageData/types";

/**
 * 기존 얇은 *역법무사 URL 전용 overlay.
 * 신규 station URL 생성 금지(docs/seo/station-seo-before.md).
 * 역 = 접근 동선, Primary Host = 구·동 허브.
 */
type StationOverlay = {
  regionId: string;
  slug: string;
  introParagraphs: string[];
  sections: PageSection[];
  faqs?: PageFaqItem[];
  serviceLinks?: { href: string; label: string }[];
  metaTitle?: string;
  h1?: string;
  metaDescription?: string;
};

const workChoice = {
  href: "/부산법무사",
  label: "부산 전역 업무 선택 안내",
} as const;

const STATION_OVERLAY_SEO: Record<
  string,
  { metaTitle: string; h1: string; metaDescription: string }
> = {
  센텀시티역법무사: {
    metaTitle: "센텀시티역 법무사 | 벡스코 역세권 방문 동선",
    h1: "센텀시티역 법무사, 역세권으로 오실 때 연결할 안내",
    metaDescription:
      "센텀시티역 법무사 상담. 센텀시티역·벡스코 주변 법인설립·임원변경·오피스 등기를 안내합니다. 사무소는 센텀 재송동에 있습니다.",
  },
  서면역법무사: {
    metaTitle: "서면역 법무사 | 1·2호선 환승 접근 동선",
    h1: "서면역 법무사, 환승역에서 서면 상권 등기를 찾을 때",
    metaDescription:
      "서면역 법무사 상담. 1·2호선 환승역 주변 상가·오피스텔 등기와 상속을 다루며, 서류 사진만 보내셔도 먼저 확인해 드립니다. 해운대 센텀 다옴법무사사무소.",
  },
  해운대역법무사: {
    metaTitle: "해운대역 법무사 | 해변 상권 접근 동선",
    h1: "해운대역 법무사, 역에서 중동·우동 안내로 이어갈 때",
    metaDescription:
      "해운대역 법무사 상담. 해운대역·중동 상권 상가·주거 매매와 상속등기를 안내합니다. 사무소는 같은 해운대구 센텀에 있습니다. 해운대 센텀 다옴법무사사무소.",
  },
  광안역법무사: {
    metaTitle: "광안역 법무사 | 수영 해변 접근 동선",
    h1: "광안역 법무사, 역에서 광안리·광안동 안내로 이어갈 때",
    metaDescription:
      "광안역 법무사 상담. 광안리·광안동 생활권 아파트·오피스텔의 전세권·매매·상속 등기를 전화·카카오톡으로 먼저 확인해 드립니다. 해운대 센텀 다옴법무사사무소.",
  },
  사상역법무사: {
    metaTitle: "사상역 법무사 | 서부산 유통 접근 동선",
    h1: "사상역 법무사, 역에서 괘법·사상구 안내로 이어갈 때",
    metaDescription:
      "사상역 법무사 상담. 사상역 주변 상가·공장 등기와 개인회생 서류를 전화·카카오톡으로 먼저 확인해 드립니다. 해운대 센텀 다옴법무사사무소.",
  },
  명지역법무사: {
    metaTitle: "명지역 법무사 | 역 접근 동선",
    h1: "명지역 법무사, 역에서 신도시·강서구 안내로 이어갈 때",
    metaDescription:
      "명지역 법무사 상담. 명지국제신도시·명지역 주변 법인·부동산 등기를 전화·카카오톡으로 먼저 확인해 드립니다. 해운대 센텀 다옴법무사사무소.",
  },
};

function overlay(input: StationOverlay): StationOverlay {
  const head = STATION_OVERLAY_SEO[input.slug];
  return {
    ...input,
    metaTitle: input.metaTitle ?? head?.metaTitle,
    h1: input.h1 ?? head?.h1,
    metaDescription: input.metaDescription ?? head?.metaDescription,
    serviceLinks: input.serviceLinks ?? [
      workChoice,
      { href: "/부산부동산등기", label: "부산 부동산등기" },
    ],
  };
}

export const SEO_LANDING_STATION_OVERLAYS: Record<string, StationOverlay> = {
    "centum-city-station": overlay({
      regionId: "centum-city-station",
      slug: "센텀시티역법무사",
      introParagraphs: [
        "센텀시티역 법무사를 찾으신다면 2호선 센텀시티역·벡스코 주변 법인·오피스 등기부터 이 안내에서 확인해 보세요. 센텀 업무지구의 법인설립·임원변경은 센텀 법무사 안내에 더 자세히 정리했습니다.",
        "역 이름만으로 관할이 바뀌지 않습니다. 법인 본점·부동산 주소를 기준으로 등기소를 확인합니다.",
      ],
      sections: [
        {
          title: "센텀시티역과 센텀 종합 안내의 관계",
          body: "역 검색은 방문·환승 동선이고, 법인설립·임원변경·오피스 등기 실무는 센텀 법무사 안내에서 보시면 됩니다. 재송 주거는 재송동 안내로 이어집니다.",
          links: [
            { href: "/센텀법무사", label: "센텀 법무사" },
            { href: "/재송동법무사", label: "재송동 법무사" },
            { href: "/해운대법무사", label: "해운대 법무사" },
          ],
        },
        {
          title: "해운대 중동·우동과의 구분",
          body: "해운대역·중동 상권은 중동 안내, 마린시티·우동 주거는 우동 안내에 있습니다. 센텀시티역 주변 법인·오피스는 이 안내와 센텀 안내를 함께 보시면 됩니다.",
          links: [
            { href: "/중동법무사", label: "해운대 중동 법무사" },
            { href: "/우동법무사", label: "우동 법무사" },
            { href: "/해운대구부동산등기", label: "해운대구 부동산등기" },
          ],
        },
      ],
      faqs: [
        {
          question: "센텀시티역 법무사와 센텀 법무사는 다른가요?",
          answer:
            "센텀 업무지구의 법인·오피스 등기는 센텀 법무사 안내에 더 자세히 정리했습니다.",
        },
      ],
      serviceLinks: [
        workChoice,
        { href: "/센텀법무사", label: "센텀 법무사" },
        { href: "/센텀법인설립등기", label: "센텀 법인설립등기" },
      ],
    }),
    "seomyeon-station": overlay({
      regionId: "seomyeon-station",
      slug: "서면역법무사",
      introParagraphs: [
        "서면역 법무사를 찾으신다면 1·2호선 서면역 주변 상가·오피스 등기부터 이 안내에서 확인해 보세요. 서면 상권 전체는 서면 법무사 안내에 더 자세히 정리했습니다.",
        "부전동·전포동 주소는 각 동 안내, 부산진구 전체는 부산진구 안내를 보시면 됩니다.",
      ],
      sections: [
        {
          title: "서면역과 서면 종합 안내의 관계",
          body: "환승역 검색은 접근 동선이고, 상가·오피스 매매·권리금 구분은 서면 안내에서 보시면 됩니다. 부전 지번만 확정되면 부전동 안내로 이어갑니다.",
          links: [
            { href: "/서면법무사", label: "서면 법무사" },
            { href: "/부전동법무사", label: "부전동 법무사" },
            { href: "/전포동법무사", label: "전포동 법무사" },
          ],
        },
        {
          title: "부산진구 부동산등기와의 연결",
          body: "잔금일·근저당 말소 등기 실무는 부산진구 부동산등기 안내와 서면 안내를 함께 보시면 됩니다.",
          links: [
            { href: "/부산진구부동산등기", label: "부산진구 부동산등기" },
            { href: "/부산진구법무사", label: "부산진구 법무사" },
          ],
        },
      ],
      faqs: [
        {
          question: "서면역 법무사와 서면 법무사는 다른가요?",
          answer:
            "역은 환승·접근 검색이고, 서면 상권 등기 본문은 서면 법무사 안내입니다. 관할은 주소 지번 기준입니다.",
        },
      ],
      serviceLinks: [
        workChoice,
        { href: "/서면법무사", label: "서면 법무사" },
        { href: "/부산진구부동산등기", label: "부산진구 부동산등기" },
      ],
    }),
    "haeundae-station": overlay({
      regionId: "haeundae-station",
      slug: "해운대역법무사",
      introParagraphs: [
        "해운대역 법무사를 찾으신다면 해운대역·중동 상권 주변 상가·주거 등기부터 이 안내에서 확인해 보세요. 중동 생활권은 중동 법무사 안내, 해운대구 전체는 해운대 안내에 더 자세히 정리했습니다.",
        "센텀 법인 등기는 센텀 안내에, 우동·마린시티 주거는 우동 안내에 자세히 정리했습니다.",
      ],
      sections: [
        {
          title: "해운대역과 중동·해운대 안내",
          body: "해운대역 앞 상가·오피스텔 등기는 중동 안내, 해운대구 전체 업무는 해운대 안내를 보시면 됩니다.",
          links: [
            { href: "/중동법무사", label: "해운대 중동 법무사" },
            { href: "/해운대법무사", label: "해운대 법무사" },
            { href: "/해운대구부동산등기", label: "해운대구 부동산등기" },
          ],
        },
        {
          title: "센텀·우동과의 구분",
          body: "센텀시티역·법인 오피스는 센텀 안내, 마린시티·우동 주거는 우동 안내입니다.",
          links: [
            { href: "/센텀법무사", label: "센텀 법무사" },
            { href: "/우동법무사", label: "우동 법무사" },
          ],
        },
      ],
      faqs: [
        {
          question: "해운대역·중동 부동산등기는 어디에 신청하나요?",
          answer:
            "해운대역 주변 중동·우동 부동산은 해운대구라 부산지방법원 동부지원 등기과(해운대구 재반로112번길 20)에 신청합니다. 사무소는 같은 해운대구 센텀동로 200에 있어 동해선 재송역·센텀역에서 걸어서 5분이며, 방문은 예약 후 오시면 됩니다.",
        },
      ],
      serviceLinks: [
        workChoice,
        { href: "/중동법무사", label: "해운대 중동 법무사" },
        { href: "/해운대구부동산등기", label: "해운대구 부동산등기" },
      ],
    }),
    "gwangan-station": overlay({
      regionId: "gwangan-station",
      slug: "광안역법무사",
      introParagraphs: [
        "광안역 법무사를 찾으신다면 광안역 주변 전세·매매 등기부터 이 안내에서 확인해 보세요. 해변 상가·전세권은 광안리 안내, 광안동 실거주 주택은 광안동 안내에 더 자세히 정리했습니다.",
        "민락 오피스텔은 민락동 안내, 수영구 전체는 수영구 안내로 이어갑니다.",
      ],
      sections: [
        {
          title: "광안역과 광안리·광안동 안내",
          body: "해변 상가·전세권은 광안리 안내, 광안1~3동 실거주 주택의 매매·상속은 광안동 안내를 함께 보시면 됩니다.",
          links: [
            { href: "/광안리법무사", label: "광안리 법무사" },
            { href: "/광안동법무사", label: "광안동 법무사" },
            { href: "/수영구부동산등기", label: "수영구 부동산등기" },
          ],
        },
        {
          title: "전세만 급할 때",
          body: "전세권 설정·말소·보증금 이슈는 광안리·전세권 안내와 수영구 안내를 이어서 보시면 됩니다.",
          links: [
            { href: "/부산전세권설정등기", label: "전세권설정등기" },
            { href: "/수영구법무사", label: "수영구 법무사" },
          ],
        },
      ],
      faqs: [
        {
          question: "광안역 법무사와 광안리 법무사는 다른가요?",
          answer:
            "역은 접근 검색이고, 해변·전세권 본문은 광안리 안내입니다. 행정동 실거주는 광안동 안내를 보시면 됩니다.",
        },
      ],
      serviceLinks: [
        workChoice,
        { href: "/광안리법무사", label: "광안리 법무사" },
        { href: "/수영구부동산등기", label: "수영구 부동산등기" },
      ],
    }),
    "sasang-station": overlay({
      regionId: "sasang-station",
      slug: "사상역법무사",
      introParagraphs: [
        "사상역 법무사를 찾으신다면 사상역·서부산 유통단지 주변 상가·공장 등기와 회생 상담부터 이 안내에서 확인해 보세요. 괘법동 상가·공장은 사상 법무사 안내, 사상구 전체 업무는 사상구 안내에 더 자세히 정리했습니다.",
        "주례 주거는 주례동 안내, 개인회생만 급하면 사상구 개인회생·부산 개인회생 안내로 이어갑니다.",
      ],
      sections: [
        {
          title: "사상역과 사상·사상구 안내",
          body: "사상역 인근 공장·상가·근저당 등기는 사상 안내, 상속·회생은 사상구 안내를 보시면 됩니다.",
          links: [
            { href: "/사상법무사", label: "사상 법무사" },
            { href: "/사상구법무사", label: "사상구 법무사" },
            { href: "/사상구부동산등기", label: "사상구 부동산등기" },
          ],
        },
        {
          title: "회생·상속과의 연결",
          body: "빚 문제로 상담하신다면 사상구 개인회생·상속포기 안내를 이어서 보세요.",
          links: [
            { href: "/사상구개인회생", label: "사상구 개인회생" },
            { href: "/사상구상속포기", label: "사상구 상속포기" },
            { href: "/부산개인회생", label: "부산 개인회생" },
          ],
        },
      ],
      faqs: [
        {
          question: "사상역 주변 공장·상가 등기는 어디에 신청하나요?",
          answer:
            "괘법동·감전동 등 사상구 부동산은 북부산등기소(북구 사상로583번길 14) 관할입니다. 공장·상가는 공장저당이나 임차인 현황이 얽힌 경우가 많아 등기부부터 확인하고, 사상구에 본점이 있는 법인의 변경등기는 부산지방법원 등기국에 냅니다.",
        },
      ],
      serviceLinks: [
        workChoice,
        { href: "/사상법무사", label: "사상 법무사" },
        { href: "/사상구부동산등기", label: "사상구 부동산등기" },
      ],
    }),
    "myeongji-station": overlay({
      regionId: "myeongji-station",
      slug: "명지역법무사",
      introParagraphs: [
        "명지역 법무사를 찾으신다면 명지역 주변 신도시·법인·부동산 등기부터 이 안내에서 확인해 보세요. 신도시 법인 업무는 명지 법무사 안내, 기존 명지동 주택·토지는 명지동 안내에 더 자세히 정리했습니다.",
        "에코델타 입주 기업은 에코델타 법인등기 안내, 강서구 전체는 강서구 안내로 이어갑니다.",
      ],
      sections: [
        {
          title: "명지역과 명지·명지동 안내",
          body: "신도시·법인·신축은 명지 안내, 기존 명지동 주택·토지는 명지동 안내를 함께 보시면 됩니다.",
          links: [
            { href: "/명지법무사", label: "명지 법무사" },
            { href: "/명지동법무사", label: "명지동 법무사" },
            { href: "/강서구부동산등기", label: "강서구 부동산등기" },
          ],
        },
        {
          title: "에코델타·강서구와의 연결",
          body: "에코델타 설립·본점이전은 에코델타 법인등기 안내, 녹산·대저는 강서구 안내를 보시면 됩니다.",
          links: [
            { href: "/에코델타시티법인등기", label: "에코델타시티 법인등기" },
            { href: "/강서구법무사", label: "강서구 법무사" },
          ],
        },
      ],
      faqs: [
        {
          question: "명지역 법무사와 명지 법무사는 다른가요?",
          answer:
            "역은 접근 검색이고, 신도시·법인 본문은 명지 법무사 안내입니다. 기존 명지동 지번은 명지동 안내를 보시면 됩니다.",
        },
      ],
      serviceLinks: [
        workChoice,
        { href: "/명지법무사", label: "명지 법무사" },
        { href: "/강서구부동산등기", label: "강서구 부동산등기" },
      ],
    }),
  };
