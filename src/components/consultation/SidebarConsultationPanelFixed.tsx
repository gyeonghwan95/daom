"use client";

import { useEffect, useRef, useState } from "react";
import { SidebarConsultationPanel } from "@/components/consultation/SidebarConsultationPanel";
import { computeBottomFixedAboveFooter, FOOTER_UI_GAP_PX } from "@/lib/section-nav/footer-boundary";

type SidebarConsultationPanelFixedProps = {
  left: number;
  width: number;
  isReady: boolean;
};

export function SidebarConsultationPanelFixed({
  left,
  width,
  isReady,
}: SidebarConsultationPanelFixedProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState(() =>
    computeBottomFixedAboveFooter(0),
  );

  useEffect(() => {
    const sync = () => {
      const panelHeight = panelRef.current?.getBoundingClientRect().height ?? 0;
      const next = computeBottomFixedAboveFooter(panelHeight);
      setLayout(next);
      // 왼쪽 페이지 목차는 이 값만큼 아래를 비워 둔다. 고정값(21.5rem)이 실제 패널(약 600px)보다 작아
      // 1440×900 화면에서 상담 패널이 목차 아래쪽 항목을 덮었다(2026-11-15 화면 점검).
      if (panelHeight > 0 && next.visible) {
        const headerRaw = parseFloat(
          getComputedStyle(document.documentElement).getPropertyValue("--header-height"),
        );
        const header = Number.isFinite(headerRaw) ? headerRaw : 80;
        // 목차 top은 헤더 + 1.25rem. 예약 높이는 그 바닥이 패널 위에 머물도록 맞춘다.
        const tocTop = header + 20;
        const panelTop = window.innerHeight - next.bottom - panelHeight;
        const gap = 16;
        const tocHeight = Math.max(0, panelTop - tocTop - gap);
        const reserve = Math.max(
          24,
          Math.ceil(window.innerHeight - header - tocHeight),
        );
        document.documentElement.style.setProperty(
          "--sidebar-consult-panel-reserve",
          `${reserve}px`,
        );
      } else {
        document.documentElement.style.setProperty("--sidebar-consult-panel-reserve", "1.5rem");
      }
    };

    sync();
    const timer = window.setTimeout(sync, 160);

    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);

    const footer = document.querySelector("footer");
    const resizeObserver = new ResizeObserver(sync);
    if (panelRef.current) {
      resizeObserver.observe(panelRef.current);
    }
    if (footer instanceof HTMLElement) {
      resizeObserver.observe(footer);
    }

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
      resizeObserver.disconnect();
      document.documentElement.style.removeProperty("--sidebar-consult-panel-reserve");
    };
  }, []);

  const show = isReady && layout.visible;
  // 숨길 때(바닥글이 올라온 때)는 높이 한도를 줄이지 않는다. 줄이면 패널 높이가 0이 되고, 높이 0은 '보임·맨 아래'로
  // 판정돼 다시 나타났다 숨었다를 되풀이했다 — 바닥글 위에 반쯤 비친 패널이 약관·지역 링크를 덮었다(2026-12-24 점검).
  const capBottom = layout.visible ? layout.bottom : FOOTER_UI_GAP_PX;

  // 왼쪽 고정 상담 패널이 있는 화면에서는 오른쪽 아래 플로팅 상담 버튼을 숨겨 같은 진입점이 둘 보이지 않게 한다
  useEffect(() => {
    if (!isReady) return;
    document.body.classList.add("has-sidebar-consult");
    return () => document.body.classList.remove("has-sidebar-consult");
  }, [isReady]);

  return (
    <div
      ref={panelRef}
      className={`scroll-quiet fixed z-30 hidden transition-opacity duration-[160ms] lg:block ${
        show ? "opacity-100" : "pointer-events-none opacity-0"
      }`}
      style={{
        bottom: layout.bottom,
        left,
        width,
        // 짧은 창에서도 헤더 아래 목차(약 13rem)를 남기고, 패널 안에서는 스크롤한다.
        maxHeight: `min(calc(100dvh - ${capBottom}px - var(--header-height, 80px) - 12px), calc(100dvh - var(--header-height, 80px) - 13rem))`,
        overflowY: "auto",
        overscrollBehavior: "contain",
      }}
      aria-hidden={show ? undefined : true}
    >
      <SidebarConsultationPanel />
    </div>
  );
}
