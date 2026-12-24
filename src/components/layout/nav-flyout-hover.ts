/**
 * Desktop nav flyouts: keep one menu open while the pointer stays in the
 * sticky <header> (panel is a DOM descendant, including the fixed dropdown).
 * Closing is driven by header mouseleave — not the tiny trigger wrapper.
 */

type CloseFn = () => void;

let activeClose: CloseFn | null = null;

/** Ensure only one desktop flyout is open at a time. */
export function claimDesktopNavFlyout(close: CloseFn): () => void {
  if (activeClose && activeClose !== close) {
    activeClose();
  }
  activeClose = close;
  return () => {
    if (activeClose === close) {
      activeClose = null;
    }
  };
}

/** 지금 다른 드롭다운이 열려 있는지 — 메뉴 사이를 옮겨 다닐 때는 패널이 다시 펼쳐지는 효과를 건너뛴다 */
export function isDesktopNavFlyoutActive(): boolean {
  return activeClose !== null;
}
