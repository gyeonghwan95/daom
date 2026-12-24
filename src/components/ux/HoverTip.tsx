"use client";

import { useEffect, useRef } from "react";

/** 마우스를 올리고 이만큼 머물러야 뜬다(지나가다 스친 것엔 안 뜸) */
const SHOW_DELAY = 380;
/** 하나가 닫힌 직후 옆 것으로 옮기면 바로 뜬다 */
const WARM_WINDOW = 420;
/** 단추에서 말풍선으로 마우스를 옮기는 사이에 닫히지 않게 */
const HIDE_DELAY = 140;
const GAP = 10;
const EDGE = 8;

const TIP_ID = "hover-tip";

/**
 * 사이트 말풍선(2026-12-25) — 브라우저 기본 회색 말풍선(title) 대신 남색 종이 말풍선.
 * 요소에 data-tip="문구"만 달면 된다. 문서에 리스너 하나만 건다.
 * - 마우스: 0.38초 머물면 위(자리 없으면 아래)에 뜨고, 말풍선 위로 옮겨도 남는다(WCAG 1.4.13).
 * - 키보드: 탭으로 초점이 가면 바로 뜨고, Esc로 닫는다.
 * - 터치: 링크·단추가 아닌 요소(표의 등급 배지 등)는 눌러서 열고, 다른 곳을 누르면 닫힌다.
 * 떠 있는 동안 대상에 aria-describedby를 이어 붙여 화면 읽기에도 같은 문구가 전해진다.
 */
export function HoverTip() {
  const tipRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const tip = tipRef.current;
    const text = textRef.current;
    if (!tip || !text) return;

    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    let current: HTMLElement | null = null;
    let showTimer = 0;
    let hideTimer = 0;
    let lastHidden = 0;
    let dismissed: HTMLElement | null = null;

    const targetOf = (node: EventTarget | null) =>
      (node instanceof Element ? node.closest<HTMLElement>("[data-tip]") : null);

    const place = (target: HTMLElement) => {
      const rect = target.getBoundingClientRect();
      const box = tip.getBoundingClientRect();
      const vw = document.documentElement.clientWidth;
      // 위에 붙은 헤더 밑으로 숨지 않게: 헤더 안의 단추면 헤더 높이를 따지지 않는다
      const header = document.querySelector(".site-header");
      const headerBottom = header && !header.contains(target) ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
      const roomAbove = rect.top - GAP - box.height > Math.max(EDGE, headerBottom);
      const side = roomAbove ? "top" : "bottom";
      const centerX = rect.left + rect.width / 2;
      const left = Math.min(Math.max(EDGE, centerX - box.width / 2), vw - EDGE - box.width);
      const top = side === "top" ? rect.top - GAP - box.height : rect.bottom + GAP;
      tip.dataset.side = side;
      tip.style.setProperty("--tip-left", `${Math.round(left)}px`);
      tip.style.setProperty("--tip-top", `${Math.round(top)}px`);
      tip.style.setProperty("--tip-caret", `${Math.round(Math.min(Math.max(14, centerX - left), box.width - 14))}px`);
    };

    const describe = (target: HTMLElement, on: boolean) => {
      const ids = (target.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean);
      const next = on ? [...new Set([...ids, TIP_ID])] : ids.filter((id) => id !== TIP_ID);
      if (next.length) target.setAttribute("aria-describedby", next.join(" "));
      else target.removeAttribute("aria-describedby");
    };

    const show = (target: HTMLElement) => {
      window.clearTimeout(showTimer);
      window.clearTimeout(hideTimer);
      const label = target.dataset.tip?.trim();
      if (!label || dismissed === target) return;
      if (current && current !== target) describe(current, false);
      current = target;
      text.textContent = label;
      tip.dataset.state = "measure";
      place(target);
      describe(target, true);
      tip.dataset.state = "open";
    };

    const hide = () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(hideTimer);
      if (!current) return;
      describe(current, false);
      current = null;
      lastHidden = performance.now();
      tip.dataset.state = "closed";
    };

    const scheduleShow = (target: HTMLElement) => {
      window.clearTimeout(showTimer);
      window.clearTimeout(hideTimer);
      if (current === target) return;
      const warm = performance.now() - lastHidden < WARM_WINDOW || current !== null;
      showTimer = window.setTimeout(() => show(target), warm ? 0 : SHOW_DELAY);
    };

    const scheduleHide = () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(hide, HIDE_DELAY);
    };

    const onOver = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !finePointer.matches) return;
      if (tip.contains(event.target as Node)) {
        window.clearTimeout(hideTimer);
        return;
      }
      const target = targetOf(event.target);
      if (target) scheduleShow(target);
    };

    const onOut = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const from = tip.contains(event.target as Node) ? tip : targetOf(event.target);
      if (!from) return;
      const to = event.relatedTarget as Node | null;
      if (to && (from.contains(to) || tip.contains(to) || (current && current.contains(to)))) return;
      if (dismissed && dismissed === from) dismissed = null;
      scheduleHide();
    };

    const onFocusIn = (event: FocusEvent) => {
      const target = targetOf(event.target);
      if (!target || target !== event.target) return;
      let visible = true;
      try {
        visible = target.matches(":focus-visible");
      } catch {
        /* 오래된 브라우저 */
      }
      if (visible) show(target);
    };

    const onFocusOut = (event: FocusEvent) => {
      if (current && event.target === current) hide();
      if (dismissed === event.target) dismissed = null;
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !current) return;
      dismissed = current;
      hide();
    };

    const onPointerDown = (event: PointerEvent) => {
      if (tip.contains(event.target as Node)) return;
      const target = targetOf(event.target);
      if (event.pointerType === "mouse") {
        // 누르는 순간엔 말풍선을 치운다(누른 결과를 가리지 않게)
        if (current) hide();
        return;
      }
      // 터치·펜: 링크·단추가 아닌 말풍선 대상만 눌러서 연다
      const interactive = target?.closest("a, button, input, select, textarea, summary, label");
      if (target && !interactive) {
        if (current === target) hide();
        else show(target);
        return;
      }
      if (current) hide();
    };

    const onViewportChange = () => {
      if (current) hide();
    };

    document.addEventListener("pointerover", onOver);
    document.addEventListener("pointerout", onOut);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("scroll", onViewportChange, { passive: true, capture: true });
    window.addEventListener("resize", onViewportChange);

    return () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(hideTimer);
      if (current) describe(current, false);
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointerout", onOut);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("scroll", onViewportChange, { capture: true });
      window.removeEventListener("resize", onViewportChange);
    };
  }, []);

  return (
    <div ref={tipRef} id={TIP_ID} role="tooltip" className="hover-tip" data-state="closed" data-side="top">
      <span ref={textRef} className="hover-tip__text" />
    </div>
  );
}
