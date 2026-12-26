"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { SidebarConsultationPanelFixed } from "@/components/consultation/SidebarConsultationPanelFixed";
import { PageAsk } from "@/components/readability/PageAsk";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { filterAvailableSections } from "@/lib/section-nav/filter-available-sections";
import {
  computeSectionNavFixedLayout,
  getSectionNavRootMargin,
} from "@/lib/section-nav/scroll-spy";
import {
  getMaxHeightAboveFooter,
  isTopFixedVisibleAboveFooter,
} from "@/lib/section-nav/footer-boundary";
import type { SectionNavItem } from "@/lib/section-nav/types";

type SectionNavigatorProps = {
  sections: SectionNavItem[];
};

type NavLayout = {
  left: number;
  width: number;
};

/** 왼쪽 칸(목차·상담 패널)이 보이는 폭 — Tailwind lg와 같다 */
const DESKTOP_QUERY = "(min-width: 64rem)";

function subscribeDesktop(onChange: () => void) {
  const media = window.matchMedia(DESKTOP_QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

const readDesktop = () => window.matchMedia(DESKTOP_QUERY).matches;

export function SectionNavigator({ sections }: SectionNavigatorProps) {
  /*
   * 목차와 상담 패널은 데스크톱에서만 보이고, 원래도 브라우저가 위치를 계산한 뒤에야 나타났다(그 전엔 투명).
   * 그래서 서버 HTML에는 넣지 않고 브라우저에서 데스크톱 폭일 때만 그린다 — 보이는 화면은 같다.
   * 예전에는 색인 페이지 1,553쪽의 본문이 H1보다 먼저 같은 상담 안내 문구로 시작해(휴대폰에선 숨김),
   * 검색 로봇에게 모든 페이지가 같은 글로 시작하는 것처럼 읽혔다(2026-12-13 점검).
   */
  const isDesktop = useSyncExternalStore(subscribeDesktop, readDesktop, () => false);
  const reduced = useReducedMotion();
  const anchorRef = useRef<HTMLDivElement>(null);
  const tocRef = useRef<HTMLElement>(null);
  const [availableSections, setAvailableSections] = useState(sections);
  const [activeId, setActiveId] = useState(sections[0]?.id ?? "");
  const [layout, setLayout] = useState<NavLayout>({ left: 0, width: 0 });
  const [isReady, setIsReady] = useState(false);
  const [tocVisible, setTocVisible] = useState(true);
  const [tocMaxHeight, setTocMaxHeight] = useState<number | undefined>(
    undefined,
  );
  /** 읽기 서류철: 다 읽고 지나간 칸(확인 도장)과 남은 읽기 분 */
  const [readIds, setReadIds] = useState<Set<string>>(() => new Set());
  const [minutesLeft, setMinutesLeft] = useState<number | null>(null);

  const showToc = availableSections.length >= 2;

  useEffect(() => {
    const updateAvailable = () => {
      setAvailableSections(filterAvailableSections(sections));
    };

    updateAvailable();
    const timer = window.setTimeout(updateAvailable, 160);
    return () => window.clearTimeout(timer);
  }, [sections]);

  useEffect(() => {
    const anchor = anchorRef.current;
    if (!anchor) return;

    const syncLayout = () => {
      if (!anchorRef.current) return;

      const next = computeSectionNavFixedLayout(anchorRef.current);
      setLayout(next);
      setIsReady(next.width > 0);
    };

    syncLayout();
    const timer = window.setTimeout(syncLayout, 160);

    window.addEventListener("resize", syncLayout);

    const resizeObserver = new ResizeObserver(syncLayout);
    resizeObserver.observe(anchor);

    const grid = anchor.closest("[data-section-nav-grid]");
    if (grid instanceof HTMLElement) {
      resizeObserver.observe(grid);
    }

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", syncLayout);
      resizeObserver.disconnect();
    };
  }, [availableSections.length]);

  useEffect(() => {
    if (!showToc) return;

    const syncTocFooter = () => {
      const nav = tocRef.current;
      if (!nav) return;

      const top = nav.getBoundingClientRect().top;
      const height = nav.scrollHeight;
      const footerMax = getMaxHeightAboveFooter(top);

      if (footerMax === null) {
        setTocVisible(true);
        setTocMaxHeight(undefined);
        return;
      }

      if (footerMax <= 0) {
        setTocVisible(false);
        setTocMaxHeight(0);
        return;
      }

      setTocVisible(isTopFixedVisibleAboveFooter(top, height));
      setTocMaxHeight(footerMax);
    };

    syncTocFooter();
    const timer = window.setTimeout(syncTocFooter, 160);

    window.addEventListener("scroll", syncTocFooter, { passive: true });
    window.addEventListener("resize", syncTocFooter);

    const footer = document.querySelector("footer");
    const resizeObserver = new ResizeObserver(syncTocFooter);
    if (tocRef.current) {
      resizeObserver.observe(tocRef.current);
    }
    if (footer instanceof HTMLElement) {
      resizeObserver.observe(footer);
    }

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", syncTocFooter);
      window.removeEventListener("resize", syncTocFooter);
      resizeObserver.disconnect();
    };
  }, [showToc, availableSections.length, isReady, isDesktop]);

  // 읽은 칸 표시 — 칸의 아래 끝이 화면 위쪽 1/3을 지나면 다 읽은 것으로 본다. 남은 시간은 남은 칸 글자 수 ÷ 분당 500자
  useEffect(() => {
    if (!showToc || !isDesktop) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const line = window.innerHeight * 0.34;
      const next = new Set<string>();
      let left = 0;
      for (const section of availableSections) {
        const el = document.getElementById(section.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        const chars = (el.textContent ?? "").replace(/\s+/g, "").length;
        if (rect.bottom < line) {
          next.add(section.id);
          continue;
        }
        // 읽는 중인 칸은 남은 비율만큼만 센다
        const remain = rect.top >= line ? 1 : Math.min(1, Math.max(0, (rect.bottom - line) / Math.max(1, rect.height)));
        left += chars * remain;
      }
      setReadIds((prev) => (prev.size === next.size && [...next].every((id) => prev.has(id)) ? prev : next));
      setMinutesLeft(Math.round(left / 500));
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [availableSections, showToc, isDesktop]);

  const scrollToSection = useCallback(
    (id: string) => {
      const element = document.getElementById(id);
      if (!element) return;

      setActiveId(id);
      element.scrollIntoView({
        behavior: reduced ? "auto" : "smooth",
        block: "start",
      });
    },
    [reduced],
  );

  useEffect(() => {
    if (!showToc) return;

    const visibleIds = new Set<string>();
    let observer: IntersectionObserver | null = null;

    const attachObserver = () => {
      observer?.disconnect();

      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            const id = entry.target.id;
            if (!id) return;

            if (entry.isIntersecting) {
              visibleIds.add(id);
            } else {
              visibleIds.delete(id);
            }
          });

          const matched = availableSections.find((section) =>
            visibleIds.has(section.id),
          );
          if (matched) {
            setActiveId(matched.id);
          }
        },
        {
          rootMargin: getSectionNavRootMargin(),
          threshold: 0,
        },
      );

      availableSections.forEach((section) => {
        const element = document.getElementById(section.id);
        if (element) observer?.observe(element);
      });
    };

    attachObserver();
    window.addEventListener("resize", attachObserver);

    return () => {
      window.removeEventListener("resize", attachObserver);
      observer?.disconnect();
    };
  }, [availableSections, showToc]);

  const resolvedActiveId = availableSections.some(
    (section) => section.id === activeId,
  )
    ? activeId
    : (availableSections[0]?.id ?? "");

  const showTocNav = showToc && isReady && tocVisible;

  // 목차가 상자보다 길면(작은 화면) 지금 읽는 칸이 목차 상자 안에 보이도록 목차를 따라 내린다
  useEffect(() => {
    const nav = tocRef.current;
    if (!nav || nav.scrollHeight <= nav.clientHeight + 2) return;
    const current = nav.querySelector<HTMLElement>('[aria-current="true"]');
    if (!current) return;
    const top = current.getBoundingClientRect().top - nav.getBoundingClientRect().top + nav.scrollTop;
    const visibleTop = nav.scrollTop;
    const visibleBottom = visibleTop + nav.clientHeight;
    if (top >= visibleTop + 8 && top + current.offsetHeight <= visibleBottom - 8) return;
    nav.scrollTo({ top: Math.max(0, top - nav.clientHeight * 0.35), behavior: reduced ? "auto" : "smooth" });
  }, [resolvedActiveId, reduced, showTocNav]);

  return (
    <>
      <div
        ref={anchorRef}
        className="hidden h-full min-h-full w-full lg:block"
        aria-hidden
      />

      {isDesktop && showToc ? (
        <nav
          ref={tocRef}
          aria-label="페이지 목차"
          className={`scroll-quiet scroll-fade-y fixed z-30 hidden overflow-y-auto pr-1 transition-opacity duration-[160ms] lg:block ${
            showTocNav ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
          style={{
            top: "calc(var(--header-height) + 1.25rem)",
            left: layout.left,
            width: layout.width,
            maxHeight:
              tocMaxHeight !== undefined
                ? `min(calc(100dvh - var(--header-height) - var(--sidebar-consult-panel-reserve, 21.5rem)), ${Math.max(0, Math.floor(tocMaxHeight))}px)`
                : "calc(100dvh - var(--header-height) - var(--sidebar-consult-panel-reserve, 21.5rem))",
          }}
          aria-hidden={showTocNav ? undefined : true}
        >
          <PageAsk variant="toc" />
          <p className="toc-file__head">
            <span>페이지 목차</span>
            {minutesLeft !== null ? (
              <span className="toc-file__left" aria-live="off">
                {readIds.size === availableSections.length || minutesLeft === 0
                  ? "다 읽으셨습니다"
                  : `남은 읽기 약 ${minutesLeft}분`}
              </span>
            ) : null}
          </p>
          <ul className="toc-file">
            {availableSections.map((section) => {
              const isActive = section.id === resolvedActiveId;
              const isRead = readIds.has(section.id) && !isActive;

              return (
                <li key={section.id}>
                  <button
                    type="button"
                    onClick={() => scrollToSection(section.id)}
                    aria-current={isActive ? "true" : undefined}
                    data-read={isRead || undefined}
                    className="toc-file__tab"
                  >
                    <span className="toc-file__seal" aria-hidden="true" />
                    <span className="toc-file__label">{section.label}</span>
                    {isRead ? <span className="sr-only">(읽음)</span> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}

      {isDesktop ? (
        <SidebarConsultationPanelFixed
          left={layout.left}
          width={layout.width}
          isReady={isReady}
        />
      ) : null}
    </>
  );
}
