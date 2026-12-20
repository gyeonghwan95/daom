"use client";

import { useEffect, useRef } from "react";

type CountUpProps = {
  /** 최종 숫자. 정적 HTML·검색엔진에는 이 값이 그대로 나간다 */
  value: number;
  className?: string;
  durationMs?: number;
};

/**
 * 화면에 들어올 때 0에서 value까지 올라가는 숫자. 동작 줄이기 설정이면 움직이지 않는다.
 * 움직이는 숫자는 aria-hidden으로 두고 낭독기에는 최종 값만 읽힌다.
 */
export function CountUp({ value, className, durationMs = 1100 }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || value <= 1) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    let started = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting || started) return;
        started = true;
        observer.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const progress = Math.min(1, (now - start) / durationMs);
          const eased = 1 - Math.pow(1 - progress, 3);
          el.textContent = String(Math.round(value * eased));
          if (progress < 1) frame = requestAnimationFrame(tick);
        };
        el.textContent = "0";
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.6 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      el.textContent = String(value);
    };
  }, [value, durationMs]);

  return (
    <>
      <span ref={ref} className={className} aria-hidden="true">
        {value}
      </span>
      <span className="sr-only">{value}</span>
    </>
  );
}
