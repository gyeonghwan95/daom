/** globals.css의 --m-out과 같은 곡선 */
export const easeSmooth = [0.2, 0.8, 0.2, 1] as const;

/** Cinematic opening */
export const easeOutSoft = [0.16, 1, 0.3, 1] as const;

/**
 * 등장 효과는 움직임만 준다(2026-12-31). opacity 0에서 시작하면 서버가 만든 HTML에 투명한 글이 남고,
 * 스크롤하지 않고 한 장으로 찍는 화면(검색엔진의 페이지 캡처)에서 빈칸이 된다.
 */
export const fadeUp = {
  hidden: { y: 14 },
  visible: { y: 0 },
};

export const fadeUpSubtle = {
  hidden: { y: 12 },
  visible: { y: 0 },
};

export const scaleIn = {
  hidden: { scale: 1.03 },
  visible: { scale: 1 },
};

export const defaultViewport = { once: true, margin: "-10% 0px -8% 0px" as const };

export const defaultTransition = {
  /** globals.css --t-slow 와 같은 단계 */
  duration: 0.45,
  ease: easeSmooth,
};

export const heroTransition = {
  duration: 0.8,
  ease: easeSmooth,
};
