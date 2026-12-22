"use client";

import { useEffect } from "react";

/** 기울기 최대 각도(도) — 종이가 손에 들린 듯한 정도로만 */
const TILT = 4;

/**
 * 실물 서류 질감(2026-12-22) — [data-paper] 요소(사건 정리표·접수증·자격 카드·결과 서류 사진 등) 위에서
 * 마우스 위치를 CSS 변수(--px, --py: 0~1)로 넘겨 금박 반사광이 따라오게 한다. data-paper="tilt"면 종이가 살짝 기운다.
 * 문서에 리스너 하나만 걸고 한 프레임에 한 번만 계산한다. 터치 기기는 CSS가 스크롤에 맞춰 빛을 흘린다.
 * 움직임 줄이기에서는 아무것도 하지 않는다.
 */
export function PaperSheen() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    let last: PointerEvent | null = null;
    let lit: HTMLElement | null = null;

    const release = (el: HTMLElement) => {
      el.classList.remove("is-lit");
      el.style.removeProperty("--rx");
      el.style.removeProperty("--ry");
    };

    const update = () => {
      frame = 0;
      const event = last;
      if (!event) return;
      const target = (event.target as Element | null)?.closest?.("[data-paper]") as HTMLElement | null;
      if (lit && lit !== target) release(lit);
      lit = target;
      if (!target) return;
      const rect = target.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
      const py = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
      target.style.setProperty("--px", px.toFixed(3));
      target.style.setProperty("--py", py.toFixed(3));
      if (target.dataset.paper === "tilt") {
        target.style.setProperty("--rx", `${((0.5 - py) * TILT).toFixed(2)}deg`);
        target.style.setProperty("--ry", `${((px - 0.5) * TILT).toFixed(2)}deg`);
      }
      target.classList.add("is-lit");
    };

    const onMove = (event: PointerEvent) => {
      last = event;
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onLeave = () => {
      if (lit) release(lit);
      lit = null;
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(frame);
      if (lit) release(lit);
    };
  }, []);

  return null;
}
