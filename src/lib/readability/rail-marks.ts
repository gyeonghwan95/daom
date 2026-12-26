/**
 * 스크롤 옆 핵심 눈금(KeyRail)의 점 자리 계산 — DOM을 모르는 순수 함수(tests/key-lines.spec.mjs).
 *
 * 문장이 문서에서 차지하는 비율(0~1)을 눈금 높이에 옮기되, 가까운 점끼리는 gap만큼 벌려 서로 가리지 않게 한다.
 * 순서는 글 순서 그대로이고, 눈금 밖으로 나가지 않는다. 자리가 모자라면 고르게 나눈다.
 */
export function spreadMarks(ratios: number[], height: number, gap: number): number[] {
  const n = ratios.length;
  if (!n) return [];
  const step = n > 1 ? Math.min(gap, height / (n - 1)) : 0;
  const out = ratios.map((r) => Math.min(1, Math.max(0, r)) * height);
  for (let i = 1; i < n; i += 1) out[i] = Math.max(out[i], out[i - 1] + step);
  // 아래로 넘친 만큼 뒤에서부터 되밀어 올린다
  if (out[n - 1] > height) out[n - 1] = height;
  for (let i = n - 2; i >= 0; i -= 1) out[i] = Math.max(0, Math.min(out[i], out[i + 1] - step));
  return out;
}

/** 말풍선에 보이는 문장 앞부분 — 낱말 중간에서 끊지 않는다 */
export function sentenceStart(text: string, max = 44): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const space = cut.lastIndexOf(" ");
  return `${cut.slice(0, space > max * 0.6 ? space : max).replace(/[\s,·]+$/, "")}…`;
}
