"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type ScrollTableProps = {
  children: ReactNode;
  /** 바깥 틀 클래스(테두리·둥근 모서리·여백) */
  className?: string;
  /** 표가 넘칠 때 화면 낭독기·키보드용 이름 */
  label?: string;
};

/**
 * 휴대폰에서 화면보다 넓은 표를 담는 틀.
 * 실제로 넘칠 때만 오른쪽 끝을 흐리게 하고 "옆으로 밀면" 안내를 보이며, 키보드(Tab→화살표)로도 밀 수 있게 한다.
 */
export function ScrollTable({ children, className, label }: ScrollTableProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [overflow, setOverflow] = useState(false);
  const [atEnd, setAtEnd] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const scrollable = el.scrollWidth > el.clientWidth + 4;
      setOverflow(scrollable);
      setAtEnd(!scrollable || el.scrollLeft + el.clientWidth >= el.scrollWidth - 4);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    el.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", update);
    };
  }, []);

  return (
    <div className="scroll-table-block">
      <div
        ref={ref}
        className={`scroll-table${className ? ` ${className}` : ""}`}
        data-overflow={overflow ? "" : undefined}
        data-at-end={atEnd ? "" : undefined}
        tabIndex={overflow ? 0 : undefined}
        role={overflow ? "region" : undefined}
        aria-label={overflow ? (label ?? "옆으로 밀어 볼 수 있는 표") : undefined}
      >
        {children}
      </div>
      {overflow ? (
        <p className="scroll-table__hint" aria-hidden="true">
          <svg
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M6 7 3 10l3 3M14 7l3 3-3 3M3 10h14" />
          </svg>
          표를 옆으로 밀면 나머지 칸이 보입니다
        </p>
      ) : null}
    </div>
  );
}
