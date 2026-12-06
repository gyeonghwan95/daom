import { trackEvent } from "@/lib/admin-ops/beacon";
import { sanitizeOutboundHref } from "@/lib/admin-ops/outbound-href";
import type {
  NaverSmartPlacePlacement,
  NaverSmartPlaceVariant,
} from "@/lib/naver-smartplace/cta";

/** Privacy-safe page_view + CTA helpers for public site */

export function trackPageView(path?: string) {
  const p =
    path ||
    (typeof window !== "undefined" ? window.location.pathname : "/");
  void trackEvent({
    type: "page_view",
    path: p,
  });
}

export function trackCtaEvent(
  kind: "contact" | "phone" | "kakao" | "naver-talk" | "location" | string,
  pageSlug?: string,
  href?: string,
  extra?: { intent?: string },
) {
  const path =
    typeof window !== "undefined" ? window.location.pathname : pageSlug || "/";
  const dest = sanitizeOutboundHref(
    href,
    typeof window !== "undefined" ? window.location.origin : undefined,
  );
  const meta: Record<string, string> = { kind };
  if (dest) meta.dest = dest;
  if (extra?.intent) meta.intent = extra.intent;

  const contactKind = normalizeContactKind(kind);
  if (contactKind) lastContactTrack = { kind: contactKind, at: Date.now() };

  if (kind === "phone") {
    void trackEvent({ type: "phone_click", path, meta });
    return;
  }
  if (kind === "kakao") {
    void trackEvent({ type: "kakao_click", path, meta });
    return;
  }
  if (kind === "naver-talk" || kind === "naver") {
    void trackEvent({ type: "naver_click", path, meta });
    return;
  }
  if (kind === "location") {
    void trackEvent({
      type: "naver_place_click",
      path,
      meta: { ...meta, variant: "map", placement: "other" },
    });
    return;
  }
  void trackEvent({ type: "cta_click", path, meta });
}

type ContactKind = "phone" | "kakao" | "naver-talk";

/** 방금 버튼 쪽에서 기록한 연락 클릭(보조 기록이 같은 클릭을 두 번 세지 않게) */
let lastContactTrack: { kind: ContactKind; at: number } | null = null;
const CONTACT_DEDUPE_MS = 1500;

function normalizeContactKind(kind: string): ContactKind | null {
  if (kind === "phone" || kind === "kakao") return kind;
  if (kind === "naver-talk" || kind === "naver") return "naver-talk";
  return null;
}

/** 링크 주소로 연락 수단을 가린다: 전화(tel:)·카카오톡 채널·네이버 톡톡 */
export function contactKindFromHref(href: string | null | undefined): ContactKind | null {
  if (!href) return null;
  const raw = href.trim();
  if (/^tel:/i.test(raw)) return "phone";
  let host = "";
  try {
    host = new URL(raw, "https://example.invalid").hostname.toLowerCase();
  } catch {
    return null;
  }
  if (host === "pf.kakao.com" || host === "open.kakao.com") {
    return "kakao";
  }
  if (host === "talk.naver.com") return "naver-talk";
  return null;
}

/**
 * 버튼 자체에 기록 코드가 없는 전화·카카오톡·톡톡 링크(본문 끝 대표 번호, 바닥글, PC 옆 상담 패널 등)를
 * 문서 전체 클릭에서 보조로 기록한다. 버튼 쪽에서 방금 같은 수단을 기록했다면 건너뛴다.
 */
export function trackUntrackedContactClick(anchor: HTMLAnchorElement): void {
  const href = anchor.getAttribute("href");
  const kind = contactKindFromHref(href);
  if (!kind) return;
  const recent = lastContactTrack;
  if (recent && recent.kind === kind && Date.now() - recent.at < CONTACT_DEDUPE_MS) return;
  trackCtaEvent(kind, undefined, href ?? undefined);
}

/** SmartPlace outbound click — never blocks navigation */
export function trackNaverPlaceClick(input: {
  variant: NaverSmartPlaceVariant;
  placement: NaverSmartPlacePlacement;
  path?: string;
  href?: string;
}) {
  const path =
    input.path ||
    (typeof window !== "undefined" ? window.location.pathname : "/");
  const dest = sanitizeOutboundHref(
    input.href,
    typeof window !== "undefined" ? window.location.origin : undefined,
  );
  const meta: Record<string, string> = {
    variant: input.variant,
    placement: input.placement,
    kind: input.variant === "reservation" ? "naver-reservation" : "naver-place",
  };
  if (dest) meta.dest = dest;
  void trackEvent({
    type: "naver_place_click",
    path,
    meta,
  });
}

function sanitizeSearchQuery(raw: string): string {
  const q = raw.trim().slice(0, 40);
  if (!q) return "";
  if (/@|\d{8,}/.test(q)) return "(filtered)";
  return q;
}

/** 사이트 검색 결과 클릭·추천 링크. 질의는 40자 제한, 연락처 패턴은 저장하지 않음. */
export function trackSearchUsed(input: {
  query?: string;
  hits?: number;
  dest?: string;
  kind?: "result" | "popular" | "all";
}) {
  const path =
    typeof window !== "undefined" ? window.location.pathname : "/";
  const dest = sanitizeOutboundHref(
    input.dest,
    typeof window !== "undefined" ? window.location.origin : undefined,
  );
  const meta: Record<string, string> = {
    kind: input.kind || "result",
  };
  const q = sanitizeSearchQuery(input.query || "");
  if (q) meta.q = q;
  if (typeof input.hits === "number") meta.hits = String(input.hits);
  if (dest) meta.dest = dest;
  void trackEvent({ type: "search_used", path, meta });
}

export function trackToolUsed(toolSlug: string) {
  const path =
    typeof window !== "undefined" ? window.location.pathname : "/";
  void trackEvent({
    type: "tool_used",
    path,
    meta: { tool: String(toolSlug).slice(0, 80), kind: "calculator" },
  });
}

export function trackDiagnosisComplete(input: {
  slug: string;
  risk?: string;
}) {
  const path =
    typeof window !== "undefined" ? window.location.pathname : "/";
  const meta: Record<string, string> = {
    slug: String(input.slug).slice(0, 80),
  };
  if (input.risk) meta.risk = String(input.risk).slice(0, 40);
  void trackEvent({ type: "diagnosis_complete", path, meta });
}

export { trackEvent };
