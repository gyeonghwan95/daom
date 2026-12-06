"use client";

import { useEffect, useState } from "react";

/**
 * 대시보드 바로가기 줄(2026-12-06). 화면 위에 붙어 있고, 지금 보고 있는 구역을 표시한다.
 * 대시보드가 길어져 원하는 표까지 스크롤하기 어려웠던 문제를 줄인다.
 */
const SECTIONS = [
  { id: "dash-today", label: "오늘" },
  { id: "dash-30d", label: "30일 성과" },
  { id: "dash-ai", label: "AI·네이버" },
  { id: "dash-trend", label: "시간대·추이" },
  { id: "dash-pages", label: "페이지·유입" },
  { id: "dash-activity", label: "활동" },
  { id: "dash-system", label: "플레이스·시스템" },
] as const;

export function DashboardSectionNav() {
  const [current, setCurrent] = useState<string>(SECTIONS[0].id);

  useEffect(() => {
    const els = SECTIONS.map((s) => document.getElementById(s.id)).filter(
      (el): el is HTMLElement => Boolean(el),
    );
    if (!els.length || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setCurrent(visible[0].target.id);
      },
      { rootMargin: "-20% 0px -70% 0px" },
    );
    for (const el of els) observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <nav className="admin-dash-nav" aria-label="대시보드 바로가기">
      {SECTIONS.map((s) => (
        <a
          key={s.id}
          href={`#${s.id}`}
          className={current === s.id ? "is-active" : undefined}
          aria-current={current === s.id ? "location" : undefined}
          onClick={(e) => {
            const el = document.getElementById(s.id);
            if (!el) return;
            e.preventDefault();
            el.scrollIntoView({ behavior: "smooth", block: "start" });
            history.replaceState(null, "", `#${s.id}`);
            setCurrent(s.id);
          }}
        >
          {s.label}
        </a>
      ))}
    </nav>
  );
}
