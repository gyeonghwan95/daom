import {
  LECTURE_INSTITUTION_TYPE_LABELS,
  type LectureHistoryEntry,
  type LectureHistoryFaq,
  type LectureInstitutionType,
} from "@/lib/lectures/types";
import { getVerifiedLectureHistory, isUmbrellaLectureEntry } from "@/data/lectures/history";
import { isRankFrozen } from "@/data/seo/rank-frozen-paths";
import { josa } from "@/lib/korean/josa";

export type LectureHistoryFilters = {
  query?: string;
  category?: string;
  year?: string;
  institutionType?: string;
  audience?: string;
  formatKind?: string;
};

export type LectureTrackRecordSummary = {
  lectureCount: number;
  institutionCount: number;
  audienceTypeCount: number;
  topicCount: number;
  totalDurationMinutes: number | null;
  cityCount: number;
  latestYear: number | null;
  institutionTypeLabels: string[];
  categoryLabels: string[];
};

function normalize(text: string): string {
  return text.toLowerCase().replace(/\s+/g, "");
}

/** /about 강의활동 카드 venue → 강의이력 상세 매칭용 별칭 */
const INSTITUTION_LOOKUP_ALIASES: Record<string, string[]> = {
  [normalize("양산제일고등학교")]: [
    normalize("양산제일고"),
    normalize("양산제일고등학교"),
  ],
  [normalize("부산청년 JOB카페")]: [
    normalize("해운대 청년 JOB성장카페"),
    normalize("부산청년 JOB카페"),
  ],
  [normalize("해운대청년채움공간")]: [
    normalize("해운대청년채움공간"),
    normalize("해운대 청년 JOB성장카페"),
  ],
  [normalize("LH · 부산창조경제혁신센터")]: [
    normalize("LH · 부산창조경제혁신센터"),
    normalize("LH·부산창조경제혁신센터"),
  ],
};

/**
 * 기관명에 맞는 검증된 강의이력 상세 URL.
 * 동일 기관 다건이면 정확 일치 → featured → 최신순으로 1건을 고릅니다.
 */
export function getBestLectureHistoryHrefForInstitution(
  institution: string,
): string | undefined {
  const key = normalize(institution);
  if (!key) return undefined;

  const candidates = INSTITUTION_LOOKUP_ALIASES[key] ?? [key];
  const matches = getVerifiedLectureHistory().filter((entry) =>
    candidates.includes(normalize(entry.institution)),
  );
  if (!matches.length) return undefined;

  const ranked = [...matches].sort((a, b) => {
    const aExact = normalize(a.institution) === key ? 1 : 0;
    const bExact = normalize(b.institution) === key ? 1 : 0;
    if (aExact !== bExact) return bExact - aExact;
    if (a.featured !== b.featured) return Number(b.featured) - Number(a.featured);
    const yearDiff = (b.year ?? 0) - (a.year ?? 0);
    if (yearDiff !== 0) return yearDiff;
    return (b.date ?? "").localeCompare(a.date ?? "");
  });

  return `/강의이력/${ranked[0].slug}`;
}

export function getLectureHistoryDisplayDate(
  entry: LectureHistoryEntry,
): string {
  if (entry.date) return entry.date;
  if (entry.year) return String(entry.year);
  return "일시 확인 중";
}

export function getLectureHistoryAudienceLabel(
  entry: LectureHistoryEntry,
): string {
  if (entry.audiences?.length) return entry.audiences.join("·");
  return entry.audience ?? "교육 대상 협의";
}

export function getLectureHistoryPrimaryImage(
  entry: LectureHistoryEntry,
): { src: string; alt: string } | null {
  if (entry.images?.[0]) {
    return { src: entry.images[0].src, alt: entry.images[0].alt };
  }
  if (entry.imageSrc) {
    return { src: entry.imageSrc, alt: entry.title };
  }
  return null;
}

export function normalizeInstitutionType(
  type: LectureInstitutionType,
): LectureInstitutionType {
  switch (type) {
    case "public-library":
      return "library";
    case "public-agency":
      return "public";
    case "youth-agency":
      return "youth-center";
    case "community":
      return "other";
    default:
      return type;
  }
}

export function filterLectureHistory(
  filters: LectureHistoryFilters,
  source: LectureHistoryEntry[] = getVerifiedLectureHistory(),
): LectureHistoryEntry[] {
  const query = filters.query?.trim() ?? "";
  const q = normalize(query);

  return source.filter((entry) => {
    if (filters.category && filters.category !== "all") {
      if (!entry.lectureCategory.includes(filters.category)) return false;
    }
    if (filters.year && filters.year !== "all") {
      const year = filters.year;
      const matchesYear =
        entry.year === Number(year) ||
        entry.date?.includes(year) ||
        false;
      if (!matchesYear) return false;
    }
    if (filters.institutionType && filters.institutionType !== "all") {
      if (
        normalizeInstitutionType(entry.institutionType) !==
        filters.institutionType
      ) {
        return false;
      }
    }
    if (filters.audience && filters.audience !== "all") {
      const audiences = [
        ...(entry.audiences ?? []),
        entry.audience ?? "",
      ].join(" ");
      if (!audiences.includes(filters.audience)) return false;
    }
    if (filters.formatKind && filters.formatKind !== "all") {
      if (entry.formatKind !== filters.formatKind) return false;
    }
    if (!q) return true;

    const haystack = normalize(
      [
        entry.title,
        entry.shortTitle ?? "",
        entry.institution,
        entry.city,
        entry.district ?? "",
        entry.topics.join(" "),
        entry.lectureCategory.join(" "),
        getLectureHistoryAudienceLabel(entry),
        entry.summary,
      ].join(" "),
    );
    return haystack.includes(q);
  });
}

export function buildLectureTrackRecordSummary(
  source: LectureHistoryEntry[] = getVerifiedLectureHistory(),
): LectureTrackRecordSummary {
  const institutions = new Set(source.map((entry) => entry.institution));
  const audiences = new Set<string>();
  const topics = new Set<string>();
  const cities = new Set<string>();
  const types = new Set<string>();
  const categories = new Set<string>();
  let latestYear: number | null = null;
  let durationSum = 0;
  let durationCount = 0;

  for (const entry of source) {
    for (const audience of entry.audiences ?? []) audiences.add(audience);
    if (entry.audience) audiences.add(entry.audience);
    for (const topic of entry.topics) topics.add(topic);
    cities.add(entry.city);
    types.add(
      LECTURE_INSTITUTION_TYPE_LABELS[
        normalizeInstitutionType(entry.institutionType)
      ],
    );
    for (const category of entry.lectureCategory) categories.add(category);
    if (typeof entry.year === "number") {
      latestYear = latestYear === null ? entry.year : Math.max(latestYear, entry.year);
    }
    if (typeof entry.durationMinutes === "number" && entry.durationMinutes > 0) {
      durationSum += entry.durationMinutes;
      durationCount += 1;
    }
  }

  return {
    // 묶음 항목과 그 안의 개별 회차가 함께 있으면 두 번 세지 않는다
    lectureCount: source.filter((entry) => !isUmbrellaLectureEntry(entry, source)).length,
    institutionCount: institutions.size,
    audienceTypeCount: audiences.size,
    topicCount: topics.size,
    totalDurationMinutes: durationCount > 0 ? durationSum : null,
    cityCount: cities.size,
    latestYear,
    institutionTypeLabels: [...types],
    categoryLabels: [...categories],
  };
}

export function getLectureHistoryFilterOptions(
  source: LectureHistoryEntry[] = getVerifiedLectureHistory(),
) {
  const years = new Set<string>();
  const audiences = new Set<string>();
  const institutionTypes = new Map<string, string>();
  const formatKinds = new Set<string>();

  for (const entry of source) {
    if (entry.year) years.add(String(entry.year));
    if (entry.date) {
      const match = entry.date.match(/20\d{2}/g);
      match?.forEach((year) => years.add(year));
    }
    for (const audience of entry.audiences ?? []) audiences.add(audience);
    if (entry.audience) {
      entry.audience.split(/[·,、]/).forEach((part) => {
        const value = part.trim();
        if (value) audiences.add(value);
      });
    }
    const type = normalizeInstitutionType(entry.institutionType);
    institutionTypes.set(type, LECTURE_INSTITUTION_TYPE_LABELS[type]);
    if (entry.formatKind) formatKinds.add(entry.formatKind);
  }

  return {
    years: [...years].sort((a, b) => b.localeCompare(a)),
    audiences: [...audiences].sort((a, b) => a.localeCompare(b, "ko")),
    institutionTypes: [...institutionTypes.entries()].map(([id, label]) => ({
      id,
      label,
    })),
    formatKinds: [...formatKinds],
  };
}

export function groupLectureHistoryByYear(
  source: LectureHistoryEntry[],
): Array<{ yearLabel: string; items: LectureHistoryEntry[] }> {
  const groups = new Map<string, LectureHistoryEntry[]>();

  for (const entry of source) {
    const label =
      entry.year != null
        ? String(entry.year)
        : entry.date?.match(/20\d{2}/)?.[0] ?? "연도 미확인";
    const list = groups.get(label) ?? [];
    list.push(entry);
    groups.set(label, list);
  }

  return [...groups.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([yearLabel, items]) => ({
      yearLabel,
      items: items.sort((a, b) =>
        getLectureHistoryDisplayDate(b).localeCompare(
          getLectureHistoryDisplayDate(a),
        ),
      ),
    }));
}

/**
 * 상세 페이지 FAQ. 기록에 적어 둔 질문·답이 있으면 그대로(구조화 데이터에도 사용),
 * 없으면 기록에 있는 값만으로 만든 안내 질문 3개를 화면에만 쓴다.
 */
export function getLectureHistoryFaqs(entry: LectureHistoryEntry): {
  items: LectureHistoryFaq[];
  explicit: boolean;
} {
  if (entry.frequentlyAskedQuestions?.length) {
    return { items: entry.frequentlyAskedQuestions, explicit: true };
  }
  const audience = getLectureHistoryAudienceLabel(entry);
  const date = getLectureHistoryDisplayDate(entry);
  const topics = entry.topics.slice(0, 5).join(", ");
  const time = entry.durationLabel ? ` 강의 시간은 ${entry.durationLabel}였습니다.` : "";
  return {
    explicit: false,
    items: [
      {
        question: `${entry.institution} 강의는 누구를 대상으로 진행했나요?`,
        answer: `${date}에 ${entry.institution}에서 ${isRankFrozen(`/강의이력/${entry.slug}`) ? `${audience}을(를)` : josa(audience, "을/를")} 대상으로 진행한 ${entry.format} 기록입니다.${time}`,
      },
      {
        question: "이 강의에서는 어떤 주제를 다뤘나요?",
        answer: `${topics} 등을 사례 중심으로 설명했습니다. ${entry.curriculum?.[0] ? `첫 순서는 ‘${entry.curriculum[0]}’이었습니다.` : ""}`.trim(),
      },
      {
        question: `${audience} 대상 강의를 우리 기관에서도 요청할 수 있나요?`,
        answer:
          "가능합니다. 대상과 인원, 희망 시간과 장소, 원하는 주제를 알려 주시면 이 기록을 바탕으로 구성안을 안내합니다. 연락처만 남겨도 문의를 시작할 수 있습니다.",
      },
    ],
  };
}

/** 같은 대상·주제·기관 유형으로 겹치는 다른 강의 기록(점수순, 최근순). */
export function getRelatedLectureHistory(
  entry: LectureHistoryEntry,
  limit = 4,
): LectureHistoryEntry[] {
  const topics = new Set(entry.topics.map(normalize));
  const audiences = new Set((entry.audiences ?? []).map(normalize));
  const type = normalizeInstitutionType(entry.institutionType);
  return getVerifiedLectureHistory()
    .filter((other) => other.id !== entry.id && !isUmbrellaLectureEntry(other))
    .map((other) => {
      let score = 0;
      for (const t of other.topics) if (topics.has(normalize(t))) score += 2;
      for (const a of other.audiences ?? []) if (audiences.has(normalize(a))) score += 2;
      if (normalizeInstitutionType(other.institutionType) === type) score += 1;
      if (other.institution === entry.institution) score += 1;
      return { other, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || (b.other.date ?? "").localeCompare(a.other.date ?? ""))
    .slice(0, limit)
    .map((x) => x.other);
}
