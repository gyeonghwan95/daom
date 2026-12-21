import type { Swiper as SwiperInstance } from "swiper";

const SCROLL_EDGE = 2;
const SLIDE_INNER_SELECTOR = ".home-fullpage-slide__inner";

export function getActiveSlideScroller(
  swiper: SwiperInstance,
): HTMLElement | null {
  const slide = swiper.slides[swiper.activeIndex] as HTMLElement | undefined;
  return slide?.querySelector<HTMLElement>(SLIDE_INNER_SELECTOR) ?? null;
}

export function getSlideScroller(
  slide: HTMLElement,
): HTMLElement | null {
  return slide.querySelector<HTMLElement>(SLIDE_INNER_SELECTOR);
}

export function isSlideScrollerOverflowing(scroller: HTMLElement): boolean {
  return scroller.scrollHeight > scroller.clientHeight + SCROLL_EDGE;
}

export function isAtScrollTop(scroller: HTMLElement): boolean {
  return scroller.scrollTop <= SCROLL_EDGE;
}

export function isAtScrollBottom(scroller: HTMLElement): boolean {
  return (
    scroller.scrollTop + scroller.clientHeight >=
    scroller.scrollHeight - SCROLL_EDGE
  );
}

/** 슬라이드 내부 스크롤이 먼저 소비되어야 하면 true */
export function shouldConsumeVerticalScroll(
  scroller: HTMLElement,
  deltaY: number,
): boolean {
  if (!isSlideScrollerOverflowing(scroller)) return false;
  if (deltaY > 0) return !isAtScrollBottom(scroller);
  if (deltaY < 0) return !isAtScrollTop(scroller);
  return false;
}

/**
 * 슬라이드 안에 따로 스크롤되는 상자(첫 장면 안내 카드 등)가 있으면 그 상자를 찾는다.
 * 휠을 그 상자가 먼저 써야 화면이 다음 슬라이드로 넘어가지 않는다.
 */
export function findNestedScroller(target: EventTarget | null, boundary: HTMLElement): HTMLElement | null {
  let node = target instanceof Element ? target : null;
  while (node && node !== boundary) {
    if (node instanceof HTMLElement && node.scrollHeight > node.clientHeight + SCROLL_EDGE) {
      const overflowY = getComputedStyle(node).overflowY;
      if (overflowY === "auto" || overflowY === "scroll") return node;
    }
    node = node.parentElement;
  }
  return null;
}

export function resetSlideScrollerScroll(scroller: HTMLElement | null): void {
  if (scroller) scroller.scrollTop = 0;
}

export function bindHomeSlideNestedScroll(swiper: SwiperInstance): () => void {
  const root = swiper.el;
  if (!root) return () => {};

  let touchStartY = 0;

  const onSlideChange = () => {
    resetSlideScrollerScroll(getActiveSlideScroller(swiper));
  };

  const onWheel = (event: WheelEvent) => {
    const scroller = getActiveSlideScroller(swiper);
    if (!scroller) return;

    const nested = findNestedScroller(event.target, scroller);
    if (nested && shouldConsumeVerticalScroll(nested, event.deltaY)) {
      event.stopPropagation();
      return;
    }

    if (shouldConsumeVerticalScroll(scroller, event.deltaY)) {
      event.stopPropagation();
    }
  };

  const onTouchStart = (event: TouchEvent) => {
    touchStartY = event.touches[0]?.clientY ?? 0;
    swiper.allowTouchMove = true;
  };

  const onTouchMove = (event: TouchEvent) => {
    const scroller = getActiveSlideScroller(swiper);
    if (!scroller || !isSlideScrollerOverflowing(scroller)) {
      swiper.allowTouchMove = true;
      return;
    }

    const currentY = event.touches[0]?.clientY ?? touchStartY;
    const deltaY = touchStartY - currentY;

    if (Math.abs(deltaY) < 4) return;

    swiper.allowTouchMove = !shouldConsumeVerticalScroll(
      scroller,
      deltaY > 0 ? 1 : -1,
    );
  };

  const onTouchEnd = () => {
    swiper.allowTouchMove = true;
  };

  swiper.on("slideChangeTransitionStart", onSlideChange);
  root.addEventListener("wheel", onWheel, { capture: true });
  root.addEventListener("touchstart", onTouchStart, { passive: true });
  root.addEventListener("touchmove", onTouchMove, { passive: true });
  root.addEventListener("touchend", onTouchEnd, { passive: true });
  root.addEventListener("touchcancel", onTouchEnd, { passive: true });

  resetSlideScrollerScroll(getActiveSlideScroller(swiper));

  return () => {
    root.removeEventListener("wheel", onWheel, { capture: true });
    root.removeEventListener("touchstart", onTouchStart);
    root.removeEventListener("touchmove", onTouchMove);
    root.removeEventListener("touchend", onTouchEnd);
    root.removeEventListener("touchcancel", onTouchEnd);

    if (!swiper.destroyed) {
      swiper.off("slideChangeTransitionStart", onSlideChange);
      swiper.allowTouchMove = true;
    }
  };
}
