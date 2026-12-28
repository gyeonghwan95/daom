import { optimizedImageSrc, optimizedSrcSet } from "@/lib/image-variants";
import {
  getLawyerTimeline,
  TIMELINE_KIND_LABEL,
  type TimelineEntry,
  type TimelineKind,
} from "@/lib/lawyer-timeline";

/**
 * 홈 '활동 무대'(데스크톱 3D)·'활동 필름'(휴대폰)·첫 화면 활동 패널이 쓰는 데이터.
 * 모두 /about 연도별 활동 기록(getLawyerTimeline)에서 뽑아 숫자·이름·링크가 소개 페이지와 어긋나지 않게 한다.
 */
export type ActivityPhoto = {
  key: string;
  kind: TimelineKind;
  kindLabel: string;
  /** 기록 연도(YYYY) */
  year: string;
  /** 정렬용 YYYY-MM-DD */
  sortKey: string;
  title: string;
  /** 날짜 · 기관·매체 */
  meta: string;
  href: string;
  /** 첫 화면 사진 띠·오프닝용 가장 작은 WebP(256px) */
  thumbSmall: string;
  /** 3D 텍스처·필름 카드용 작은 WebP(빌드 때 만든 파생본) */
  thumb: string;
  /** 필름 카드 srcset용 조금 큰 파생본 */
  thumbLarge: string;
  /** 큰 화면용 전체 파생본 srcset(없으면 undefined) */
  srcSet?: string;
  alt: string;
};

export type ActivityPulse = {
  year: string;
  yearCount: number;
  /** 최근 기록 몇 줄(날짜 · 짧은 이름) */
  recent: { key: string; date: string; title: string; kindLabel: string }[];
};

function shortLabel(entry: TimelineEntry): string {
  const base = entry.shortTitle ?? entry.title;
  // "부산중앙고등학교 3학년 … — 미리 맞는 …"처럼 긴 제목은 줄표 앞까지만
  return base.split(/\s+[—–]\s+/)[0].replace(/\s+/g, " ").trim();
}

function metaLine(entry: TimelineEntry): string {
  return [entry.dateLabel, entry.detail].filter(Boolean).join(" · ");
}

/** 휴대폰 '활동 필름'에 보이는 사진 수(HomeTrust) */
export const ACTIVITY_FILM_COUNT = 16;

/** 사진이 있는 활동 기록(최근 순, 같은 사진은 한 번만) */
export function getActivityPhotos(limit = 36): ActivityPhoto[] {
  const seen = new Set<string>();
  const photos: ActivityPhoto[] = [];
  for (const entry of getLawyerTimeline()) {
    if (!entry.image || !entry.href) continue;
    if (entry.kind === "credential" || entry.kind === "office") continue;
    const src = entry.image.src;
    if (seen.has(src)) continue;
    seen.add(src);
    photos.push({
      key: entry.key,
      kind: entry.kind,
      kindLabel: TIMELINE_KIND_LABEL[entry.kind],
      year: entry.year,
      sortKey: entry.sortKey,
      title: shortLabel(entry),
      meta: metaLine(entry),
      href: entry.href,
      thumbSmall: optimizedImageSrc(src, 256),
      thumb: optimizedImageSrc(src, 384),
      thumbLarge: optimizedImageSrc(src, 640),
      srcSet: optimizedSrcSet(src),
      alt: entry.image.alt,
    });
    if (photos.length >= limit) break;
  }
  return photos;
}

/**
 * 소개 페이지 '현장 기록' — 사진 있는 기록을 오래된 것부터 고르게 count장 뽑는다(처음·마지막은 꼭 넣음).
 * 한 해에 몰리지 않고 2025년부터 지금까지 흐름이 보이게 한다.
 */
export function getJourneyPhotos(count = 12): ActivityPhoto[] {
  const all = getActivityPhotos(60).slice().sort((a, b) => a.sortKey.localeCompare(b.sortKey));
  if (all.length <= count) return all;
  const picked: ActivityPhoto[] = [];
  for (let i = 0; i < count; i += 1) {
    picked.push(all[Math.round((i * (all.length - 1)) / (count - 1))]);
  }
  return picked;
}

/** 첫 화면 활동 패널 — 가장 최근 해의 기록 수와 최근 기록 몇 줄 */
export function getActivityPulse(recentCount = 5): ActivityPulse {
  const all = getLawyerTimeline();
  const entries = all.filter((entry) => entry.kind !== "credential" && entry.kind !== "office");
  const year = entries[0]?.year ?? "";
  // 건수는 /about 연도별 활동의 해당 연도 묶음과 같은 기준(자격·사무소 포함)으로 센다
  const yearCount = all.filter((entry) => entry.year === year).length;
  return {
    year,
    yearCount,
    recent: entries.slice(0, recentCount).map((entry) => {
      const day = entry.dateLabel.replace(/^\d{4}[.-]/, "").replace(/\s*~.*$/, "").trim();
      return {
      key: entry.key,
      date: /^\d{1,2}$/.test(day) ? `${Number(day)}월` : day,
      title: shortLabel(entry),
      kindLabel: TIMELINE_KIND_LABEL[entry.kind],
      };
    }),
  };
}
