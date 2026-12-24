"use client";

import { useEffect } from "react";

/**
 * 날짜 칸 어디를 눌러도 달력이 열리게(2026-12-25).
 * 브라우저 기본은 오른쪽 작은 달력 아이콘을 눌러야만 열려서, 칸을 눌러도 아무 일이 없는 줄 안다.
 * 마우스 화면에서만 — 휴대폰은 칸을 누르면 원래 날짜 고르기 화면이 뜬다. 키보드로 숫자를 치는 방법은 그대로 남는다.
 */
export function DateFieldOpener() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (!("showPicker" in HTMLInputElement.prototype)) return;

    const onClick = (event: MouseEvent) => {
      const input = event.target;
      if (!(input instanceof HTMLInputElement) || input.type !== "date") return;
      if (input.disabled || input.readOnly) return;
      try {
        input.showPicker();
      } catch {
        /* 이미 열려 있거나 막힌 경우 — 기본 동작에 맡긴다 */
      }
    };

    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return null;
}
