import "server-only";

import inventory from "@/generated/page-inventory.json";
import { getAllContent } from "@/lib/content/loader";
import { getAllCaseRecords } from "@/lib/cases";
import { RESOURCE_GUIDES, resourcePath } from "@/data/resources/guides";
import { getAllPressArticles, getPressArticleHref } from "@/lib/press-articles";
import { getAllToolDefinitions } from "@/lib/tools";
import { getVerifiedLectureHistory } from "@/data/lectures/history";
import { normalizeInstitutionType } from "@/lib/lectures/history-helpers";
import type { LectureInstitutionType } from "@/lib/lectures/types";
import { diagnosisTopicPages } from "@/lib/diagnosis";
import { getDiagnosisCategory } from "@/lib/diagnosis/result-enrichment";
import { getAllGlossaryTerms } from "@/lib/glossary";
import { getAllSituationPages } from "@/lib/situations";
import { allServiceDetails } from "@/lib/services-data";
import { getServiceDomain } from "@/lib/internal-links/domains";
import { serviceLinkPath } from "@/lib/seo/service-path";

/**
 * 같은 유형 페이지끼리 서로를 가리키는 "순환 이웃" 링크.
 * 앞쪽 몇 곳만 반복해서 고르면 나머지가 링크를 못 받으므로, 정렬된 목록에서 자기 다음 N개를 고른다.
 * 경로만으로 결정되는 순수 함수라 워커가 달라도 결과가 같고, 모든 페이지가 같은 수의 링크를 받는다.
 * 같은 주제 페이지가 충분하면 그 안에서만 순환하고, 부족할 때만 가까운 주제로 채운다.
 */

type InventoryEntry = { url: string; title: string; pageType: string; isIndexed: boolean };

export type PeerLinkSet = {
  title: string;
  description: string;
  links: { href: string; label: string }[];
};

const entries = inventory as InventoryEntry[];

const REGION_SERVICE_SUFFIXES = [
  "법인설립등기",
  "임원변경등기",
  "소유권이전등기",
  "부동산등기",
  "상속등기",
  "상속포기",
  "한정승인",
  "전세권설정",
  "개인회생",
  "법인등기",
];

const FAQ_FAMILY: Record<string, string> = {
  상속등기: "상속",
  상속포기: "상속",
  한정승인: "상속",
  개인회생: "회생파산",
  파산: "회생파산",
  법인등기: "법인등기",
  부동산등기: "부동산등기",
  상담: "상담",
};

const BLOG_FAMILY: Record<string, string> = {
  "상속 안내": "상속",
  상속등기: "상속",
  상속포기: "상속",
  한정승인: "상속",
  부동산등기: "부동산등기",
  "부동산 안내": "부동산등기",
  법인등기: "법인등기",
  "법인 안내": "법인등기",
  "회생·파산": "회생파산",
  "채무조정 안내": "회생파산",
  "민사·채권": "민사·채권",
  "상담 안내": "상담",
};

function blogFamily(category: string): string {
  return BLOG_FAMILY[category] ?? category;
}

function ring<T>(sorted: T[], index: number, count: number): T[] {
  const n = sorted.length;
  if (n <= 1) return [];
  const take = Math.min(count, n - 1);
  return Array.from({ length: take }, (_, k) => sorted[(index + 1 + k) % n]);
}

const byKo = (a: string, b: string) => a.localeCompare(b, "ko");

function splitRegionService(slug: string): { region: string; suffix: string } | null {
  for (const suffix of REGION_SERVICE_SUFFIXES) {
    if (slug.endsWith(suffix) && slug.length - suffix.length >= 2) {
      return { region: slug.slice(0, slug.length - suffix.length), suffix };
    }
  }
  return null;
}

let regionGroups: Map<string, InventoryEntry[]> | null = null;
function getRegionGroups(): Map<string, InventoryEntry[]> {
  if (regionGroups) return regionGroups;
  const groups = new Map<string, InventoryEntry[]>();
  for (const entry of entries) {
    if (!entry.isIndexed || entry.pageType !== "region-detail") continue;
    if (entry.url.split("/").length !== 2) continue;
    const parts = splitRegionService(entry.url.slice(1));
    if (!parts) continue;
    const list = groups.get(parts.suffix) ?? [];
    list.push(entry);
    groups.set(parts.suffix, list);
  }
  for (const list of groups.values()) list.sort((a, b) => byKo(a.url, b.url));
  regionGroups = groups;
  return groups;
}

function regionPeers(path: string): PeerLinkSet | null {
  const slug = path.slice(1);
  const parts = splitRegionService(slug);
  if (!parts) return null;
  const list = getRegionGroups().get(parts.suffix);
  const index = list?.findIndex((e) => e.url === path) ?? -1;
  if (!list || index < 0) return null;
  const links = ring(list, index, 4).map((e) => ({ href: e.url, label: e.title }));
  if (links.length === 0) return null;
  return {
    title: `다른 지역 ${parts.suffix} 안내`,
    description: `같은 업무(${parts.suffix})를 다른 지역 기준으로 정리한 안내입니다.`,
    links,
  };
}

function lectureFamily(type: LectureInstitutionType): string {
  const normalized = normalizeInstitutionType(type);
  if (normalized === "school" || normalized === "university") return "학교";
  if (normalized === "library") return "도서관";
  if (normalized === "youth-center" || normalized === "welfare") return "청년·복지";
  if (
    normalized === "startup-support" ||
    normalized === "corporate" ||
    normalized === "public" ||
    normalized === "local-government" ||
    normalized === "association"
  ) {
    return "기관·기업";
  }
  return "청년·복지";
}

function lecturePeers(path: string): PeerLinkSet | null {
  const verified = getVerifiedLectureHistory();
  const list = verified.map((entry) => ({
    url: `/강의이력/${entry.slug}`,
    title: entry.shortTitle ?? entry.title,
    institutionType: normalizeInstitutionType(entry.institutionType),
    date: entry.date ?? String(entry.year ?? 0),
  }));
  const set = groupedPeers(
    path,
    list,
    3,
    (item) => item.institutionType,
    (item) => lectureFamily(item.institutionType),
    "다른 강의·특강 이력",
    "같은 대상·기관 흐름에서 이어서 볼 수 있는 다른 출강 기록입니다.",
  );
  const picked = set?.links ?? [];
  if (picked.length >= 3) return set;

  const seen = new Set([path, ...picked.map((link) => link.href)]);
  const extras = list
    .filter((item) => !seen.has(item.url))
    .sort((a, b) => b.date.localeCompare(a.date) || byKo(a.url, b.url));
  const links = [
    ...picked,
    ...extras.slice(0, 3 - picked.length).map((item) => ({
      href: item.url,
      label: item.title,
    })),
  ];
  if (links.length === 0) return null;
  return {
    title: "다른 강의·특강 이력",
    description: "같은 대상·기관 흐름에서 이어서 볼 수 있는 다른 출강 기록입니다.",
    links,
  };
}

function blogPeers(path: string): PeerLinkSet | null {
  const list = getAllContent("blog").map((post) => ({
    url: post.href,
    title: post.title,
    category: post.category,
  }));
  return groupedPeers(
    path,
    list,
    3,
    (item) => item.category,
    (item) => blogFamily(item.category),
    "이어서 읽으면 좋은 글",
    "같은 주제의 다른 안내 글입니다.",
  );
}

function groupedPeers<T extends { url: string; title: string }>(
  path: string,
  list: T[],
  count: number,
  groupOf: (item: T) => string,
  familyOf: (item: T) => string,
  title: string,
  description: string,
  fillFromAll = false,
): PeerLinkSet | null {
  const self = list.find((item) => item.url === path);
  if (!self) return null;

  const sameGroup = list
    .filter((item) => groupOf(item) === groupOf(self))
    .sort((a, b) => byKo(a.url, b.url));
  const sameIndex = sameGroup.findIndex((item) => item.url === path);
  const picked = sameIndex >= 0 ? ring(sameGroup, sameIndex, count) : [];

  if (picked.length < count) {
    const seen = new Set([path, ...picked.map((item) => item.url)]);
    const family = list
      .filter(
        (item) =>
          !seen.has(item.url) &&
          familyOf(item) === familyOf(self) &&
          groupOf(item) !== groupOf(self),
      )
      .sort((a, b) => byKo(a.url, b.url));
    for (const item of family) {
      if (picked.length >= count) break;
      picked.push(item);
    }
  }

  if (fillFromAll && picked.length < count) {
    const seen = new Set([path, ...picked.map((item) => item.url)]);
    const rest = list
      .filter((item) => !seen.has(item.url))
      .sort((a, b) => byKo(a.url, b.url));
    for (const item of rest) {
      if (picked.length >= count) break;
      picked.push(item);
    }
  }

  if (picked.length === 0) return null;
  return {
    title,
    description,
    links: picked.map((item) => ({ href: item.url, label: item.title })),
  };
}

function faqFamily(category: string): string {
  return FAQ_FAMILY[category] ?? category;
}

function toolGroup(tool: { slug: string; serviceSlug?: string }): string {
  if (tool.serviceSlug) return tool.serviceSlug;
  if (tool.slug.includes("inheritance") || tool.slug.includes("renunciation")) {
    return "inheritance-registration";
  }
  if (tool.slug.includes("payment-order")) return "payment-order";
  if (tool.slug.includes("jeonse") || tool.slug.includes("real-estate")) {
    return "real-estate-registration";
  }
  if (tool.slug.includes("rehab")) return "personal-rehabilitation";
  if (tool.slug.includes("director") || tool.slug.includes("head-office")) {
    return "corporate-registration";
  }
  return tool.slug;
}

function toolFamily(tool: { slug: string; serviceSlug?: string }): string {
  const group = toolGroup(tool);
  if (
    group === "inheritance-registration" ||
    group === "qualified-acceptance" ||
    group === "inheritance-renunciation"
  ) {
    return "상속";
  }
  if (
    group === "director-change" ||
    group === "corporate-registration" ||
    group === "company-establishment"
  ) {
    return "법인등기";
  }
  if (group === "real-estate-registration" || group === "ownership-transfer") {
    return "부동산등기";
  }
  if (group === "personal-rehabilitation" || group === "bankruptcy") {
    return "회생파산";
  }
  if (group === "payment-order") return "민사·채권";
  return group;
}

function mediaGroup(slug: string): string {
  if (slug.includes("bar-association")) return "assembly";
  if (slug.includes("mbc") || slug.includes("sentv")) return "broadcast";
  return "youth";
}

function mediaFamily(slug: string): string {
  return slug.includes("bar-association") ? "assembly" : "activity";
}

export function getPeerLinkSet(rawPath: string): PeerLinkSet | null {
  const path = rawPath.normalize("NFC");
  if (path.startsWith("/blog/")) return blogPeers(path);
  if (path.startsWith("/강의이력/")) return lecturePeers(path);
  if (path.startsWith("/faq/")) {
    const list = getAllContent("faq").map((item) => ({
      url: item.href,
      title: item.title,
      category: item.category,
    }));
    return groupedPeers(
      path,
      list,
      4,
      (item) => faqFamily(item.category),
      (item) => faqFamily(item.category),
      "이어서 보면 좋은 질문",
      "같은 절차에서 자주 묻는 다른 질문입니다.",
    );
  }
  if (path.startsWith("/tools/")) {
    const list = getAllToolDefinitions().map((tool) => ({
      url: tool.path,
      title: tool.cardTitle,
      slug: tool.slug,
      serviceSlug: tool.serviceSlug,
    }));
    return groupedPeers(
      path,
      list,
      3,
      (item) => toolFamily(item),
      (item) => toolFamily(item),
      "다른 계산기",
      "같은 업무에서 함께 점검할 수 있는 다른 계산기입니다.",
      true,
    );
  }
  if (path.startsWith("/services/") && path.split("/").length === 3) {
    const list = allServiceDetails.map((service) => ({
      url: serviceLinkPath(service.slug),
      title: service.title,
      category: getServiceDomain(service.slug) ?? service.slug,
    }));
    return groupedPeers(
      path,
      list,
      3,
      (item) => item.category,
      (item) => item.category,
      "다른 업무 안내",
      "같은 업무 흐름에서 이어서 볼 수 있는 다른 안내입니다.",
    );
  }
  if (path.startsWith("/services/cases/")) {
    const list = getAllCaseRecords().map((record) => ({
      url: record.href,
      title: record.title,
      category: record.caseCategory,
    }));
    return groupedPeers(
      path,
      list,
      3,
      (item) => item.category,
      (item) => item.category,
      "다른 업무 사례",
      "같은 업무 흐름으로 진행한 다른 사례입니다.",
    );
  }
  if (path.startsWith("/resources/")) {
    const list = RESOURCE_GUIDES.map((guide) => ({
      url: resourcePath(guide.slug),
      title: guide.title,
      category: guide.category,
    }));
    return groupedPeers(
      path,
      list,
      3,
      (item) => item.category,
      (item) => item.category,
      "다른 준비자료",
      "같은 준비 흐름에서 함께 보면 좋은 다른 준비자료입니다.",
      true,
    );
  }
  if (path.startsWith("/situations/") && path.split("/").length === 3) {
    const list = getAllSituationPages().map((page) => ({
      url: page.path,
      title: page.cardTitle,
      category: page.situationCategory,
    }));
    return groupedPeers(
      path,
      list,
      3,
      (item) => item.category,
      (item) => item.category,
      "비슷한 상황 안내",
      "같은 상황 흐름에서 이어서 볼 수 있는 다른 안내입니다.",
    );
  }
  if (path.startsWith("/glossary/") && path.split("/").length === 3) {
    const list = getAllGlossaryTerms().map((term) => ({
      url: term.path,
      title: term.term,
      category: term.category,
    }));
    return groupedPeers(
      path,
      list,
      4,
      (item) => item.category,
      (item) => item.category,
      "같은 주제 용어",
      "같은 업무 흐름에서 함께 보면 좋은 다른 용어입니다.",
    );
  }
  if (path.startsWith("/업무사례/") && path.split("/").length === 3) {
    const list = entries
      .filter((entry) => entry.isIndexed && entry.url.startsWith("/업무사례/"))
      .map((entry) => ({
        url: entry.url,
        title: entry.title,
      }));
    return groupedPeers(
      path,
      list,
      3,
      () => "case",
      () => "case",
      "다른 업무 사례",
      "이어서 볼 수 있는 다른 업무 사례입니다.",
    );
  }
  {
    const diagnosis = diagnosisTopicPages.find((item) => `/${item.slug}` === path);
    if (diagnosis) {
      const list = diagnosisTopicPages.map((item) => ({
        url: `/${item.slug}`,
        title: item.title,
        category: getDiagnosisCategory(item.slug),
      }));
      return groupedPeers(
        path,
        list,
        3,
        (item) => item.category,
        (item) => item.category,
        "다른 자가진단",
        "같은 업무 흐름에서 함께 확인할 수 있는 다른 자가진단입니다.",
      );
    }
  }
  if (path.startsWith("/media/")) {
    const list = getAllPressArticles().map((article) => ({
      url: getPressArticleHref(article.slug),
      title: article.title,
      slug: article.slug,
    }));
    return groupedPeers(
      path,
      list,
      3,
      (item) => mediaGroup(item.slug),
      (item) => mediaFamily(item.slug),
      "다른 언론·출연 기록",
      "같은 활동 흐름에서 이어서 볼 수 있는 다른 보도입니다.",
    );
  }
  if (path.split("/").length === 2) return regionPeers(path);
  return null;
}
