import type { ArticleVisualPlacement } from "./types";
import { articleImageCatalog } from "./asset-catalog";
import {
  autoVisualCount,
  buildAutoPlacement,
  slotsForAutoCount,
  type ArticleVisualResolveContext,
} from "./resolve";
import { classifyArticleTopic } from "./topics";

export type { ArticleVisualResolveContext };

/**
 * 페이지 맞춤 문구를 따로 쓴 곳만 고정한다(정관·공증 클러스터, 상담 페이지).
 * 그 외 경로는 topics.ts가 페이지 주제·글의 목적으로 문구와 사진을 고른다.
 * 예전 고정 배치(부산상속등기 '승인 방식을 먼저 가립니다' 등)는 글과 어긋나 2026-12-01에 정리했다.
 */
export const priorityArticleVisualPlacements: ArticleVisualPlacement[] = [
  // 정관·공증 준비 클러스터 (검색의도별 문구 차별화)
  {
    path: "/법인정관업무",
    slot: "after-intro",
    assetId: "officeDocs",
    alt: "법인 정관·등기 관련 서류를 정리한 다옴법무사사무소 업무 공간",
    overlayText: "법인 정관 — 작성·변경 전 확인사항",
    caption: "절대·상대·임의 기재사항과 등기 연결을 먼저 가릅니다.",
    aspectRatio: "16:9",
    overlayPosition: "left",
    tone: "dark",
  },
  {
    path: "/법인정관변경",
    slot: "after-intro",
    assetId: "docReviewDesk",
    alt: "정관 변경 필요 여부를 검토하는 안윤정 법무사",
    overlayText: "무엇이 바뀌면 정관을 고칠까?",
    caption: "상호·목적·본점·공고방법을 표로 구분합니다.",
    aspectRatio: "3:2",
    overlayPosition: "left",
    tone: "dark",
  },
  {
    path: "/법인공증준비",
    slot: "after-intro",
    assetId: "contractOfficerReview",
    alt: "정관·의사록 공증 준비 서류를 확인하는 모습",
    overlayText: "법인 공증 준비 — 정관·의사록 먼저",
    caption: "공증은 공증인, 등기 절차는 법무사 영역으로 구분합니다.",
    aspectRatio: "4:3",
    overlayPosition: "center",
    tone: "dark",
  },
  {
    path: "/법인정관인증확인",
    slot: "after-intro",
    assetId: "officeDocs",
    alt: "설립 전 정관 인증 필요 여부를 점검하는 서류",
    overlayText: "정관 인증이 필요한 경우부터",
    caption: "자본금·발기설립 기준을 설립등기 전에 확인합니다.",
    aspectRatio: "16:9",
    overlayPosition: "left",
    tone: "dark",
  },
  {
    path: "/법인의사록공증준비",
    slot: "after-intro",
    assetId: "deskComputer",
    alt: "주주총회·이사회 의사록과 등기 일정을 확인하는 모습",
    overlayText: "의사록 공증 — 주총·이사회 체크",
    caption: "등기용 의사록과 인증 필요 여부를 구분합니다.",
    aspectRatio: "16:9",
    overlayPosition: "center",
    tone: "dark",
  },

  // /contact
  {
    path: "/contact",
    slot: "before-cta",
    // 페이지 위쪽 상담 카드가 이미 상담-메인 사진을 써서 다른 상담 사진을 둔다
    assetId: "consultTalk",
    alt: "상담 문의에 응하는 안윤정 법무사 — 다옴법무사사무소",
    overlayText: "현재 상황부터 남겨주세요",
    caption: "전화·카카오톡·네이버 예약으로 상담을 시작할 수 있습니다.",
    aspectRatio: "3:2",
    overlayPosition: "left",
    tone: "dark",
  },
];

export function getArticleVisualsForPath(
  path: string,
  slot?: ArticleVisualPlacement["slot"],
  context?: ArticleVisualResolveContext,
): ArticleVisualPlacement[] {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  const pathOverrides = priorityArticleVisualPlacements.filter(
    (p) => p.path === normalized,
  );
  const overrides = pathOverrides.filter((p) => (slot ? p.slot === slot : true));
  if (overrides.length > 0) return overrides;
  // 다른 슬롯에 고정한 사진은 자동 배치에서 다시 고르지 않는다
  const usedAssets = [
    ...pathOverrides.map((p) => p.assetId),
    ...Object.values(articleImageCatalog)
      .filter((asset) => context?.avoidSrc?.includes(asset.originalSrc))
      .map((asset) => asset.id),
  ];

  const match = classifyArticleTopic({
    path: normalized,
    title: context?.title,
    serviceSlug: context?.serviceSlug,
  });
  const count = autoVisualCount(normalized, context?.category);
  const allowedSlots = new Set(slotsForAutoCount(count));

  // contact 등 CTA 전용
  if (normalized === "/contact" || normalized.startsWith("/contact/")) {
    if (slot && slot !== "before-cta" && slot !== "after-intro") return [];
    const targetSlot = slot ?? "before-cta";
    const placement = buildAutoPlacement(
      normalized,
      targetSlot === "before-cta" ? "before-cta" : "after-intro",
      classifyArticleTopic({ path: "/상담" }),
      articleImageCatalog,
    );
    return placement ? [placement] : [];
  }

  if (slot && !allowedSlots.has(slot)) return [];

  // 앞 슬롯에서 고른 사진을 이어받아, 어느 슬롯을 먼저 그려도 같은 결과가 나오게 한다
  const used = [...usedAssets];
  const out: ArticleVisualPlacement[] = [];
  for (const s of slotsForAutoCount(count)) {
    const placement = buildAutoPlacement(normalized, s, match, articleImageCatalog, used);
    if (!placement) continue;
    used.push(placement.assetId);
    if (!slot || s === slot) out.push(placement);
  }
  return out;
}
