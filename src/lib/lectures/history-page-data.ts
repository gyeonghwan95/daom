import { createPageData } from "@/lib/pageData/template-helpers";
import { getLecturePageLabel } from "@/lib/lectures/shared";
import type { PageData } from "@/lib/pageData/types";
import type { LectureHistoryEntry } from "@/lib/lectures/types";
import {
  getLectureHistoryAudienceLabel,
  getLectureHistoryDisplayDate,
  buildLectureTrackRecordSummary,
} from "@/lib/lectures/history-helpers";
import {
  getAllLectureHistorySlugs,
  getLectureHistoryBySlug,
  getVerifiedLectureHistory,
} from "@/data/lectures/history";

export function buildLectureHistoryHubPageData(): PageData {
  const summary = buildLectureTrackRecordSummary();
  return createPageData({
    slug: "강의이력",
    path: "/강의이력",
    category: "pillar",
    title: "안윤정 법무사 강의 이력",
    metaTitle: "안윤정 법무사 강의 이력 | 확인된 출강",
    metaDescription:
      "부산광역시교육청·남산고등학교·만덕고등학교·부산중앙고등학교·부산광역시 자립지원전담기관·시민도서관·해운대청년채움공간·비스퀘어 등에서 직원·시민·청년·학생·예비창업자에게 진행한 전세사기 예방·생활법률·창업법률 강의의 기관·일자·현장 사진 기록입니다.",
    h1: "안윤정 법무사 강의·특강 이력",
    intro:
      "실제로 다녀온 기관과 일정, 현장 사진으로 강의 이력을 정리했습니다. 더 자세한 현장 이야기는 네이버 블로그 원문에서 보실 수 있습니다.",
    breadcrumbs: [
      { label: "홈", href: "/" },
      { label: "법률 강의", href: "/법률강의" },
      { label: "강의 이력" },
    ],
    introParagraphs: [
      `그동안 다녀온 강의 ${summary.lectureCount}건을 기관·주제·대상별로 살펴볼 수 있습니다.`,
      "생활법률, 전세사기 예방, 청년·디지털·학교 진로, 기관 맞춤형 교육 이력을 확인한 뒤 강의 문의를 이어갈 수 있습니다.",
    ],
    primaryKeywords: ["안윤정 법무사 강의 경력", "안윤정 법무사 강의 이력"],
    internalLinks: [
      { href: "/법률강의", label: "법률 강의 안내" },
      { href: "/부산법무사강의", label: "부산 법무사 강의" },
      { href: "/부산도서관법률특강", label: "도서관 법률특강" },
      { href: "/부산기관법률특강", label: "기관 법률특강" },
      { href: "/강사소개", label: "강사 소개" },
      { href: "/강의문의", label: "강의 문의" },
      { href: "/전세사기예방교육", label: "전세사기 예방교육" },
      { href: "/청년생활법률특강", label: "청년 생활법률 특강" },
    ],
    ctaTitle: "기관 맞춤 강의를 준비하고 계신가요?",
    ctaText:
      "연락처와 원하시는 내용만 적어도, 그동안의 강의 경험을 바탕으로 구성을 함께 정할 수 있습니다.",
  });
}

/** "2025-09-01" → " (2025.09)" — 기간·연도만 있는 항목은 날짜를 붙이지 않는다 */
function recordMonth(date?: string): string {
  const m = date?.match(/^(\d{4})-(\d{2})/);
  return m ? ` (${m[1]}.${m[2]})` : "";
}

export function buildLectureHistoryDetailPageData(
  entry: LectureHistoryEntry,
): PageData {
  const dateLabel = getLectureHistoryDisplayDate(entry);
  const audience = getLectureHistoryAudienceLabel(entry);
  return createPageData({
    slug: entry.slug,
    path: `/강의이력/${entry.slug}`,
    category: "pillar",
    title: `${entry.shortTitle ?? entry.title}｜안윤정 법무사 강의 이력`,
    // 주제 페이지(예: /전세사기예방교육)와 같은 검색어를 두고 겹치지 않도록, 날짜·기관 중심의 "기록"으로 표기한다
    metaTitle: `${entry.shortTitle ?? entry.title} 기록${recordMonth(entry.date)}｜안윤정 법무사 강의 이력`,
    metaDescription: `${dateLabel} ${entry.institution}에서 ${audience} 대상으로 진행한 ${entry.shortTitle ?? entry.title} 강의 기록. 주요 주제: ${entry.topics.slice(0, 4).join("·")}. 강사 안윤정 법무사, 같은 주제의 기관 강의 문의 가능.`,
    h1: entry.title,
    intro: entry.summary,
    breadcrumbs: [
      { label: "홈", href: "/" },
      { label: "법률 강의", href: "/법률강의" },
      { label: "강의 이력", href: "/강의이력" },
      { label: entry.shortTitle ?? entry.title },
    ],
    introParagraphs: [
      `${entry.institution} · ${dateLabel} · ${audience}`,
      entry.summary,
    ],
    primaryKeywords: [
      entry.institution,
      entry.title,
      ...entry.topics.slice(0, 4),
      "안윤정 법무사 강의",
    ],
    internalLinks: [
      { href: "/강의이력", label: "전체 강의 이력" },
      { href: "/강사소개", label: "강사 소개" },
      { href: "/강의문의", label: "강의 문의" },
      ...(entry.relatedLecturePages ?? []).slice(0, 4).map((href) => ({
        href,
        label: getLecturePageLabel(href),
      })),
    ],
    ctaTitle: "비슷한 대상과 주제로 강의를 준비하고 계신가요?",
    ctaText:
      "연락처와 원하시는 내용만 적어도 실제 진행 이력을 바탕으로 강의 구성을 협의할 수 있습니다.",
  });
}

export function buildAllLectureHistoryPageData(): PageData[] {
  const pages = [buildLectureHistoryHubPageData()];
  for (const entry of getVerifiedLectureHistory()) {
    pages.push(buildLectureHistoryDetailPageData(entry));
  }
  return pages;
}

export function getLectureHistoryPageDataBySlug(
  slug: string,
): PageData | undefined {
  if (slug === "강의이력") return buildLectureHistoryHubPageData();
  const entry = getLectureHistoryBySlug(slug);
  return entry ? buildLectureHistoryDetailPageData(entry) : undefined;
}

export function listLectureHistoryPaths(): string[] {
  return [
    "/강의이력",
    ...getAllLectureHistorySlugs().map((slug) => `/강의이력/${slug}`),
  ];
}
