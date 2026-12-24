"use client";

import { useEffect, useRef } from "react";

/**
 * 데스크톱 커서(2026-12-24 개편) — 기본 화살표를 숨기고 사무소 커서 하나만 보인다.
 *
 * - 점(.lux-cursor__point): 금빛 마름모 점이 마우스 위치를 지연 없이 그대로 따른다(실제 누르는 자리 = 점 한가운데).
 * - 고리(.lux-cursor__trail): 가는 금색 마름모 테두리가 부드럽게 뒤따른다.
 *   작은 단추·링크 위에서는 고리가 그 단추 모양(알약·원·둥근 사각형)으로 바뀌어 바깥을 감싸고(마우스 쪽으로 몇 px만 따라옴),
 *   카드처럼 큰 곳·여러 줄 링크에서는 4분의 1 바퀴 돌며 조금 커진다. 끌 수 있는 곳(활동 무대·후기 원통)에는 좌우 화살표,
 *   크게 볼 수 있는 사진에는 "+"와 짧은 안내가 붙는다. 누르면 점 자리에서 인주처럼 금빛 고리가 번진다.
 * - 기본 커서로 돌아가는 곳: 글 입력칸(글자 커서), 영상·지도 같은 끼워 넣은 화면, 대화상자·팝오버가 열렸을 때,
 *   페이지 전환 중(CSS 쪽). 그때 이 커서는 사라진다.
 * - 마우스·움직임 허용·고대비 아님일 때만 켠다(손가락·펜·움직임 줄이기·고대비면 아무것도 하지 않고 기본 커서 그대로).
 *   기본 커서는 html[data-lux-cursor]가 붙어 있을 때만 숨기므로, 스크립트가 안 돌면 평소 커서가 남는다.
 * - 상태는 React 상태가 아니라 data 속성으로 바꿔 다시 그리기를 일으키지 않고, 고리가 움직일 때만 requestAnimationFrame을 돈다.
 */
const QUERY =
  "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)";

type CursorState = "" | "link" | "drag" | "view" | "disabled" | "text" | "none";

/** 가장 안쪽에서 처음 맞는 규칙이 이긴다(후기 원통 안의 링크는 '끌기'가 아니라 '누름') */
const RULES: ReadonlyArray<readonly [string, CursorState, string?]> = [
  ["[data-cursor]", ""],
  [
    'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="button"]):not([type="submit"]):not([type="reset"]), textarea, [contenteditable="true"]',
    "text",
  ],
  ["iframe, video[controls], .record-zoom--card", "none"],
  [".record-zoom", "view", "크게 보기"],
  [':disabled, [aria-disabled="true"]', "disabled"],
  [
    'a[href], button, select, summary, label[for], label:has(> input), [role="button"], [role="tab"], [role="link"], [role="option"], [role="switch"], [role="checkbox"], [role="radio"]',
    "link",
  ],
  [".activity-orbit.is-ready", "drag", "끌어서 돌리기"],
  [".review-ring.is-ring .review-ring__stage", "drag", "끌기"],
];

const MAGNETIC = ".hero-scene__cta, [data-magnetic]";
const MAGNET_PULL = 0.22;
const MAGNET_MAX = 7;

function resolve(target: Element | null): { state: CursorState; label: string; el: Element | null } {
  for (let el: Element | null = target; el && el !== document.body; el = el.parentElement) {
    for (const [selector, state, label] of RULES) {
      if (!el.matches(selector)) continue;
      if (selector === "[data-cursor]") {
        const value = el.getAttribute("data-cursor") as CursorState;
        return { state: value, label: el.getAttribute("data-cursor-label") ?? "", el };
      }
      return { state, label: label ?? "", el };
    }
  }
  return { state: "", label: "", el: null };
}

/** 고리가 감쌀 수 있는 단추·링크 크기 한도 — 카드처럼 큰 곳은 감싸면 화면 전체가 테두리처럼 보여 작은 마름모로 둔다 */
const SNAP_MAX_W = 440;
const SNAP_MAX_H = 110;
/** 감쌀 때 단추 바깥으로 띄우는 여백(px) */
const SNAP_PAD_X = 7;
const SNAP_PAD_Y = 5;
/** 감싼 고리가 마우스 쪽으로 따라 움직이는 비율·한도 — 단추에 붙어 있되 살아 있는 느낌만 */
const SNAP_PULL = 0.1;
const SNAP_MAX = 5;

type Snap = { el: HTMLElement; w: number; h: number; r: number };

/** 한 줄짜리 작은 단추·링크면 감쌀 모양(크기·모서리)을 돌려준다 */
function snapShape(el: Element | null): Snap | null {
  if (!(el instanceof HTMLElement)) return null;
  const rects = el.getClientRects();
  if (rects.length !== 1) return null; // 여러 줄로 감긴 글자 링크
  const rect = rects[0];
  if (rect.width < 12 || rect.height < 12 || rect.width > SNAP_MAX_W || rect.height > SNAP_MAX_H) return null;
  const w = rect.width + SNAP_PAD_X * 2;
  const h = rect.height + SNAP_PAD_Y * 2;
  const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
  const r = Math.min(h / 2, Math.max(7, radius + Math.min(SNAP_PAD_X, SNAP_PAD_Y)));
  return { el, w, h, r };
}

export function LuxuryCursor() {
  const rootRef = useRef<HTMLDivElement>(null);
  const pointRef = useRef<HTMLSpanElement>(null);
  const trailRef = useRef<HTMLSpanElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const inkRef = useRef<HTMLSpanElement>(null);
  const ringRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const media = window.matchMedia(QUERY);
    const root = rootRef.current;
    const point = pointRef.current;
    const trail = trailRef.current;
    const labelEl = labelRef.current;
    const ink = inkRef.current;
    const ring = ringRef.current;
    if (!root || !point || !trail || !labelEl || !ink || !ring) return;
    const html = document.documentElement;

    let x = 0;
    let y = 0;
    let tx = 0;
    let ty = 0;
    let frame = 0;
    let last = 0;
    let shown = false;
    let magnet: HTMLElement | null = null;
    let snap: Snap | null = null;
    let detach: (() => void) | null = null;

    const paintTrail = () => {
      trail.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
    };
    const paintPoint = () => {
      point.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
    };

    const tick = (now: number) => {
      // 화면 주사율과 관계없이 같은 속도로 따라오게(60Hz 기준 한 칸에 24%)
      const dt = last ? Math.min(64, now - last) : 16.7;
      last = now;
      // 감싼 단추가 있으면 고리는 단추 가운데(마우스 쪽으로 살짝)로, 아니면 마우스 자리로
      let gx = tx;
      let gy = ty;
      if (snap) {
        if (!snap.el.isConnected) {
          releaseSnap();
        } else {
          const rect = snap.el.getBoundingClientRect();
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          gx = cx + Math.max(-SNAP_MAX, Math.min(SNAP_MAX, (tx - cx) * SNAP_PULL));
          gy = cy + Math.max(-SNAP_MAX, Math.min(SNAP_MAX, (ty - cy) * SNAP_PULL));
        }
      }
      const k = 1 - Math.pow(snap ? 0.7 : 0.76, dt / 16.7);
      x += (gx - x) * k;
      y += (gy - y) * k;
      paintTrail();
      if (Math.abs(gx - x) + Math.abs(gy - y) > 0.15) {
        frame = requestAnimationFrame(tick);
      } else {
        x = gx;
        y = gy;
        paintTrail();
        frame = 0;
        last = 0;
      }
    };

    const releaseSnap = () => {
      if (!snap) return;
      snap = null;
      delete root.dataset.snap;
    };

    const applySnap = (next: Snap | null) => {
      if (!next) {
        releaseSnap();
        return;
      }
      snap = next;
      root.style.setProperty("--snap-w", `${next.w.toFixed(1)}px`);
      root.style.setProperty("--snap-h", `${next.h.toFixed(1)}px`);
      root.style.setProperty("--snap-r", `${next.r.toFixed(1)}px`);
      root.dataset.snap = "";
      if (!frame) frame = requestAnimationFrame(tick);
    };

    // 스크롤하면 감싼 단추가 움직이니 고리도 따라간다
    const onScroll = () => {
      if (snap && !frame) frame = requestAnimationFrame(tick);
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
      // 점은 이벤트 자리에 바로 — 숨긴 기본 커서 대신이라 늦으면 안 된다
      paintPoint();
      if (!shown) {
        shown = true;
        x = tx;
        y = ty;
        paintTrail();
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
      const { state, label, el } = resolve(target);
      setState(state, label);
      const nextSnap = state === "link" ? snapShape(el) : null;
      if (nextSnap?.el !== snap?.el || !nextSnap) applySnap(nextSnap);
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
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      root.dataset.pressed = "";
      const state = root.dataset.state;
      if (state === "text" || state === "none" || state === "disabled") return;
      if (snap) {
        // 감싼 단추를 누르면 테에서 금빛 고리가 바깥으로 한 번 퍼진다(단추 위에 무늬를 겹치지 않게)
        ring.animate(
          [
            { boxShadow: "0 0 0 0 rgb(216 184 120 / 0.55), 0 0 0.85rem rgb(216 184 120 / 0.3)" },
            { boxShadow: "0 0 0 12px rgb(216 184 120 / 0), 0 0 0.85rem rgb(216 184 120 / 0.3)" },
          ],
          { duration: 560, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
        );
        return;
      }
      // 누른 자리에서 인주처럼 번지는 금빛 고리(같은 요소를 다시 틀어 쌓이지 않게)
      ink.getAnimations().forEach((animation) => animation.cancel());
      ink.animate(
        [
          { opacity: 0.85, transform: "rotate(45deg) scale(0.4)" },
          { opacity: 0, transform: "rotate(45deg) scale(2.6)" },
        ],
        { duration: 620, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
      );
    };
    const onUp = () => {
      delete root.dataset.pressed;
    };
    const onLeave = () => {
      shown = false;
      delete root.dataset.visible;
      delete root.dataset.pressed;
      releaseMagnet();
      releaseSnap();
    };
    const onOut = (event: PointerEvent) => {
      // 창 밖으로 나가면(relatedTarget 없음) 커서를 거둔다 — 다시 들어오면 첫 움직임에서 바로 그 자리에 뜬다
      if (event.pointerType === "mouse" && !event.relatedTarget) onLeave();
    };

    const attach = () => {
      if (detach || !media.matches) return;
      document.addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("pointerover", onOver, { passive: true });
      document.addEventListener("pointerdown", onDown, { passive: true });
      document.addEventListener("pointerup", onUp, { passive: true });
      document.addEventListener("pointerout", onOut, { passive: true });
      html.addEventListener("pointerleave", onLeave);
      window.addEventListener("blur", onLeave);
      window.addEventListener("scroll", onScroll, { passive: true, capture: true });
      root.dataset.on = "";
      html.setAttribute("data-lux-cursor", "");
      detach = () => {
        document.removeEventListener("pointermove", onMove);
        document.removeEventListener("pointerover", onOver);
        document.removeEventListener("pointerdown", onDown);
        document.removeEventListener("pointerup", onUp);
        document.removeEventListener("pointerout", onOut);
        html.removeEventListener("pointerleave", onLeave);
        window.removeEventListener("blur", onLeave);
        window.removeEventListener("scroll", onScroll, { capture: true });
        cancelAnimationFrame(frame);
        frame = 0;
        onLeave();
        delete root.dataset.on;
        html.removeAttribute("data-lux-cursor");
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
      <span ref={trailRef} className="lux-cursor__trail">
        <span ref={ringRef} className="lux-cursor__ring" />
        <span className="lux-cursor__arrows">
          <span className="lux-cursor__arrow lux-cursor__arrow--l" />
          <span className="lux-cursor__arrow lux-cursor__arrow--r" />
        </span>
        <span className="lux-cursor__plus" />
        <span ref={labelRef} className="lux-cursor__label" />
      </span>
      <span ref={pointRef} className="lux-cursor__point">
        <span ref={inkRef} className="lux-cursor__ink" />
        <span className="lux-cursor__dot" />
      </span>
    </div>
  );
}
