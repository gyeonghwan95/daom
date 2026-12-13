import type { Swiper as SwiperInstance } from "swiper";

export const HOME_SECTION_IDS = [
  "home-hero",
  "home-trust",
  "home-cases",
  "home-services",
  "home-busan-guide",
  "home-resources",
  "home-press",
  "home-activities",
  "home-lawyer-eeat",
  "home-popular-searches",
  "home-youtube",
  "home-insights",
  "home-faq",
  "home-place-guide",
  "home-contact",
  "home-b2b",
] as const;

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
