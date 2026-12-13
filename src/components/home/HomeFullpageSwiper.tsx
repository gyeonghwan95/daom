"use client";

import { Children, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Swiper as SwiperInstance } from "swiper";
import { HomeContinueScrollHint } from "@/components/home/HomeContinueScrollHint";
import { HomeSlideFooter } from "@/components/home/HomeSlideFooter";
import { HomeSwiperProgress } from "@/components/home/HomeSwiperProgress";
import { bindHomeSlideNestedScroll } from "@/lib/home-slide-scroll";
import {
  HOME_FULLPAGE_MEDIA_QUERY,
  HOME_SECTION_IDS,
  setHomeSwiper,
  scrollToHomeSection,
} from "@/lib/home-scroll";

import "swiper/css";

type HomeFullpageSwiperProps = {
  children: ReactNode;
};

/**
 * 홈 섹션 묶음.
 *
 * - 데스크톱(64rem 이상, 동작 줄이기 꺼짐): 한 화면씩 넘기는 풀페이지(Swiper).
 * - 휴대폰·태블릿·동작 줄이기: 일반 스크롤. 긴 섹션이 잘리거나 '아래로 더 보기'가 글을 가리던 문제(2026-12-12 점검)를 없앴다.
 *
 * 정적 HTML은 두 경우 모두 같은 마크업이고, 어느 모드로 보일지는 CSS 미디어 쿼리(HOME_FULLPAGE_MEDIA_QUERY와 같은 조건)가 정한다.
 * 데스크톱에서만 Swiper를 불러와 같은 DOM 위에 붙이므로 섹션이 다시 그려지지 않고, 휴대폰은 Swiper 스크립트를 받지 않는다.
 */
export function HomeFullpageSwiper({ children }: HomeFullpageSwiperProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [swiper, setSwiper] = useState<SwiperInstance | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const slides = useMemo(() => Children.toArray(children), [children]);

  if (process.env.NODE_ENV !== "production" && slides.length !== HOME_SECTION_IDS.length) {
    console.warn(
      `HomeFullpageSwiper: expected ${HOME_SECTION_IDS.length} sections, got ${slides.length}`,
    );
  }

  // 화면 조건이 맞을 때만 Swiper를 붙이고, 조건이 바뀌면(창 크기·동작 줄이기) 떼어 일반 스크롤로 돌린다.
  useEffect(() => {
    const media = window.matchMedia(HOME_FULLPAGE_MEDIA_QUERY);
    let instance: SwiperInstance | null = null;
    let unbindNestedScroll: (() => void) | null = null;
    let generation = 0;

    const teardown = () => {
      generation += 1;
      unbindNestedScroll?.();
      unbindNestedScroll = null;
      if (instance && !instance.destroyed) instance.destroy(true, true);
      instance = null;
      setHomeSwiper(null);
      setSwiper(null);
      setActiveIndex(0);
    };

    const setup = async () => {
      const current = ++generation;
      if (!media.matches || !rootRef.current) return;
      const [{ default: Swiper }, { Keyboard, Mousewheel }] = await Promise.all([
        import("swiper"),
        import("swiper/modules"),
      ]);
      if (current !== generation || !media.matches || !rootRef.current) return;

      instance = new Swiper(rootRef.current, {
        direction: "vertical",
        slidesPerView: 1,
        speed: 750,
        resistanceRatio: 0.85,
        longSwipesRatio: 0.2,
        threshold: 12,
        touchReleaseOnEdges: true,
        modules: [Mousewheel, Keyboard],
        mousewheel: {
          enabled: true,
          forceToAxis: true,
          sensitivity: 1,
          releaseOnEdges: true,
          thresholdDelta: 20,
          thresholdTime: 400,
        },
        keyboard: {
          enabled: true,
          onlyInViewport: true,
        },
        on: {
          slideChange: (s) => setActiveIndex(s.activeIndex ?? 0),
        },
      });
      unbindNestedScroll = bindHomeSlideNestedScroll(instance);
      setHomeSwiper(instance);
      setSwiper(instance);
      setActiveIndex(instance.activeIndex ?? 0);
    };

    const onChange = () => {
      teardown();
      void setup();
    };

    void setup();
    media.addEventListener("change", onChange);
    return () => {
      media.removeEventListener("change", onChange);
      teardown();
    };
  }, []);

  useHomeHeroBodyClass(swiper !== null, activeIndex);

  const lastIndex = slides.length - 1;

  return (
    <>
      {swiper ? <HomeSwiperProgress swiper={swiper} sectionCount={slides.length} /> : null}
      <div ref={rootRef} className="swiper swiper-vertical home-fullpage-swiper">
        <div className="swiper-wrapper">
          {slides.map((slide, index) => {
            const id = HOME_SECTION_IDS[index] ?? `home-section-${index}`;
            return (
              <div key={id} id={id} className="swiper-slide home-fullpage-slide home-section-anchor">
                <div
                  className={`home-fullpage-slide__inner${
                    swiper && index === lastIndex ? " home-fullpage-slide__inner--with-footer" : ""
                  }`}
                >
                  {slide}
                  {/* 풀페이지에서는 사이트 푸터가 가려지므로 마지막 화면에 사업자 정보·약관 링크를 붙인다 */}
                  {swiper && index === lastIndex ? <HomeSlideFooter /> : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {swiper ? (
        <div
          className={`home-slide-nav${activeIndex === 0 ? " home-slide-nav--hero" : ""}${
            activeIndex >= lastIndex ? " home-slide-nav--last" : ""
          }`}
        >
          {activeIndex < lastIndex ? <HomeContinueScrollHint /> : null}
          {activeIndex > 0 ? (
            <button
              type="button"
              className="home-back-to-top"
              onClick={() => scrollToHomeSection("home-hero", 750)}
              aria-label="맨 위 섹션으로 이동"
            >
              <span className="home-back-to-top__icon" aria-hidden>
                ↑
              </span>
            </button>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

/** 첫 화면(영상)이 보이는 동안에는 떠 있는 상담 버튼을 숨긴다(body.home-on-hero). */
function useHomeHeroBodyClass(fullpage: boolean, activeIndex: number) {
  useEffect(() => {
    if (fullpage) {
      document.body.classList.toggle("home-on-hero", activeIndex === 0);
      return () => document.body.classList.remove("home-on-hero");
    }

    const hero = document.getElementById("home-hero");
    if (!hero) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        document.body.classList.toggle(
          "home-on-hero",
          Boolean(entry?.isIntersecting && (entry.intersectionRatio ?? 0) >= 0.4),
        );
      },
      { threshold: [0.4, 0.6] },
    );
    observer.observe(hero);
    return () => {
      observer.disconnect();
      document.body.classList.remove("home-on-hero");
    };
  }, [fullpage, activeIndex]);
}
