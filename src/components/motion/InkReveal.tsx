"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * 인주 번짐 사진 공개 — 본문 사진이 화면에 들어오는 순간, 한지에 인주가 스미듯 가장자리가 불규칙한 자국
 * (public/images/ink-bleed.svg)이 번져 사진이 드러나고 바랜 색이 마르듯 제 색을 찾는다(1.4초, 한 번).
 *
 * - 스크롤을 시작하기 전에는 아무 사진도 가리지 않는다(2026-12-31). 예전에는 화면 아래 사진을 모두 '기다림'으로 가려 두어,
 *   스크롤하지 않고 한 장으로 찍는 화면(검색엔진·AI의 페이지 캡처)에서 실제 서류·인물 사진이 빈 상자로 찍혔다.
 * - 스크롤이 시작되면 곧 들어올 사진(화면 아래 60% 안)만 '기다림'으로 바꾸고, 들어올 때 번진다. 이미 보이는 사진은 건드리지 않는다.
 * - 사진 틀이 overflow:hidden이라 CSS 스크롤 연동(view())은 틀 기준으로 잡혀 쓸 수 없다 — 그래서 IntersectionObserver.
 * - 다 번지면 마스크를 떼어(data-ink="done") 그리기 부담을 남기지 않는다. 움직임 줄이기·마스크 미지원이면 아무것도 안 한다.
 */

const TARGET = "#main-content :is(figure, picture, .record-zoom) img";
const SKIP = ".readability-hero, .fixed, .case-file, .heir-tree, [data-no-ink], .rail-doc, .outcome-unfold";
const MIN_SIZE = 120;
/** 화면 아래로 이만큼 안에 든 사진만 미리 가린다 */
const NEAR_MARGIN = "0px 0px 60% 0px";

export function InkReveal() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (typeof CSS === "undefined" || !(CSS.supports("mask-image", "url(x.svg)") || CSS.supports("-webkit-mask-image", "url(x.svg)"))) return;
    let near: IntersectionObserver | null = null;
    let enter: IntersectionObserver | null = null;
    const touched: HTMLImageElement[] = [];

    const go = (img: HTMLImageElement) => {
      const run = () => {
        img.dataset.ink = "go";
        img.addEventListener(
          "animationend",
          () => {
            img.dataset.ink = "done";
          },
          { once: true },
        );
      };
      if (img.complete && img.naturalWidth > 0) run();
      else img.addEventListener("load", run, { once: true });
    };

    const start = () => {
      enter = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            enter?.unobserve(entry.target);
            go(entry.target as HTMLImageElement);
          }
        },
        { threshold: 0.18 },
      );
      near = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            near?.unobserve(entry.target);
            const img = entry.target as HTMLImageElement;
            const r = entry.boundingClientRect;
            // 이미 화면 안(또는 위)에 있는 사진과 작은 그림은 그대로 둔다
            if (r.top < window.innerHeight * 0.92) continue;
            if (r.width < MIN_SIZE || r.height < MIN_SIZE * 0.6) continue;
            img.dataset.ink = "wait";
            touched.push(img);
            enter?.observe(img);
          }
        },
        { rootMargin: NEAR_MARGIN },
      );
      for (const img of document.querySelectorAll<HTMLImageElement>(TARGET)) {
        if (img.closest(SKIP) || img.dataset.ink) continue;
        near.observe(img);
      }
    };

    window.addEventListener("scroll", start, { once: true, passive: true });
    return () => {
      window.removeEventListener("scroll", start);
      near?.disconnect();
      enter?.disconnect();
      touched.forEach((img) => delete img.dataset.ink);
    };
  }, [pathname]);

  return null;
}
