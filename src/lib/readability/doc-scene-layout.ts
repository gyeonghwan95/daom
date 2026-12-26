/**
 * 서류 3D 장면의 치수와 시간표 — 정지 그림(DocScene)과 3D 장면(doc-scene.ts)이 같은 비율을 쓴다.
 * three.js를 부르지 않는 순수 모듈이라 첫 화면 번들에 들어가도 가볍다.
 */
export const DOC_SCENE = {
  /** 종이 가로·세로·두께(장면 단위) */
  paperW: 6,
  paperH: 2.9,
  paperT: 0.03,
  /** 한 장마다 앞으로 밀리는 거리 = 이름 줄 높이 */
  step: 0.64,
  /** 장면에 올리는 서류 수 */
  max: 8,
} as const;

/** 쌓인 서류의 앞뒤 길이 */
export function docSceneDepth(count: number): number {
  return DOC_SCENE.paperH + Math.max(0, count - 1) * DOC_SCENE.step;
}

/** 장면 칸의 가로:세로 — 서류 수에 맞춰 미리 잡아 두어 장면이 떠도 글이 밀리지 않는다 */
export function docSceneRatio(count: number): number {
  return Number(((DOC_SCENE.paperW + 0.7) / (docSceneDepth(count) * 0.84 + 0.75)).toFixed(3));
}

/** 진행값(0~1)을 나눈 시간표: 서류는 차례로 조금씩 겹쳐 내려오고, 마지막 4분의 1에 도장이 내려와 찍히고 올라간다 */
export function docSceneTimeline(count: number): { sheets: [number, number][]; stamp: [number, number, number] } {
  const end = 0.74;
  const each = end / (count + 0.6);
  return {
    sheets: Array.from({ length: count }, (_, i) => [i * each, (i + 1.6) * each]),
    stamp: [end, 0.88, 1],
  };
}

/** 스크롤 위치 → 진행값: 장면 위쪽이 화면 아래 88%에 오면 시작, 장면 가운데가 화면 44%에 오면 끝 */
export function docSceneProgress(top: number, height: number, viewport: number): number {
  const start = viewport * 0.88;
  const end = viewport * 0.44 - height / 2;
  return Math.min(1, Math.max(0, (start - top) / Math.max(1, start - end)));
}
