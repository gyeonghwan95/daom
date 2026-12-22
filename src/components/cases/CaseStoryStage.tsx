"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * 업무사례 이야기의 고정 무대(데스크톱) — 오른쪽 장(章)을 읽어 내려가면 왼쪽 무대의 장면이 그 장으로 바뀐다.
 * 장면·글은 서버에서 만든 HTML이고, 여기서는 지금 읽는 장 번호만 정한다(IntersectionObserver).
 * 휴대폰·태블릿은 무대 대신 장마다 작은 장면이 글 위에 붙는다(CSS). 움직임 줄이기는 전환 효과 없이 바뀐다.
 */
export function CaseStoryStage({
  scenes,
  labels,
  children,
}: {
  scenes: ReactNode[];
  labels: string[];
  children: ReactNode;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const chapters = [...root.querySelectorAll<HTMLElement>("[data-chapter]")];
    const visible = new Map<number, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const index = Number((entry.target as HTMLElement).dataset.chapter);
          if (entry.isIntersecting) visible.set(index, entry.intersectionRatio);
          else visible.delete(index);
        }
        if (visible.size) setActive(Math.min(...visible.keys()));
      },
      // 화면 가운데 띠(위 40%·아래 45%를 뺀 곳)에 들어온 장을 '지금 읽는 장'으로 본다
      { rootMargin: "-40% 0px -45% 0px", threshold: [0, 0.01] },
    );
    chapters.forEach((chapter) => observer.observe(chapter));
    return () => observer.disconnect();
  }, []);

  const goTo = (index: number) => {
    const target = rootRef.current?.querySelector<HTMLElement>(`[data-chapter="${index}"]`);
    if (!target) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  };

  return (
    <div ref={rootRef} className="case-story" data-active={active} style={{ ["--chapters" as string]: labels.length }}>
      <div className="case-story__stage">
        <div className="case-story__frame">
          {scenes.map((scene, index) => (
            <div key={labels[index]} className="case-story__scene" data-on={index === active || undefined} inert={index !== active}>
              {scene}
            </div>
          ))}
        </div>
        <ol className="case-story__nav" aria-label="사례 이야기 순서">
          {labels.map((label, index) => (
            <li key={label}>
              <button
                type="button"
                className="case-story__nav-btn"
                aria-current={index === active ? "step" : undefined}
                onClick={() => goTo(index)}
              >
                <span className="case-story__nav-dot" aria-hidden="true" />
                <span className="case-story__nav-label">{label}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <div className="case-story__chapters">{children}</div>
    </div>
  );
}
