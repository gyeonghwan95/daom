"use client";

import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { isDesktopNavFlyoutActive } from "@/components/layout/nav-flyout-hover";

type DesktopNavFlyoutProps = {
  open: boolean;
  panelId: string;
  ariaLabel: string;
  /** 트리거 요소 — 패널 콘텐츠를 이 메뉴 아래 중심으로 맞춤 */
  triggerRef: React.RefObject<HTMLElement | null>;
  onMouseEnter?: () => void;
  children: ReactNode;
  /** 메가메뉴처럼 넓은 콘텐츠 */
  wide?: boolean;
  /** 일반 드롭다운 최대 너비(px) */
  maxWidth?: number;
};

/** 넓은 메뉴도 본문 폭(헤더 안쪽)보다 넓어지지 않게 */
const WIDE_MAX = 1240;

/**
 * 뷰포트 전체 너비 드롭다운(globals.css .nav-flyout).
 * 배경은 화면 전체, 내부 목록은 트리거 메뉴 아래를 중심으로 배치(화면 밖으로 넘치면 clamp).
 * 처음 열 때는 위에서 아래로 펼쳐지고 열이 차례로 올라온다. 다른 메뉴에서 옮겨 오면(data-switch) 펼침 없이 내용만 바뀐다.
 * 패널 위쪽 금빛 꼭지(--caret-x)가 지금 연 메뉴를 가리킨다.
 */
export function DesktopNavFlyout({
  open,
  panelId,
  ariaLabel,
  triggerRef,
  onMouseEnter,
  children,
  wide = false,
  maxWidth: maxWidthProp = 640,
}: DesktopNavFlyoutProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [contentStyle, setContentStyle] = useState<{
    left: number;
    width: number;
    caret: number;
  } | null>(null);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger || typeof window === "undefined") return;

    const rect = trigger.getBoundingClientRect();
    const viewport = document.documentElement.clientWidth || window.innerWidth;
    const edge = viewport < 768 ? 12 : 24;
    const center = rect.left + rect.width / 2;

    const maxWidth = Math.min(wide ? WIDE_MAX : maxWidthProp, viewport - edge * 2);
    const width = Math.max(260, maxWidth);
    // 넓은 메뉴는 화면 가운데, 일반 메뉴는 트리거 아래 가운데
    const idealLeft = wide ? (viewport - width) / 2 : center - width / 2;
    const left = Math.min(Math.max(edge, idealLeft), viewport - width - edge);

    setContentStyle({ left, width, caret: center });
  }, [triggerRef, wide, maxWidthProp]);

  useLayoutEffect(() => {
    if (!open) return;
    // 다른 드롭다운이 아직 열려 있으면(메뉴 사이 이동) 펼침 효과를 건너뛴다 — 그 드롭다운은 이 뒤 effect에서 닫힌다
    if (panelRef.current) panelRef.current.dataset.switch = isDesktopNavFlyoutActive() ? "1" : "0";
    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open, updatePosition]);

  if (!open) return null;

  return (
    <div
      ref={panelRef}
      id={panelId}
      role="region"
      aria-label={ariaLabel}
      className="nav-flyout"
      style={
        contentStyle
          ? ({ "--caret-x": `${contentStyle.caret}px` } as React.CSSProperties)
          : undefined
      }
      onMouseEnter={onMouseEnter}
    >
      <span className="nav-flyout__caret" aria-hidden />
      <div className="nav-flyout__scroll">
        <div
          className="nav-flyout__inner"
          style={
            contentStyle
              ? {
                  marginLeft: contentStyle.left,
                  width: contentStyle.width,
                  maxWidth: `calc(100vw - 1.5rem)`,
                }
              : {
                  marginLeft: "auto",
                  marginRight: "auto",
                  width: "min(100% - 1.5rem, 72rem)",
                }
          }
        >
          {children}
        </div>
      </div>
    </div>
  );
}
