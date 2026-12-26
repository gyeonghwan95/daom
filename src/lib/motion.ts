/** globals.css의 --m-out과 같은 곡선 */
export const easeSmooth = [0.2, 0.8, 0.2, 1] as const;

/** Cinematic opening */
export const easeOutSoft = [0.16, 1, 0.3, 1] as const;

export const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0 },
};

export const fadeUpSubtle = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0 },
};

export const fadeIn = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
};

export const scaleIn = {
  hidden: { opacity: 0, scale: 1.03 },
  visible: { opacity: 1, scale: 1 },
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
