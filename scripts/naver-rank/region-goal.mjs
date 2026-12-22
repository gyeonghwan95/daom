#!/usr/bin/env node
/**
 * 지역 검색어 1위 점검표(2026-12-22).
 *
 * serp-check.mjs가 SERP_DUMP_DIR에 저장한 네이버 모바일 화면을 '카드' 단위로 다시 읽어,
 * 검색어마다 아래 넷 중 하나로 판정한다.
 *   1위      다옴 사이트의 담당 페이지(seo/keyword-map.json owner)가 웹 결과 첫 카드
 *   불일치   다옴 사이트가 첫 카드지만 담당이 아닌 다른 페이지
 *   뒤       다옴 사이트가 1쪽에 있으나 첫 카드가 아님(첫 카드의 경쟁 출처를 함께 적는다)
 *   밖       1쪽 웹 결과에 다옴 사이트가 없음
 * 지도(플레이스) 칸과 AI 브리핑 인용은 따로 적는다. 플레이스는 웹 결과보다 위에 뜨는 별도 칸이다.
 *
 * 순위를 올리거나 약속하는 도구가 아니다. 무엇이 1위를 가져갔는지, 어떤 페이지를 고쳐야 하는지 고르는 도구다.
 *
 *   SERP_DUMP_DIR=화면폴더 SERP_OUT=… node scripts/naver-rank/serp-batches.mjs 목록.txt   # 1) 재면서 화면 저장
 *   node scripts/naver-rank/region-goal.mjs 화면폴더 [보고서.md]                           # 2) 판정표
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseSerp, PLACE_ID, BLOG_ID } from "./lib/serp-cards.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const [dir, outArg] = process.argv.slice(2);
if (!dir || !fs.existsSync(dir)) {
  console.error("저장한 검색 화면 폴더(SERP_DUMP_DIR)를 주세요.");
  process.exit(1);
}
const queries = JSON.parse(fs.readFileSync(path.join(ROOT, "seo/keyword-map.json"), "utf8")).queries;
const norm = (s) => s.replace(/\s+/g, "");
const ownerOf = (kw) => Object.entries(queries).find(([k]) => norm(k) === norm(kw))?.[1].owner ?? null;
const label = (c) =>
  !c ? "-" : c.oursSite ? `다옴 ${c.source.page}` : `${c.kindLabel} ${c.brand || c.source.host || c.source.group}`.slice(0, 48);

// 같은 검색어를 여러 번 저장했으면 마지막(가장 최근) 화면을 쓴다
const files = new Map();
for (const f of fs.readdirSync(dir).filter((x) => /^\d+-.+\.html$/.test(x))) {
  const kw = f.replace(/^\d+-|\.html$/g, "").replace(/_/g, " ");
  const full = path.join(dir, f);
  const prev = files.get(kw);
  if (!prev || fs.statSync(full).mtimeMs > fs.statSync(prev).mtimeMs) files.set(kw, full);
}

const rows = [...files.entries()].map(([kw, file]) => {
  const s = parseSerp(fs.readFileSync(file, "utf8"));
  const owner = ownerOf(kw);
  const ours = s.cards.filter((c) => c.oursSite);
  const first = s.cards[0];
  const ownerCard = owner ? ours.find((c) => c.source.page === owner) : null;
  let status;
  if (!ours.length) status = "밖";
  else if (first?.oursSite && (!owner || first.source.page === owner)) status = "1위";
  else if (first?.oursSite) status = "불일치";
  else status = "뒤";
  return {
    keyword: kw,
    status,
    owner,
    ourFirst: ours[0] ? { pos: ours[0].pos, page: ours[0].source.page } : null,
    ownerPos: ownerCard?.pos ?? null,
    ourCards: ours.length,
    top1: label(first),
    top2: label(s.cards[1]),
    place: s.places.includes(PLACE_ID) ? s.places.indexOf(PLACE_ID) + 1 : null,
    blogPos: s.cards.find((c) => c.source.group === `blog:${BLOG_ID}`)?.pos ?? null,
    aibCitesSite: s.aib.sources.some((x) => /xn--2j1br1na42lvxja38mk8r/.test(x.url)),
  };
});

const order = { 밖: 0, 뒤: 1, 불일치: 2, "1위": 3 };
rows.sort((a, b) => order[a.status] - order[b.status] || a.keyword.localeCompare(b.keyword, "ko"));
const count = (st) => rows.filter((r) => r.status === st).length;
const lines = [
  `# 지역 검색어 1위 점검표`,
  ``,
  `- 화면: ${dir}`,
  `- 검색어 ${rows.length}개 · 담당 1위 ${count("1위")} · 다옴 1위지만 다른 페이지 ${count("불일치")} · 1쪽 안 뒤 ${count("뒤")} · 1쪽 밖 ${count("밖")}`,
  `- 웹 결과 카드 기준(지도 칸·AI 브리핑 제외). 순위를 약속하는 표가 아니다.`,
  ``,
  `| 판정 | 검색어 | 다옴 첫 카드 | 담당(위치) | 1위 카드 | 지도 | 블로그 |`,
  `|---|---|---|---|---|---|---|`,
  ...rows.map(
    (r) =>
      `| ${r.status} | ${r.keyword} | ${r.ourFirst ? `${r.ourFirst.pos}. ${r.ourFirst.page}` : "-"} | ${r.owner ?? "없음"}${r.ownerPos ? ` (${r.ownerPos})` : ""} | ${r.top1} | ${r.place ?? "-"} | ${r.blogPos ?? "-"} |`,
  ),
];
const out = outArg || path.join(ROOT, "reports/naver-rank", `region-goal-${new Date().toISOString().slice(0, 10)}.md`);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, lines.join("\n") + "\n");
fs.writeFileSync(out.replace(/\.md$/, ".json"), JSON.stringify(rows, null, 2));
console.log(lines.slice(3, 4).join(""));
console.log(`저장: ${path.relative(ROOT, out)}`);
