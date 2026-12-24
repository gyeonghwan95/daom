"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * 인주 번짐 사진 공개 — 본문 사진이 화면에 들어오는 순간, 한지에 인주가 스미듯 가장자리가 불규칙한 자국
 * (public/images/ink-bleed.svg)이 번져 사진이 드러나고 바랜 색이 마르듯 제 색을 찾는다(1.4초, 한 번).
 *
 * - 처음 화면 안에 이미 있던 사진은 건드리지 않는다(첫 화면 표시·LCP 영향 없음). 아래쪽 사진만 '기다림'으로 두고 들어올 때 번진다.
 * - 사진 틀이 overflow:hidden이라 CSS 스크롤 연동(view())은 틀 기준으로 잡혀 쓸 수 없다 — 그래서 IntersectionObserver.
 * - 다 번지면 마스크를 떼어(data-ink="done") 그리기 부담을 남기지 않는다. 움직임 줄이기·마스크 미지원이면 아무것도 안 한다.
 */

const TARGET = "#main-content :is(figure, picture, .record-zoom) img";
const SKIP = ".readability-hero, .fixed, .case-file, .heir-tree, [data-no-ink], .rail-doc, .outcome-unfold";
const MIN_SIZE = 120;

export function InkReveal() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (typeof CSS === "undefined" || !(CSS.supports("mask-image", "url(x.svg)") || CSS.supports("-webkit-mask-image", "url(x.svg)"))) return;
    let io: IntersectionObserver | null = null;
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

    const setup = () => {
      const vh = window.innerHeight;
      io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            io?.unobserve(entry.target);
            go(entry.target as HTMLImageElement);
          }
        },
        { threshold: 0.18 },
      );
      for (const img of document.querySelectorAll<HTMLImageElement>(TARGET)) {
        if (img.closest(SKIP) || img.dataset.ink) continue;
        const r = img.getBoundingClientRect();
        if (r.width < MIN_SIZE || r.height < MIN_SIZE * 0.6) continue;
        // 이미 화면 안(또는 위)에 있는 사진은 그대로
        if (r.top < vh * 0.92) continue;
        img.dataset.ink = "wait";
        touched.push(img);
        io.observe(img);
      }
    };

    const timer = window.setTimeout(setup, 400);
    return () => {
      window.clearTimeout(timer);
      io?.disconnect();
      touched.forEach((img) => delete img.dataset.ink);
    };
  }, [pathname]);

  return null;
}
