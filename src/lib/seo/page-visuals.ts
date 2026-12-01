/**
 * 페이지 visual 리졸버 — SERP JPG / card WebP / 관련 캐러셀.
 */

import {
  getPageVisual,
  getRelatedPageVisuals,
  PAGE_VISUALS,
  type PageVisual,
  type TextPosition,
} from "@/data/seo/page-visuals";
import { getCarouselManifestItemByUrl } from "@/data/seo/carousel-image-manifest";
import { encodePublicSrc } from "@/lib/encode-public-src";
import { getFieldPhotoVisual } from "@/data/seo/field-photo-visuals";
import { getPageOgThumbnail } from "@/data/seo/page-og-thumbnails";
import { PAGE_THUMB_SIZE } from "@/lib/seo/page-thumbnail-size";
import { getSerpHookImage } from "@/data/seo/serp-hook-images";
import { getSerpOwnedImage } from "@/data/seo/serp-carousel-images";
import type { SeoCarouselItem } from "@/lib/seo/carousel-images";

export type RelatedCardItem = SeoCarouselItem & {
  headline?: string;
  textPosition?: TextPosition;
  /** ItemList / schema용 1200 JPG */
  representativeImage?: string;
  /** 이미지에 제목이 이미 들어 있어 HTML overlay를 생략 */
  textBaked?: boolean;
};

/** 사이트 카드 전용 1:1 타이포 썸네일 — SERP/OG/ItemList에는 쓰지 않는다 */
function resolveHookThumbnail(url: string): string | undefined {
  const item = getCarouselManifestItemByUrl(url);
  if (
    !item ||
    item.layoutVariant !== "centered-hook" ||
    (item.status !== "approved" && item.status !== "applied")
  ) {
    return undefined;
  }
  return encodePublicSrc(item.outputPath);
}

export function resolveSerpImage(pageUrl: string):
  | { src: string; alt: string; width: number; height: number; caption?: string }
  | undefined {
  const v = getPageVisual(pageUrl);
  if (!v) {
    const owned = getSerpOwnedImage(pageUrl);
    if (owned) {
      return {
        src: encodePublicSrc(owned.src),
        alt: owned.alt,
        width: owned.width,
        height: owned.height,
        caption: owned.caption,
      };
    }
    // 여러 페이지가 같은 사진을 나눠 쓰던 곳: 페이지마다 다른 4:3 썸네일(가운데 제목 — 1:1 카드로 잘려도 보임, 얼굴과 겹치지 않음)
    const pageOg = getPageOgThumbnail(pageUrl);
    if (pageOg) {
      return { src: encodePublicSrc(pageOg.src), alt: pageOg.alt, ...PAGE_THUMB_SIZE };
    }
    // 초상 기반 visual이 없는 페이지만: 주제와 같은 실제 현장·업무 사진(field-photo-visuals)
    const field = getFieldPhotoVisual(pageUrl);
    if (!field) return undefined;
    return {
      src: encodePublicSrc(field.src),
      alt: field.alt,
      width: field.width,
      height: field.height,
      caption: field.caption,
    };
  }
  return {
    src: encodePublicSrc(v.representativeImage),
    alt: v.alt,
    width: 1200,
    height: 1200,
  };
}

export function toRelatedCardItem(v: PageVisual): RelatedCardItem {
  const ownedHook = getSerpHookImage(v.url);
  const manifestHook = resolveHookThumbnail(v.url);
  const baked = ownedHook?.src ?? manifestHook ?? v.cardImage;
  return {
    id: v.url,
    title: v.pageTitle,
    href: v.url,
    image: encodePublicSrc(baked),
    textBaked: true,
    imageAlt: ownedHook?.alt ?? v.alt,
    category: v.category,
    headline: v.cardHeadline,
    textPosition: "center-low",
    representativeImage: encodePublicSrc(baked),
  };
}

/**
 * 대표 visual이 없는 페이지(블로그·지역·FAQ 등)는 주소의 업무명(한글 경로·영문 slug)으로 캐러셀 분류를 추정한다.
 * 페이지 데이터의 serviceSlug는 기본값(inheritance-registration)이 비용·지역·재개발 페이지에도 들어 있어 쓰지 않는다.
 * 주소로 추정되지 않으면 PAGE_VISUALS 앞 8개(서비스 허브 묶음)를 그대로 쓴다.
 */
const CATEGORY_BY_SERVICE: readonly [RegExp, string][] = [
  // 'estate'는 real-estate(부동산등기)와 겹쳐 쓰지 않는다
  [/inherit|renunciation|qualified|heir|succession|deceased|(^|-)will(-|$)/, "inheritance"],
  [/jeonse|lease|deposit|tenant/, "lease"],
  [/rehabilitation|bankruptcy|debt|insolvency/, "rehabilitation"],
  [/corporate|company|director|head-office|capital|dissolution|purpose|startup|nonprofit|association|foundation/, "corporate"],
  [/real-estate|ownership|gift|mortgage|preservation|building|apartment|land|cancellation|registration/, "realestate"],
  [/lecture|education/, "lecture"],
];
const NEIGHBOR_CATEGORY: Record<string, string[]> = {
  inheritance: ["realestate"],
  lease: ["realestate"],
  // 회생·파산과 직접 이어지는 분류가 없어, 모자란 자리는 기본 허브 순서로 채운다
  rehabilitation: [],
  realestate: ["inheritance"],
  corporate: ["realestate"],
  lecture: ["lease"],
};

/** 한글 경로의 업무명 → 없으면 영문 slug의 업무 단어로 추정한다 */
const CATEGORY_BY_PATH: readonly [RegExp, string][] = [
  [/가압류|가처분|지급명령|공탁|내용증명|소송|소장|강제집행|압류|추심|재산명시|경매/, "civil"],
  [/상속|한정승인|유증|유언/, "inheritance"],
  [/회생|파산/, "rehabilitation"],
  [/전세|임차권|보증금/, "lease"],
  [/법인|임원|본점|정관변경|사업목적|사단|재단|협동조합|회사/, "corporate"],
  [/등기|소유권|증여|근저당|매매|부동산/, "realestate"],
];
export function categoryFromPath(url: string): string | undefined {
  let path = url;
  try {
    path = decodeURIComponent(url);
  } catch {
    // 이미 디코딩된 경로
  }
  return (
    CATEGORY_BY_PATH.find(([re]) => re.test(path))?.[1] ??
    CATEGORY_BY_SERVICE.find(([re]) => re.test(path))?.[1]
  );
}

function relatedVisualsByCategory(currentUrl: string, category: string, limit: number): PageVisual[] {
  const others = PAGE_VISUALS.filter((v) => v.url !== currentUrl);
  const order = [category, ...(NEIGHBOR_CATEGORY[category] ?? [])];
  const picked: PageVisual[] = [];
  for (const c of order) for (const v of others) if (v.category === c && !picked.includes(v)) picked.push(v);
  for (const v of others) if (!picked.includes(v)) picked.push(v);
  return picked.slice(0, limit);
}

export function getRelatedContentCarousel(
  currentUrl: string,
  limit = 8,
): { heading: string; items: RelatedCardItem[] } | null {
  const current = getPageVisual(currentUrl);
  const hintedCategory = current ? undefined : categoryFromPath(currentUrl);
  const related = hintedCategory
    ? relatedVisualsByCategory(currentUrl, hintedCategory, limit)
    : getRelatedPageVisuals(currentUrl, limit);
  if (related.length < 4) return null;
  return {
    heading:
      current?.carouselSectionTitle ??
      related.find((r) => r.carouselSectionTitle)?.carouselSectionTitle ??
      "함께 확인할 업무",
    items: related.map(toRelatedCardItem),
  };
}

export function getContentCarouselForUrls(
  urls: string[],
  heading: string,
  excludeUrl?: string,
  limit = 8,
): { heading: string; items: RelatedCardItem[] } | null {
  const seen = new Set<string>();
  const items: RelatedCardItem[] = [];
  for (const url of urls) {
    if (excludeUrl && url === excludeUrl) continue;
    if (seen.has(url)) continue;
    const v = getPageVisual(url);
    if (!v) continue;
    seen.add(url);
    items.push(toRelatedCardItem(v));
    if (items.length >= limit) break;
  }
  if (items.length < 4) return null;
  return { heading, items };
}

export function summarizePageVisuals() {
  return {
    total: PAGE_VISUALS.length,
    byCategory: PAGE_VISUALS.reduce<Record<string, number>>((acc, v) => {
      acc[v.category] = (acc[v.category] ?? 0) + 1;
      return acc;
    }, {}),
  };
}
