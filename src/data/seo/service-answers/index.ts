import type { ServiceAnswer } from "./types";
import { REAL_ESTATE_ANSWERS } from "./real-estate";
import { INHERITANCE_ANSWERS } from "./inheritance";
import { CORPORATE_ANSWERS } from "./corporate";
import { COURT_FAMILY_ANSWERS } from "./court-family";
import { SCOPE_OVERRIDES } from "./scopes";
import { EXTRA_ANSWERS } from "./extra";
import { INSOLVENCY_ANSWERS } from "./insolvency";

export type { ServiceAnswer } from "./types";
import { SERVICE_RELATED as BASE_RELATED } from "./related";
import { SERVICE_RELATED_KEYWORDS } from "./related-keywords";
import { SERVICE_INTENT_LINKS } from "./intent-links";
import { SERVICE_CONTEXT_LINKS } from "./context-links";

/** '함께 보는 업무' — 기존 항목 먼저, 검색어 앵커 추가분을 뒤에 붙이고 같은 링크는 한 번만(페이지당 3개까지) */
export const SERVICE_RELATED: Record<string, readonly (readonly [string, string])[]> = (() => {
  const out: Record<string, (readonly [string, string])[]> = {};
  const sources = [...Object.keys(SERVICE_INTENT_LINKS), ...Object.keys(BASE_RELATED), ...Object.keys(SERVICE_RELATED_KEYWORDS), ...Object.keys(SERVICE_CONTEXT_LINKS)];
  for (const src of new Set(sources)) {
    const merged: (readonly [string, string])[] = [];
    // 의도 바로잡기 링크를 맨 앞에 — 3개 제한에 밀려 빠지지 않게(intent-links.ts)
    for (const link of [...(SERVICE_INTENT_LINKS[src] ?? []), ...(BASE_RELATED[src] ?? []), ...(SERVICE_RELATED_KEYWORDS[src] ?? []), ...(SERVICE_CONTEXT_LINKS[src] ?? [])]) {
      if (!merged.some(([href]) => href === link[0])) merged.push(link);
    }
    // 바로잡기 링크는 모두 남기고, 나머지는 합쳐서 3개까지
    out[src] = merged.slice(0, Math.max(3, (SERVICE_INTENT_LINKS[src] ?? []).length));
  }
  return out;
})();

/**
 * 업무 페이지 100개의 "핵심 답변"(2026-11-19).
 * 대상: seo-service-universe 업무 369개를 맡는 대표 URL 중 PageHero를 쓰는 페이지 + 질문 수요가 큰 정보 페이지.
 * 상속포기·공탁처럼 이미 첫 문단이 답변형인 전용 페이지(priority-seo·naver-recovery)는 넣지 않는다.
 */
const BASE_ANSWERS: Record<string, ServiceAnswer> = {
  ...REAL_ESTATE_ANSWERS,
  ...INHERITANCE_ANSWERS,
  ...CORPORATE_ANSWERS,
  ...COURT_FAMILY_ANSWERS,
  ...EXTRA_ANSWERS,
  ...INSOLVENCY_ANSWERS,
};

/** 업무별 고유 진행 방식 문장으로 공용 scope를 덮어쓴다(scopes.ts) */
export const SERVICE_ANSWERS: Record<string, ServiceAnswer> = Object.fromEntries(
  Object.entries(BASE_ANSWERS).map(([p, a]) => [p, SCOPE_OVERRIDES[p] ? { ...a, scope: SCOPE_OVERRIDES[p] } : a]),
);

export function getServiceAnswer(path: string): ServiceAnswer | undefined {
  let p = path;
  try {
    p = decodeURIComponent(path);
  } catch {
    /* 그대로 */
  }
  return SERVICE_ANSWERS[p.replace(/\/$/, "") || "/"];
}
