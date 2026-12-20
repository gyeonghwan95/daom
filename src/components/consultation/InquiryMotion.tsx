"use client";

import { useEffect, useRef } from "react";

/**
 * 문의 보내기·접수 완료 순간의 움직임(CSS만 — 자바스크립트 없이 재생, 움직임 줄이기면 멈춘 완료 표시).
 * - SendPlane: 보내는 동안 버튼 안에서 종이비행기가 앞으로 날아갔다 돌아온다.
 * - SuccessBurst: 종이비행기가 날아가 사라진 자리에 원과 체크가 그려지고 금빛 물결·불꽃이 한 번 퍼진다.
 *   긴 양식이 짧은 완료 화면으로 바뀌면 휴대폰에서는 완료 화면이 화면 위로 지나가 버리므로,
 *   보이지 않는 자리에 나타나면 완료 화면 머리로 바로 옮긴다(애니메이션을 처음부터 보게 즉시 이동).
 */
export function SendPlane() {
  return (
    <span className="send-plane" aria-hidden="true">
      <svg viewBox="0 0 24 24" focusable="false">
        <path d="M3 11.4 20.6 4l-5.3 16.2-4.1-6.3L3 11.4Z" />
        <path d="m11.2 13.9 9.4-9.9" />
      </svg>
    </span>
  );
}

const SPARKS = [0, 45, 90, 135, 180, 225, 270, 315];

export function SuccessBurst({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const burst = ref.current;
    if (!burst) return;
    const rect = burst.getBoundingClientRect();
    // 대화상자 안에서는 머리글이 가리지 않는다
    const inDialog = Boolean(burst.closest("dialog, [role=\"dialog\"]"));
    const header = inDialog ? 0 : Math.max(0, document.querySelector(".site-header")?.getBoundingClientRect().bottom ?? 80);
    if (rect.top >= header && rect.bottom <= window.innerHeight) return;
    const host = burst.closest<HTMLElement>("[role=\"status\"]") ?? burst;
    if (!host.style.scrollMarginTop) host.style.scrollMarginTop = `${header + 12}px`;
    host.scrollIntoView({ block: "start", behavior: "instant" });
  }, []);

  return (
    <div ref={ref} className={`success-burst ${className}`.trim()} aria-hidden="true">
      <span className="success-burst__ring" />
      <span className="success-burst__ring success-burst__ring--late" />
      {SPARKS.map((angle) => (
        <span key={angle} className="success-burst__spark" style={{ ["--a" as string]: `${angle}deg` }} />
      ))}
      <svg className="success-burst__mark" viewBox="0 0 64 64" focusable="false">
        <circle className="success-burst__disc" cx="32" cy="32" r="27" />
        <circle className="success-burst__circle" cx="32" cy="32" r="27" pathLength={1} />
        <path className="success-burst__check" d="M20.5 33.5 28.5 41.5 44 25" pathLength={1} />
      </svg>
      <svg className="success-burst__plane" viewBox="0 0 24 24" focusable="false">
        <path d="M3 11.4 20.6 4l-5.3 16.2-4.1-6.3L3 11.4Z" />
        <path d="m11.2 13.9 9.4-9.9" />
      </svg>
    </div>
  );
}
