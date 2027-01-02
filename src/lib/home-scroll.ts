import type { Swiper as SwiperInstance } from "swiper";

/**
 * 홈 화면 순서. page.tsx의 HomeFullpageSwiper 자식 순서와 반드시 같아야 한다.
 * 2026-12-20: 16화면 → 12화면으로 압축(언론+대외활동, 사례+칼럼, 자주 묻는 질문+준비자료, 상담+협업을 한 화면씩).
 * 2026-12-25: 실제 사례를 세 번째로 올렸다(누가 맡나 → 어떻게 진행했나 → 어떤 업무·후기).
 * 2027-01-01: 맡기는 순서·접수할 곳·비용을 세 번째로 올렸다. 사무소를 찾는 분의 첫 질문인데 사례·업무 링크 목록 뒤(H1에서 5,646자)에 있었다.
 */
export const HOME_SECTIONS = [
  { id: "home-hero", label: "처음" },
  { id: "home-trust", label: "안윤정 법무사" },
  { id: "home-busan-guide", label: "맡기는 순서·비용" },
  { id: "home-cases", label: "사례·칼럼" },
  { id: "home-services", label: "업무·후기" },
  { id: "home-media", label: "언론·대외활동" },
  { id: "home-lawyer-eeat", label: "자격·위촉" },
  { id: "home-youtube", label: "영상" },
  { id: "home-popular-searches", label: "바로 찾는 안내" },
  { id: "home-faq", label: "자주 묻는 질문" },
  { id: "home-place-guide", label: "오시는 길" },
  { id: "home-contact", label: "상담 문의" },
] as const;

export const HOME_SECTION_IDS = HOME_SECTIONS.map((section) => section.id) as unknown as readonly (typeof HOME_SECTIONS)[number]["id"][];

export type HomeSectionId = (typeof HOME_SECTION_IDS)[number];

/**
 * 홈을 한 화면씩 넘기는(풀페이지) 조건. globals.css의 홈 풀페이지 규칙과 반드시 같은 조건이어야 한다
 * (CSS가 첫 화면을 그리고, 이 조건이 맞을 때만 Swiper를 붙인다). 그 밖에는 일반 스크롤.
 */
export const HOME_FULLPAGE_MEDIA_QUERY =
  "(min-width: 64rem) and (prefers-reduced-motion: no-preference)";

let homeSwiper: SwiperInstance | null = null;

export function setHomeSwiper(swiper: SwiperInstance | null): void {
  homeSwiper = swiper;
}

export function getHomeSwiper(): SwiperInstance | null {
  return homeSwiper;
}

export function scrollToHomeSection(
  id: HomeSectionId | string,
  speed = 750,
): void {
  const index = HOME_SECTION_IDS.indexOf(id as HomeSectionId);

  if (homeSwiper && index >= 0) {
    homeSwiper.slideTo(index, speed);
    return;
  }

  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

export function scrollToNextHomeSection(speed = 750): void {
  if (homeSwiper) {
    homeSwiper.slideNext(speed);
    return;
  }

  scrollToHomeSection("home-trust", speed);
}
