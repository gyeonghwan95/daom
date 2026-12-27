"use client";

import { useHydrated } from "@/hooks/useHydrated";
import { usePauseMarqueeWhileScrolling } from "@/hooks/usePauseMarqueeWhileScrolling";
import { useReducedMotion } from "@/hooks/useReducedMotion";

type InfiniteVerticalMarqueeProps = {
  children: React.ReactNode;
  speed?: number;
  direction?: "up" | "down";
  className?: string;
  pauseOnHover?: boolean;
  ariaLabel?: string;
};

export function InfiniteVerticalMarquee({
  children,
  speed = 36,
  direction = "up",
  className = "",
  pauseOnHover = true,
  ariaLabel,
}: InfiniteVerticalMarqueeProps) {
  const reduced = useReducedMotion();
  const rootRef = usePauseMarqueeWhileScrolling<HTMLDivElement>();
  const cloneReady = useHydrated();

  if (reduced) {
    return (
      <div
        // 부모(relative) 안에 가둬 후기 전체 길이만큼 칸이 늘어나지 않게 하고, 키보드로도 굴릴 수 있게 한다
        tabIndex={0}
        className={`absolute inset-0 flex flex-col gap-4 overflow-y-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`}
        aria-label={ariaLabel}
      >
        {children}
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      className={`marquee-v-root h-full ${pauseOnHover ? "marquee-v-root--pause" : ""} ${className}`}
      aria-label={ariaLabel}
    >
      <div
        className="marquee-v-track"
        style={{
          animationDuration: `${speed}s`,
          animationDirection: direction === "down" ? "reverse" : "normal",
        }}
      >
        <div className="marquee-v-set">{children}</div>
        {cloneReady ? (
          <div className="marquee-v-set" aria-hidden="true">
            {children}
          </div>
        ) : null}
      </div>
    </div>
  );
}
