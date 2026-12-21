"use client";

import { Children, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Swiper as SwiperInstance } from "swiper";
import { HomeContinueScrollHint } from "@/components/home/HomeContinueScrollHint";
import { HomeSlideFooter } from "@/components/home/HomeSlideFooter";
import { HomeSwiperProgress } from "@/components/home/HomeSwiperProgress";
import { HomeSlideDots } from "@/components/home/HomeSlideDots";
import { bindHomeSlideNestedScroll } from "@/lib/home-slide-scroll";
import { runHeroMorph } from "@/lib/home-hero-morph";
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
  // 한 번이라도 본 화면 — CSS가 그 화면의 [data-animate] 요소를 차례로 드러낸다(globals.css '홈 화면 등장')
  const [seen, setSeen] = useState<ReadonlySet<number>>(() => new Set([0]));
  const slides = useMemo(() => Children.toArray(children), [children]);

  if (process.env.NODE_ENV !== "production" && slides.length !== HOME_SECTION_IDS.length) {
    console.warn(
      `HomeFullpageSwiper: expected ${HOME_SECTION_IDS.length} sections, got ${slides.length}`,
    );
  }

  // 화면 조건이 맞을 때만 Swiper를 붙이고, 조건이 바뀌면(창 크기·동작 줄이기) 떼어 일반 스크롤로 돌린다.
  useEffect(() => {
    const media = window.matchMedia(HOME_FULLPAGE_MEDIA_QUERY);
    const root = rootRef.current;
    let instance: SwiperInstance | null = null;
    let unbindNestedScroll: (() => void) | null = null;
    let stopMorph: (() => void) | null = null;
    let generation = 0;

    const teardown = () => {
      generation += 1;
      stopMorph?.();
      stopMorph = null;
      unbindNestedScroll?.();
      unbindNestedScroll = null;
      if (instance && !instance.destroyed) instance.destroy(true, true);
      instance = null;
      // 창이 좁아지면 Swiper 흔적(클래스)을 모두 떼어 휴대폰과 같은 일반 스크롤로 돌린다
      root?.classList.remove("swiper", "swiper-vertical", "swiper-initialized", "swiper-backface-hidden");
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

      // 데스크톱에서만 Swiper 기본 CSS의 .swiper 규칙을 받도록 여기서 붙인다(휴대폰 HTML에는 없다)
      rootRef.current.classList.add("swiper");
      // 좁은 창(일반 스크롤)에서 내려간 상태로 넓히면 문서 스크롤이 남아 헤더가 밀린다 — 풀페이지는 문서 맨 위에서 시작
      window.scrollTo({ top: 0, behavior: "instant" });
      instance = new Swiper(rootRef.current, {
        wrapperClass: "home-fullpage-wrapper",
        slideClass: "home-fullpage-slide",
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
          // 첫 장면 → 두 번째 화면: 영상 장면이 작아지며 법무사 사진 자리에 내려앉는다(lib/home-hero-morph)
          slideChangeTransitionStart: (s) => {
            // 이어짐 도중 다시 넘기면(되돌아가기 포함) 떠 있던 장면을 바로 치운다
            stopMorph?.();
            stopMorph = null;
            if (s.previousIndex !== 0 || s.activeIndex !== 1 || !rootRef.current) return;
            const [from, to] = [s.slides[0], s.slides[1]];
            if (from && to) stopMorph = runHeroMorph({ root: rootRef.current, from, to, duration: 900 });
          },
          slideChange: (s) => {
            const index = s.activeIndex ?? 0;
            setActiveIndex(index);
            setSeen((prev) => (prev.has(index) ? prev : new Set(prev).add(index)));
          },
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
      {swiper ? <HomeSlideDots activeIndex={activeIndex} /> : null}
      {/*
        Swiper 기본 클래스(swiper·swiper-vertical·swiper-wrapper·swiper-slide)를 정적 HTML에 쓰지 않는다.
        그 클래스에 걸린 Swiper CSS(overflow: hidden, height: 100%, transform, touch-action: pan-x)가 휴대폰에서도
        적용돼 본문에서 손가락으로 스크롤이 안 됐다(2026-12-16). 데스크톱에서만 setup()이 swiper 클래스를 붙이고,
        wrapperClass·slideClass 옵션으로 우리 클래스 이름을 쓰게 한다. 데스크톱 첫 화면 배치는 globals.css가 맡는다.
      */}
      <div ref={rootRef} className="home-fullpage-swiper">
        <div className="home-fullpage-wrapper">
          {slides.map((slide, index) => {
            const id = HOME_SECTION_IDS[index] ?? `home-section-${index}`;
            return (
              <div
                key={id}
                id={id}
                className="home-fullpage-slide home-section-anchor"
                data-seen={swiper && seen.has(index) ? "" : undefined}
                data-active={swiper && index === activeIndex ? "" : undefined}
              >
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
