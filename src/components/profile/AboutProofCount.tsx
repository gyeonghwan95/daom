"use client";

import { useEffect } from "react";

/**
 * 소개 첫 화면 숫자 띠(.about-proof) — 화면에 들어오면 숫자가 0부터 빠르게 올라가 제자리에 멈춘다.
 * 서버 HTML의 숫자를 그대로 쓰고(글자 뒤 "건"·"회" 같은 단위는 그대로), 움직임 줄이기면 아무것도 하지 않는다.
 */
export function AboutProofCount() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const list = document.querySelector<HTMLElement>(".about-proof");
    if (!list) return;
    const items = [...list.querySelectorAll<HTMLElement>(".about-proof__item strong")]
      .map((el) => {
        const match = (el.textContent ?? "").match(/^(\d[\d,]*)(.*)$/);
        return match ? { el, to: Number(match[1].replace(/,/g, "")), suffix: match[2], text: el.textContent ?? "" } : null;
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item && item.to > 0));
    if (!items.length) return;

    let raf = 0;
    const run = () => {
      const start = performance.now();
      list.classList.add("is-counting");
      const step = (now: number) => {
        let done = true;
        items.forEach((item, index) => {
          const t = Math.min(1, Math.max(0, (now - start - index * 90) / 1300));
          if (t < 1) done = false;
          const eased = t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
          item.el.textContent = `${Math.round(item.to * eased).toLocaleString("ko-KR")}${item.suffix}`;
        });
        if (done) {
          items.forEach((item) => (item.el.textContent = item.text));
          list.classList.remove("is-counting");
          list.classList.add("is-counted");
          return;
        }
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        io.disconnect();
        run();
      },
      { threshold: 0.4 },
    );
    io.observe(list);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      items.forEach((item) => (item.el.textContent = item.text));
    };
  }, []);

  return null;
}
