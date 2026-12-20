import { getVerifiedLectureHistory, isUmbrellaLectureEntry } from "@/data/lectures/history";
import { lawyerExternalActivities, parseActivitySortKey } from "@/lib/lawyer-activities";
import { getLawyerQualifications, lawyerExperience, lawyerProfileMeta } from "@/lib/lawyer-profile";
import { getAllPressArticles, getPressArticleHref } from "@/lib/press-articles";

/**
 * 소개 페이지 '연도별 활동' — 자격·수상·위촉·강의·언론·지역 활동을 날짜순으로 한 줄씩 모은다.
 * 모든 항목은 기존 기록(lawyer-profile·lawyer-activities·강의 이력·언론 기사)에서 가져오고 여기서 새 사실을 적지 않는다.
 */
export type TimelineKind = "office" | "credential" | "award" | "policy" | "lecture" | "press" | "community";

export const TIMELINE_KIND_LABEL: Record<TimelineKind, string> = {
  office: "사무소",
  credential: "자격·학업",
  award: "수상",
  policy: "정책 자문",
  lecture: "강의",
  press: "언론·방송",
  community: "지역·협력",
};

/** 범례·요약에 보여 줄 순서 */
export const TIMELINE_KIND_ORDER: TimelineKind[] = [
  "policy",
  "lecture",
  "press",
  "award",
  "community",
  "credential",
  "office",
];

export type TimelineEntry = {
  key: string;
  /** 정렬용 YYYY-MM-DD */
  sortKey: string;
  year: string;
  /** 화면에 보이는 날짜·기간 (원문 그대로) */
  dateLabel: string;
  title: string;
  /** 좁은 자리(말풍선·필름 띠)용 짧은 이름 — 없으면 title */
  shortTitle?: string;
  detail?: string;
  kind: TimelineKind;
  href?: string;
  /** 기록에 딸린 현장·기사 사진(있을 때만). 홈 활동 무대·필름 띠가 쓴다 */
  image?: { src: string; alt: string };
};

export type TimelineYearGroup = {
  /** "2026" 또는 "2016–2024"처럼 묶은 구간 */
  label: string;
  entries: TimelineEntry[];
  counts: Partial<Record<TimelineKind, number>>;
};

const ACTIVITY_KIND: Record<string, TimelineKind> = {
  "정책 자문": "policy",
  수상: "award",
  "방송 출연": "press",
  "청년 지원": "lecture",
  "기업 협력": "community",
  공공기관: "community",
  "국제 교류": "community",
  "공익 상담": "community",
  "시민 참여": "community",
};

function dottedDate(iso: string): string {
  return iso.slice(0, 10).replace(/-/g, ".");
}

function sortKeyFromIso(iso: string): string {
  const [year, month = "01", day = "01"] = iso.slice(0, 10).split("-");
  return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
}

export function getLawyerTimeline(): TimelineEntry[] {
  const entries: TimelineEntry[] = [];
  const seenHref = new Set<string>();

  const push = (entry: TimelineEntry) => {
    if (entry.href && seenHref.has(entry.href) && !entry.href.includes("#")) return;
    if (entry.href) seenHref.add(entry.href);
    entries.push(entry);
  };

  const office = lawyerExperience[0];
  if (office) {
    push({
      key: "office",
      sortKey: parseActivitySortKey(office.period),
      year: office.period.slice(0, 4),
      dateLabel: office.period.replace(/\s*~.*$/, "").trim(),
      title: `${lawyerProfileMeta.organization} 대표 법무사`,
      detail: `${lawyerProfileMeta.officeArea} 사무소에서 직접 상담·진행`,
      kind: "office",
      href: "/office",
    });
  }

  for (const item of lawyerExternalActivities) {
    push({
      key: `activity-${item.id}`,
      sortKey: parseActivitySortKey(item.period),
      year: item.period.slice(0, 4),
      dateLabel: item.period,
      title: item.title,
      detail: item.subtitle,
      kind: ACTIVITY_KIND[item.category] ?? "community",
      href: item.href,
      image: item.image.placeholder ? undefined : { src: item.image.src, alt: item.image.alt },
    });
  }

  for (const article of getAllPressArticles()) {
    push({
      key: `press-${article.slug}`,
      sortKey: sortKeyFromIso(article.publishedAt),
      year: article.publishedAt.slice(0, 4),
      dateLabel: article.publishedAt.length >= 10 ? dottedDate(article.publishedAt) : article.publishedAtDisplay,
      title: article.title,
      detail: article.source,
      kind: "press",
      href: getPressArticleHref(article.slug),
      image: article.image && !article.image.placeholder ? { src: article.image.src, alt: article.image.alt } : undefined,
    });
  }

  const lectures = getVerifiedLectureHistory();
  for (const lecture of lectures) {
    if (!lecture.date || isUmbrellaLectureEntry(lecture, lectures)) continue;
    const head = lecture.date.replace(/\s*~.*$/, "").trim();
    if (!/^\d{4}-\d{2}/.test(head)) continue;
    push({
      key: `lecture-${lecture.slug}`,
      sortKey: sortKeyFromIso(head),
      year: head.slice(0, 4),
      dateLabel: dottedDate(head),
      title: lecture.title,
      shortTitle: lecture.shortTitle,
      detail: lecture.institution,
      kind: "lecture",
      href: `/강의이력/${lecture.slug}`,
      image: lecture.imageSrc
        ? { src: lecture.imageSrc, alt: lecture.images?.[0]?.alt ?? `${lecture.institution} 강의 현장` }
        : undefined,
    });
  }

  for (const item of getLawyerQualifications()) {
    if (!item.year) continue;
    const enrolled = item.year.includes("~");
    push({
      key: `credential-${item.name}`,
      sortKey: parseActivitySortKey(item.year),
      year: item.year.slice(0, 4),
      dateLabel: item.year.replace(/\s*~\s*$/, "").trim(),
      title: enrolled ? `${item.name} 입학` : item.name,
      detail: item.detail?.split(" · ")[0],
      kind: "credential",
      href: "/about#credentials",
    });
  }

  return entries.sort((a, b) => {
    const byDate = b.sortKey.localeCompare(a.sortKey);
    if (byDate !== 0) return byDate;
    return a.title.localeCompare(b.title, "ko");
  });
}

/** 활동이 몰린 최근 연도는 한 해씩, 자격·학업만 있는 예전 연도는 한 구간으로 묶는다 */
export function groupLawyerTimeline(
  entries: TimelineEntry[] = getLawyerTimeline(),
  minEntriesPerYear = 4,
): TimelineYearGroup[] {
  const byYear = new Map<string, TimelineEntry[]>();
  for (const entry of entries) {
    const list = byYear.get(entry.year) ?? [];
    list.push(entry);
    byYear.set(entry.year, list);
  }

  const years = [...byYear.keys()].sort((a, b) => b.localeCompare(a));
  const groups: TimelineYearGroup[] = [];
  let older: TimelineEntry[] = [];

  for (const year of years) {
    const list = byYear.get(year)!;
    if (older.length === 0 && list.length >= minEntriesPerYear) {
      groups.push({ label: year, entries: list, counts: countKinds(list) });
    } else {
      older = older.concat(list);
    }
  }

  if (older.length > 0) {
    const olderYears = [...new Set(older.map((entry) => entry.year))].sort();
    const label =
      olderYears.length > 1 ? `${olderYears[0]}–${olderYears[olderYears.length - 1]}` : olderYears[0];
    groups.push({ label, entries: older, counts: countKinds(older) });
  }

  return groups;
}

export function countKinds(entries: TimelineEntry[]): Partial<Record<TimelineKind, number>> {
  const counts: Partial<Record<TimelineKind, number>> = {};
  for (const entry of entries) counts[entry.kind] = (counts[entry.kind] ?? 0) + 1;
  return counts;
}
