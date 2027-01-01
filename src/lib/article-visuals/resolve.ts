import type {
  ArticleImageAsset,
  ArticleVisualAspect,
  ArticleVisualPlacement,
  ArticleVisualSlot,
} from "./types";
import { localPhotoIds, photoFitsPage } from "./region-photos";
import { articleOverlayTexts, type ArticleTopicMatch } from "./topics";

export type ArticleVisualResolveContext = {
  category?: string;
  serviceSlug?: string;
  /** 페이지 제목 — 영문 주소(블로그·상황별 안내)의 주제를 가리는 데 쓴다 */
  title?: string;
  /** 페이지 위쪽에 이미 보인 사진 원본 경로(표지 등) — 자동 배치에서 같은 사진을 고르지 않는다 */
  avoidSrc?: readonly string[];
};

const ASPECT_BY_SLOT: Record<ArticleVisualSlot, ArticleVisualAspect> = {
  "after-intro": "3:2",
  "before-procedures": "16:9",
  "before-example": "3:2",
  "before-cta": "3:2",
  "mid-body": "16:9",
};

/** 기본 선택이 이미 쓴 사진이면 풀의 다음 사진으로. 모두 쓴 경우에만 기본 선택을 유지한다 */
function nextUnusedAsset(
  pool: string[],
  preferred: string,
  used: readonly string[],
): string {
  const start = pool.indexOf(preferred);
  for (let i = 0; i < pool.length; i += 1) {
    const id = pool[(start + i) % pool.length]!;
    if (!used.includes(id)) return id;
  }
  return preferred;
}

export function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function pickFrom<T>(items: T[], seed: string, salt = 0): T {
  const idx = (hashString(`${seed}:${salt}`) + salt) % items.length;
  return items[idx]!;
}

/** 페이지당 자동 이미지 개수(우선 오버라이드 제외) */
export function autoVisualCount(
  path: string,
  category?: string,
): 0 | 1 | 2 {
  if (
    category === "tool" ||
    category === "glossary" ||
    category === "external"
  ) {
    return 0;
  }
  if (
    category === "blog" ||
    category === "case" ||
    category === "faq" ||
    category === "media"
  ) {
    return 1;
  }
  // 목록성·짧은 허브
  if (
    path === "/" ||
    path === "/services" ||
    path === "/faq" ||
    path === "/blog" ||
    path === "/cases"
  ) {
    return 1;
  }
  return 2;
}

export function slotsForAutoCount(count: 0 | 1 | 2): ArticleVisualSlot[] {
  if (count === 0) return [];
  if (count === 1) return ["after-intro"];
  return ["after-intro", "before-procedures"];
}

export function buildAutoPlacement(
  path: string,
  slot: ArticleVisualSlot,
  match: ArticleTopicMatch,
  assets: Record<string, ArticleImageAsset>,
  /** 같은 페이지에 이미 쓴 사진 — 남는 사진이 있으면 고르지 않는다 */
  exclude: readonly string[] = [],
  /** 페이지 위쪽에 이미 나온 사진 경로 — 바꿔 넣는 사진이 첫 화면과 같은 장면이 되지 않게 */
  shown: readonly string[] = [],
): ArticleVisualPlacement | null {
  const pool = match.topic.photos.filter((id) => assets[id]?.usable);
  if (pool.length === 0) return null;
  const seed = hashString(path);
  const slotIndex = slot === "before-procedures" ? 1 : slot === "before-example" ? 2 : 0;
  const preferred = pool[(slotIndex + (seed % 2)) % pool.length]!;
  const picked = nextUnusedAsset(pool, preferred, exclude);
  const assetId = photoFitsPage(path, assets[picked]!)
    ? picked
    : (localPhotoIds(path, match.topic.key, assets[picked]!).find((id) => {
        const asset = assets[id];
        return (
          asset?.usable &&
          !exclude.includes(id) &&
          !(asset.sameShot && shown.includes(asset.sameShot)) &&
          photoFitsPage(path, asset)
        );
      }) ?? picked);
  const asset = assets[assetId]!;
  const texts = articleOverlayTexts(match, seed);
  const overlayText =
    slot === "after-intro"
      ? texts.afterIntro
      : slot === "before-cta"
        ? "업무 이름을 몰라도 상황부터 말씀해 주세요"
        : texts.beforeProcedures;

  return {
    path,
    slot,
    assetId,
    alt: asset.defaultAlt ?? (match.topic.key === "lecture" ? "안윤정 법무사의 생활법률 강의 현장" : "다옴법무사사무소 업무 사진"),
    overlayText,
    eyebrow: asset.place ?? (match.topic.key === "lecture" ? "생활법률 강의 현장" : undefined),
    aspectRatio: ASPECT_BY_SLOT[slot],
    overlayPosition: asset.overlaySafe[0] ?? "left",
    tone: "dark",
  };
}
