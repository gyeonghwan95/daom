"use client";

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { REVEAL_EVENT, reducedMotion } from "@/lib/readability/body-dom";

const FOLD_KEY = "daom-case-story-folded";
const HOLD_ENDS = ["wheel", "touchstart", "pointerdown", "keydown"] as const;

function readFolded(): boolean {
  try {
    return window.localStorage.getItem(FOLD_KEY) === "1";
  } catch {
    return false;
  }
}

function saveFolded(folded: boolean) {
  try {
    if (folded) window.localStorage.setItem(FOLD_KEY, "1");
    else window.localStorage.removeItem(FOLD_KEY);
  } catch {
    // 저장이 막힌 브라우저에서는 이 페이지에서만 접힌다
  }
}

/**
 * 사건 안내 넘겨보기(2026-12-25) — 배경부터 결과까지를 한 칸에 담아 옆으로 넘긴다.
 *
 * - 단계 단추, 이전·다음, 손가락으로 밀기(브라우저 기본 가로 스크롤 + 스냅)로 넘긴다. 칸 높이는 보고 있는 단계에 맞춘다.
 * - 보고 싶지 않으면 접는다. 접은 상태는 이 기기에서 다른 사례에도 이어지고, 단계를 누르면 그 단계부터 다시 펼쳐진다.
 * - 글은 모두 서버 HTML에 있고 숨기지 않는다 — 페이지 내 찾기·Tab 이동·주소(#case-outcome)·밑줄 눈금으로도 그 단계가 열린다.
 * - 스크립트가 없으면 옆으로 미는 칸으로 남고, 인쇄에서는 모든 단계가 차례로 찍힌다(CSS).
 */
export function CaseStoryStage({ labels, children }: { labels: string[]; children: ReactNode }) {
  const viewId = useId();
  const rootRef = useRef<HTMLElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [folded, setFolded] = useState(false);
  const last = labels.length - 1;

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 저장해 둔 접힘은 화면이 준비된 뒤에만 안다
    if (readFolded()) setFolded(true);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const view = viewRef.current;
    if (!root || !view) return;
    const panels = [...view.querySelectorAll<HTMLElement>("[data-chapter]")];
    let frame = 0;
    let shown = 0;

    /** 두 단계 사이를 미는 동안에는 높이도 그 사이 값으로 — 끝나고 덜컥 바뀌지 않게 */
    const sync = () => {
      frame = 0;
      const width = view.clientWidth;
      if (!width) return;
      const at = Math.min(panels.length - 1, Math.max(0, view.scrollLeft / width));
      const from = Math.floor(at);
      const near = panels[from].offsetHeight;
      const next = panels[from + 1]?.offsetHeight ?? near;
      view.style.height = `${Math.ceil(near + (next - near) * (at - from))}px`;
      if (view.scrollTop) view.scrollTop = 0;
      const index = Math.round(at);
      if (index === shown) return;
      panels[shown].removeAttribute("data-on");
      panels[index].setAttribute("data-on", "");
      shown = index;
      setActive(index);
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(sync);
    };

    /** 칸 안의 글로 이동하기 전에 그 단계를 바로 연다(이어지는 이동이 맞는 자리를 잡게) */
    const open = (el: Element | null) => {
      const index = panels.findIndex((panel) => panel.contains(el));
      if (index < 0) return false;
      flushSync(() => setFolded(false));
      view.scrollTo({ left: index * view.clientWidth, behavior: "instant" });
      sync();
      return true;
    };

    /** 주소로 들어온 직후에는 브라우저의 자체 이동이 겹쳐 밀린다 — 잠깐 자리를 지키고, 독자가 움직이면 바로 놓는다 */
    let holdFrame = 0;
    const release = () => {
      window.cancelAnimationFrame(holdFrame);
      HOLD_ENDS.forEach((type) => window.removeEventListener(type, release));
    };
    const hold = () => {
      release();
      HOLD_ENDS.forEach((type) => window.addEventListener(type, release, { passive: true }));
      const until = performance.now() + 1500;
      const margin = parseFloat(getComputedStyle(root).scrollMarginTop) || 0;
      const keep = () => {
        if (Math.abs(root.getBoundingClientRect().top - margin) > 2) root.scrollIntoView({ block: "start", behavior: "instant" });
        if (performance.now() < until) holdFrame = window.requestAnimationFrame(keep);
        else release();
      };
      keep();
    };

    const onReveal = (event: Event) => open(event.target as Element);
    const onHash = () => {
      let id = window.location.hash.slice(1);
      try {
        id = decodeURIComponent(id);
      } catch {
        // 잘못된 주소 글자는 그대로 찾는다
      }
      const target = id ? document.getElementById(id) : null;
      if (target && open(target)) hold();
    };

    sync();
    root.setAttribute("data-ready", "");
    onHash();
    let width = view.clientWidth;
    const observer = new ResizeObserver(() => {
      // 화면을 돌리거나 폭이 바뀌면 보던 단계를 그대로 지킨다
      if (view.clientWidth && view.clientWidth !== width) {
        width = view.clientWidth;
        view.scrollTo({ left: shown * width, behavior: "instant" });
      }
      schedule();
    });
    observer.observe(view);
    panels.forEach((panel) => observer.observe(panel));
    view.addEventListener("scroll", schedule, { passive: true });
    root.addEventListener(REVEAL_EVENT, onReveal);
    window.addEventListener("hashchange", onHash);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      release();
      observer.disconnect();
      view.removeEventListener("scroll", schedule);
      root.removeEventListener(REVEAL_EVENT, onReveal);
      window.removeEventListener("hashchange", onHash);
    };
  }, []);

  const goTo = useCallback((index: number) => {
    const root = rootRef.current;
    const view = viewRef.current;
    if (!root || !view) return;
    const wasFolded = root.hasAttribute("data-folded");
    if (wasFolded) {
      flushSync(() => setFolded(false));
      saveFolded(false);
    }
    const still = wasFolded || reducedMotion();
    view.scrollTo({ left: index * view.clientWidth, behavior: still ? "instant" : "smooth" });
    // 긴 단계를 끝까지 읽고 넘기면 다음 단계의 첫 줄부터 보이게
    const header = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
    if (root.getBoundingClientRect().top < header - 8) {
      root.scrollIntoView({ block: "start", behavior: reducedMotion() ? "instant" : "smooth" });
    }
  }, []);

  const toggle = () => {
    saveFolded(!folded);
    setFolded(!folded);
  };

  return (
    <section
      ref={rootRef}
      id="case-story"
      className="case-story section-anchor scroll-mt-[calc(var(--header-height)+1rem)]"
      aria-labelledby={`${viewId}-title`}
      data-folded={folded || undefined}
    >
      <div className="case-story__head">
        <h2 id={`${viewId}-title`} className="section-heading">
          사건 안내
        </h2>
        <button type="button" className="case-story__fold" aria-expanded={!folded} aria-controls={viewId} onClick={toggle}>
          {folded ? "펼쳐 보기" : "접어 두기"}
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="m4 10 4-4 4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
      <ol className="case-story__nav" aria-label="사건 안내 단계">
        {labels.map((label, index) => (
          <li key={label}>
            <button
              type="button"
              className="case-story__nav-btn"
              data-past={index < active || undefined}
              aria-current={!folded && index === active ? "step" : undefined}
              onClick={() => goTo(index)}
            >
              <span className="case-story__nav-dot" aria-hidden="true" />
              <span className="case-story__nav-label">{label}</span>
            </button>
          </li>
        ))}
      </ol>
      <div ref={viewRef} id={viewId} className="case-story__view">
        {children}
      </div>
      <div className="case-story__foot">
        <button type="button" className="case-story__move" disabled={active === 0} onClick={() => goTo(active - 1)}>
          <span aria-hidden="true">←</span> 이전
        </button>
        <p className="case-story__count" aria-live="polite">
          <span className="sr-only">{labels[active]}, </span>
          {active + 1} / {labels.length}
        </p>
        <button
          type="button"
          className="case-story__move case-story__move--next"
          disabled={active === last}
          onClick={() => goTo(active + 1)}
        >
          {active === last ? "마지막 단계" : `다음: ${labels[active + 1]}`} {active === last ? null : <span aria-hidden="true">→</span>}
        </button>
      </div>
    </section>
  );
}
