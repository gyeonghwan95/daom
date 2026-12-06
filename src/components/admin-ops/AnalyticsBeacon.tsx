"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { isAdminAnalyticsExcluded } from "@/lib/admin-ops/analytics-exclude";
import { trackPageView, trackUntrackedContactClick } from "@/lib/admin-ops/track-client";

/** Soft page_view — 실제 탐색 1회당 1건. 프리렌더·숨은 탭·bfcache 복원은 제외. */
export function AnalyticsBeacon() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;
    if (isAdminAnalyticsExcluded()) return;
    let cancelled = false;

    const fire = () => {
      if (cancelled) return;
      trackPageView(pathname);
    };

    const vis = String(document.visibilityState);
    if (vis === "hidden" || vis === "prerender") {
      const onVis = () => {
        if (document.visibilityState === "visible") {
          document.removeEventListener("visibilitychange", onVis);
          fire();
        }
      };
      document.addEventListener("visibilitychange", onVis);
      return () => {
        cancelled = true;
        document.removeEventListener("visibilitychange", onVis);
      };
    }

    fire();
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  // 기록 코드가 없는 전화·카카오톡·톡톡 링크 클릭을 보조로 기록한다.
  // 버블 단계라 버튼 자체 onClick(React)이 먼저 돌고, 같은 클릭은 track-client가 걸러 낸다.
  useEffect(() => {
    if (isAdminAnalyticsExcluded()) return;
    const onClick = (event: MouseEvent) => {
      if (window.location.pathname.startsWith("/admin")) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a[href]");
      if (anchor instanceof HTMLAnchorElement) trackUntrackedContactClick(anchor);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return null;
}
