import type { MySituationId } from "./options";

/**
 * 지금 글에 칩으로 나온 '내 상황' 목록(MySituationFocus가 적고, 상담 창이 열릴 때 읽는다).
 * 상담 창에서도 같은 항목을 더 고를 수 있게 하기 위한 것으로, 이 화면을 떠나면 쓰지 않는다.
 */
let current: { path: string; ids: readonly MySituationId[] } = { path: "", ids: [] };

/** 라우터가 주는 경로와 주소창 경로의 한글 표기(원문·%인코딩)가 달라도 같은 글로 본다 */
function plain(path: string): string {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}

export function setPageSituations(path: string, ids: readonly MySituationId[]) {
  current = { path: plain(path), ids };
}

export function readPageSituations(path: string): readonly MySituationId[] {
  return current.path === plain(path) ? current.ids : [];
}

/**
 * 상담 창에 보일 항목과 처음부터 골라 둘 항목.
 * 이 글에 항목이 있으면 그 안에서 고른 것만 켜 둔다 — 며칠 전 다른 글에서 고른 상황이 이 문의에 섞이지 않게(목록에는 남겨 다시 고를 수 있다).
 */
export function inquirySituations(page: readonly MySituationId[], picked: readonly MySituationId[]) {
  return {
    options: [...new Set([...page, ...picked])],
    selected: page.length ? picked.filter((id) => page.includes(id)) : [...picked],
  };
}
