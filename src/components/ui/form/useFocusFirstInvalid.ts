"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

/**
 * 제출했는데 막혔을 때 첫 오류 칸(없으면 폼 알림)으로 화면과 초점을 옮긴다.
 * 휴대폰에서 버튼만 눌리고 아무 일도 없는 것처럼 보이는 상황을 막는다.
 *
 * const [formRef, focusFirstInvalid] = useFocusFirstInvalid<HTMLFormElement>();
 * ...검사 실패 뒤 setErrors(next); focusFirstInvalid();
 */
export function useFocusFirstInvalid<T extends HTMLElement>(): [
  RefObject<T | null>,
  () => void,
] {
  const ref = useRef<T>(null);
  const [request, setRequest] = useState(0);

  useEffect(() => {
    if (request === 0) return;
    const root = ref.current;
    if (!root) return;
    const target =
      root.querySelector<HTMLElement>('[aria-invalid="true"]') ??
      root.querySelector<HTMLElement>("[data-form-alert]");
    if (!target) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // 초점을 먼저 옮기고 스크롤한다(사파리는 부드러운 스크롤 중에 focus를 부르면 스크롤을 멈춘다)
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
  }, [request]);

  const focusFirstInvalid = useCallback(() => setRequest((n) => n + 1), []);
  return [ref, focusFirstInvalid];
}
