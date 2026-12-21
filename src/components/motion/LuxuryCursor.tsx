"use client";

import { useEffect, useRef } from "react";

/**
 * 데스크톱 커서 장식 — 원래 마우스 화살표는 그대로 두고, 금색 마름모 테두리가 부드럽게 뒤따른다.
 *
 * - 누를 수 있는 곳: 마름모가 커지며 4분의 1 바퀴 돈다. 끌 수 있는 곳(활동 무대·후기 원통)·크게 볼 수 있는 사진은
 *   짧은 안내("끌기"·"크게 보기")가 옆에 붙는다. 글 입력칸에서는 사라져 글자 커서를 가리지 않는다.
 * - 주요 상담 버튼(.hero-scene__cta, [data-magnetic])은 커서 쪽으로 몇 픽셀 끌려온다.
 * - 마우스·움직임 허용·고대비 아님일 때만 켠다(손가락·펜·움직임 줄이기·고대비면 아무것도 하지 않는다).
 * - 상태는 React 상태가 아니라 data 속성으로 바꿔 다시 그리기를 일으키지 않고, 움직일 때만 requestAnimationFrame을 돈다.
 */
const QUERY =
  "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)";

type CursorState = "" | "link" | "drag" | "view" | "text" | "none";

/** 가장 안쪽에서 처음 맞는 규칙이 이긴다(후기 원통 안의 링크는 '끌기'가 아니라 '누름') */
const RULES: ReadonlyArray<readonly [string, CursorState, string?]> = [
  ["[data-cursor]", ""],
  [
    'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="button"]):not([type="submit"]):not([type="reset"]), textarea, select, [contenteditable="true"]',
    "text",
  ],
  ["iframe, video[controls], .record-zoom--card", "none"],
  [".record-zoom", "view", "크게 보기"],
  ['a[href], button, summary, label[for], [role="button"], [role="tab"], [role="link"], [role="option"]', "link"],
  [".activity-orbit.is-ready", "drag", "끌어서 돌리기"],
  [".review-ring.is-ring .review-ring__stage", "drag", "끌기"],
];

const MAGNETIC = ".hero-scene__cta, [data-magnetic]";
const MAGNET_PULL = 0.22;
const MAGNET_MAX = 7;

function resolve(target: Element | null): { state: CursorState; label: string } {
  for (let el: Element | null = target; el && el !== document.body; el = el.parentElement) {
    for (const [selector, state, label] of RULES) {
      if (!el.matches(selector)) continue;
      if (selector === "[data-cursor]") {
        const value = el.getAttribute("data-cursor") as CursorState;
        return { state: value, label: el.getAttribute("data-cursor-label") ?? "" };
      }
      return { state, label: label ?? "" };
    }
  }
  return { state: "", label: "" };
}

export function LuxuryCursor() {
  const rootRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const media = window.matchMedia(QUERY);
    const root = rootRef.current;
    const labelEl = labelRef.current;
    if (!root || !labelEl) return;

    let x = 0;
    let y = 0;
    let tx = 0;
    let ty = 0;
    let frame = 0;
    let last = 0;
    let shown = false;
    let magnet: HTMLElement | null = null;
    let detach: (() => void) | null = null;

    const paint = () => {
      root.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
    };

    const tick = (now: number) => {
      // 화면 주사율과 관계없이 같은 속도로 따라오게(60Hz 기준 한 칸에 20%)
      const dt = last ? Math.min(64, now - last) : 16.7;
      last = now;
      const k = 1 - Math.pow(0.8, dt / 16.7);
      x += (tx - x) * k;
      y += (ty - y) * k;
      paint();
      if (Math.abs(tx - x) + Math.abs(ty - y) > 0.15) {
        frame = requestAnimationFrame(tick);
      } else {
        x = tx;
        y = ty;
        paint();
        frame = 0;
        last = 0;
      }
    };

    const releaseMagnet = () => {
      if (!magnet) return;
      magnet.style.translate = "";
      magnet.removeAttribute("data-magnet-active");
      magnet = null;
    };

    const setState = (state: CursorState, label: string) => {
      if (root.dataset.state !== state) root.dataset.state = state;
      if (labelEl.textContent !== label) labelEl.textContent = label;
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      tx = event.clientX;
      ty = event.clientY;
      if (!shown) {
        shown = true;
        x = tx;
        y = ty;
        paint();
        root.dataset.visible = "";
      }
      if (!frame) frame = requestAnimationFrame(tick);
      if (magnet) {
        const rect = magnet.getBoundingClientRect();
        const dx = Math.max(-MAGNET_MAX, Math.min(MAGNET_MAX, (tx - (rect.left + rect.width / 2)) * MAGNET_PULL));
        const dy = Math.max(-MAGNET_MAX, Math.min(MAGNET_MAX, (ty - (rect.top + rect.height / 2)) * MAGNET_PULL));
        magnet.style.translate = `${dx.toFixed(1)}px ${dy.toFixed(1)}px`;
      }
    };

    const onOver = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const target = event.target instanceof Element ? event.target : null;
      const { state, label } = resolve(target);
      setState(state, label);
      const nextMagnet = target?.closest<HTMLElement>(MAGNETIC) ?? null;
      if (nextMagnet !== magnet) {
        releaseMagnet();
        if (nextMagnet) {
          magnet = nextMagnet;
          magnet.setAttribute("data-magnet-active", "");
        }
      }
    };

    const onDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse") root.dataset.pressed = "";
    };
    const onUp = () => {
      delete root.dataset.pressed;
    };
    const onLeave = () => {
      shown = false;
      delete root.dataset.visible;
      releaseMagnet();
    };

    const attach = () => {
      if (detach || !media.matches) return;
      document.addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("pointerover", onOver, { passive: true });
      document.addEventListener("pointerdown", onDown, { passive: true });
      document.addEventListener("pointerup", onUp, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
      window.addEventListener("blur", onLeave);
      root.dataset.on = "";
      detach = () => {
        document.removeEventListener("pointermove", onMove);
        document.removeEventListener("pointerover", onOver);
        document.removeEventListener("pointerdown", onDown);
        document.removeEventListener("pointerup", onUp);
        document.documentElement.removeEventListener("pointerleave", onLeave);
        window.removeEventListener("blur", onLeave);
        cancelAnimationFrame(frame);
        frame = 0;
        onLeave();
        delete root.dataset.on;
        detach = null;
      };
    };

    const onChange = () => {
      if (media.matches) attach();
      else detach?.();
    };

    attach();
    media.addEventListener("change", onChange);
    return () => {
      media.removeEventListener("change", onChange);
      detach?.();
    };
  }, []);

  return (
    <div ref={rootRef} className="lux-cursor" aria-hidden="true">
      <span className="lux-cursor__ring" />
      <span ref={labelRef} className="lux-cursor__label" />
    </div>
  );
}
