"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { SidebarConsultationPanelFixed } from "@/components/consultation/SidebarConsultationPanelFixed";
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
          className={`fixed z-30 hidden overflow-y-auto pr-1 transition-opacity duration-200 lg:block ${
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
          <p className="mb-3 text-xs font-semibold tracking-wide text-navy-light/80">
            페이지 목차
          </p>
          <ul className="space-y-1 border-l border-beige-dark/90">
            {availableSections.map((section) => {
              const isActive = section.id === resolvedActiveId;

              return (
                <li key={section.id}>
                  <button
                    type="button"
                    onClick={() => scrollToSection(section.id)}
                    aria-current={isActive ? "true" : undefined}
                    className={`block w-full border-l-2 py-1.5 pl-3 text-left text-[13px] leading-snug transition-colors duration-300 ${
                      isActive
                        ? "border-navy font-semibold text-navy"
                        : "border-transparent text-navy/70 hover:border-navy/25 hover:text-navy"
                    }`}
                  >
                    {section.label}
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
