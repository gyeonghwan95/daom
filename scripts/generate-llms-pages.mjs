#!/usr/bin/env node
/**
 * out/llms-pages.txt — 사이트의 색인 페이지 전체 목록(제목·설명·주소)을 AI 에이전트용으로 만든다(2026-12-06).
 *
 * 왜: llms.txt는 주요 페이지만 담는 짧은 지도다. 그런데 AI 비서가 "부산 ○○동 상속등기" "부산 집행공탁"처럼
 * 좁은 질문으로 사이트를 탐색할 때는 1,600여 쪽 가운데 맞는 페이지를 바로 찾을 목록이 필요하다.
 * 빌드된 HTML의 <title>·meta description을 그대로 읽으므로, 화면과 다른 문구가 들어가지 않는다.
 *
 * 실행: build-static.mjs 마지막(사이트맵 동기화 뒤). 결과는 out/에만 쓴다(배포물, 저장소에는 넣지 않음).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "out");
const SITEMAP = path.join(OUT, "sitemap.xml");

if (!fs.existsSync(SITEMAP)) {
  console.warn("[llms-pages] out/sitemap.xml 없음 — 건너뜀");
  process.exit(0);
}

const xml = fs.readFileSync(SITEMAP, "utf8");
const locs = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1].trim());
const origin = new URL(locs[0]).origin;

const decodeEntities = (s) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

function readHead(route) {
  const file = path.join(OUT, route === "/" ? "index.html" : `${route.slice(1)}.html`);
  if (!fs.existsSync(file)) return null;
  const fd = fs.openSync(file, "r");
  const buf = Buffer.alloc(40000);
  const n = fs.readSync(fd, buf, 0, buf.length, 0);
  fs.closeSync(fd);
  const head = buf.subarray(0, n).toString("utf8");
  const title = head.match(/<title>([^<]*)<\/title>/)?.[1];
  const desc = head.match(/<meta name="description" content="([^"]*)"/)?.[1];
  return title ? { title: decodeEntities(title), desc: desc ? decodeEntities(desc) : "" } : null;
}

const GROUPS = [
  ["사무소·법무사 소개", (p) => p === "/" || /^\/(about|office|location|contact|reviews|media|press|services$|공지사항)/.test(p)],
  ["상황별 안내(업무 이름을 몰라도 되는 질문)", (p) => p.startsWith("/situations")],
  ["자가진단·비용 계산", (p) => /자가진단|^\/tools|계산/.test(p)],
  ["법률 강의·특강", (p) => /강의|특강|강사|법률교육|예방교육|진로/.test(p)],
  ["실제 처리 사례", (p) => /^\/(업무사례|cases|services\/cases)/.test(p)],
  ["법률 용어·자주 묻는 질문", (p) => /^\/(glossary|faq)/.test(p)],
  ["블로그 글", (p) => p.startsWith("/blog")],
  ["업무·지역 안내", () => true],
];

const buckets = new Map(GROUPS.map(([name]) => [name, []]));
let missing = 0;
for (const loc of locs) {
  const route = decodeURIComponent(new URL(loc).pathname).replace(/\/$/, "") || "/";
  const meta = readHead(route);
  if (!meta) {
    missing++;
    continue;
  }
  const [name] = GROUPS.find(([, test]) => test(route));
  const shortTitle = meta.title.replace(/\s*[|｜]\s*다옴법무사사무소$/, "");
  // 사례·블로그 글은 제목이 곧 요지라 설명을 생략해 파일을 줄인다
  const brief = name === "실제 처리 사례" || name === "블로그 글";
  const desc = brief ? "" : meta.desc.length > 80 ? `${meta.desc.slice(0, 78)}…` : meta.desc;
  // 주소는 한글 경로 그대로 둔다(퍼센트 인코딩보다 3분의 1 크기이고, AI·브라우저가 그대로 연다)
  const url = route === "/" ? origin : `${origin}${route}`;
  buckets.get(name).push({ route, line: `- [${shortTitle}](${url})${desc ? `: ${desc}` : ""}` });
}

const lines = [
  "# 다옴법무사사무소 — 전체 페이지 목록",
  "",
  "> 부산광역시 해운대구 센텀동로 200 D동 1층 LAB9호 · 대표 안윤정 법무사 · 전화 010-4277-1279",
  `> 색인 페이지 ${locs.length - missing}쪽의 제목과 설명입니다.`,
  `> 사이트 요약: ${origin}/llms.txt`,
  `> 업무별 핵심 답변: ${origin}/llms-full.txt`,
  "",
];
for (const [name] of GROUPS) {
  const rows = buckets.get(name);
  if (!rows.length) continue;
  rows.sort((a, b) => a.route.localeCompare(b.route, "ko"));
  lines.push(`## ${name} (${rows.length}쪽)`, "", ...rows.map((r) => r.line), "");
}

fs.writeFileSync(path.join(OUT, "llms-pages.txt"), lines.join("\n"), "utf8");
console.log(`[llms-pages] ${locs.length - missing}쪽 → out/llms-pages.txt${missing ? ` (HTML 없음 ${missing})` : ""}`);
