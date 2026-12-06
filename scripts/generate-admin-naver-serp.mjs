#!/usr/bin/env node
/**
 * 관리자 대시보드 '네이버 AI 브리핑 측정' 표 데이터를 만든다(2026-12-06).
 *
 * 입력: reports/naver-rank/serp-*.json (scripts/naver-rank/serp-check.mjs 결과)
 * 출력: src/generated/admin-naver-serp.json
 *
 * 검색어마다 가장 최근 측정을 쓰고, 그 전 측정이 있으면 이전 순위를 함께 둔다.
 * 측정은 PC에서 serp-check.mjs로 하고, 결과 파일을 커밋·배포하면 대시보드가 갱신된다.
 */
import fs from "node:fs";
import path from "node:path";
import { domainToUnicode } from "node:url";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIR = path.join(ROOT, "reports/naver-rank");
const OUT = path.join(ROOT, "src/generated/admin-naver-serp.json");
const OWN_DOMAIN = "xn--2j1br1na42lvxja38mk8r.kr";
const OWN_BLOG = "law-yoon-91";

const files = fs.existsSync(DIR)
  ? fs.readdirSync(DIR).filter((f) => /^serp-.*\.json$/.test(f))
  : [];

/** "5.사이트 xn--…kr /경로" → { label, own } */
function describeTop(raw) {
  const m = String(raw || "").match(/^\d+\.(\S+)\s+(\S*)\s*(.*)$/);
  if (!m) return { label: String(raw || ""), own: false };
  const [, kind, id, rest] = m;
  if (kind === "사이트") {
    const own = id === OWN_DOMAIN;
    const name = own ? "우리 사이트" : domainToUnicode(id) || id;
    return { label: `${name}${rest ? ` ${rest}` : ""}`.trim(), own };
  }
  if (kind === "블로그") {
    const own = id === OWN_BLOG;
    return { label: own ? "우리 블로그" : `블로그 ${id}`, own };
  }
  return { label: `${kind} ${id}`.trim(), own: false };
}

/** keyword → 측정 목록(오래된 순) */
const byKeyword = new Map();
for (const file of files) {
  let data;
  try {
    data = JSON.parse(fs.readFileSync(path.join(DIR, file), "utf8"));
  } catch {
    continue;
  }
  const at = data.measuredAt || "";
  for (const r of data.results || []) {
    if (!r?.keyword) continue;
    const list = byKeyword.get(r.keyword) || [];
    list.push({ at, r });
    byKeyword.set(r.keyword, list);
  }
}

const rows = [];
for (const [keyword, list] of byKeyword) {
  list.sort((a, b) => a.at.localeCompare(b.at));
  const { at, r } = list[list.length - 1];
  const prev = list.length > 1 ? list[list.length - 2].r : null;
  const cited = (r.aibSite?.length || 0) > 0 || Boolean(r.aibBlog);
  const top1 = r.top?.[0] ? describeTop(r.top[0]) : null;
  rows.push({
    keyword,
    measuredAt: at,
    // AI 브리핑: none=안 뜸, shown=떴지만 인용 없음, cited=우리 사이트·블로그 인용
    aib: r.aib ? (cited ? "cited" : "shown") : "none",
    aibPages: r.aibSite || [],
    aibBlog: Boolean(r.aibBlog),
    placeRank: r.placeRank ?? null,
    webRank: r.webRank ?? null,
    webPage: r.webPages?.[0] ?? null,
    blogRank: r.blogRank ?? null,
    owner: r.owner ?? null,
    intentMatch: r.intentMatch ?? null,
    top1: top1?.label ?? null,
    top1Own: top1?.own ?? false,
    // 이전 측정이 있을 때만 hasPrev=true(없으면 이전 순위 칸은 null)
    hasPrev: Boolean(prev),
    prevWebRank: prev ? (prev.webRank ?? null) : null,
  });
}
rows.sort((a, b) => a.keyword.localeCompare(b.keyword, "ko"));

const dates = rows.map((r) => r.measuredAt).filter(Boolean).sort();
const summary = {
  keywords: rows.length,
  aibShown: rows.filter((r) => r.aib !== "none").length,
  aibCited: rows.filter((r) => r.aib === "cited").length,
  web1: rows.filter((r) => r.webRank === 1).length,
  web2to5: rows.filter((r) => r.webRank != null && r.webRank >= 2 && r.webRank <= 5).length,
  mismatch: rows.filter((r) => r.intentMatch === false).length,
  absent: rows.filter(
    (r) => r.webRank == null && r.placeRank == null && r.aib !== "cited" && r.blogRank == null,
  ).length,
  firstMeasuredAt: dates[0] ?? null,
  lastMeasuredAt: dates[dates.length - 1] ?? null,
};

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, `${JSON.stringify({ summary, rows }, null, 2)}\n`);
console.log(
  `[admin-naver-serp] 검색어 ${summary.keywords} · AI 브리핑 인용 ${summary.aibCited} · 웹 1위 ${summary.web1} → ${path.relative(ROOT, OUT)}`,
);
