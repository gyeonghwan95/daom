/**
 * out/의 모든 HTML이 글 순서 계약을 지키는지 검사한다(규칙: scripts/lib/html-order-contract.mjs).
 * 빌드 끝에 자동으로 돈다. 직접: node scripts/check-seo-dom-order.mjs
 *
 * 2026-12-27: 대표 11쪽 표본 검사를 전체 검사로 바꿨다. 대표 페이지가 빌드에서 빠지면 그것도 실패로 본다.
 */
import fs from "node:fs";
import path from "node:path";
import { checkHtmlOrder, isContentPage } from "./lib/html-order-contract.mjs";

const OUT = path.join(process.cwd(), "out");
const SKIP_DIRS = new Set(["_next", "_img", "image", "images", "video", "fonts", "admin"]);
const MUST_EXIST = [
  "index",
  "부산법무사",
  "부산법무사추천",
  "부산법무사상담",
  "부산상속법무사",
  "부산상속포기",
  "부산등기법무사",
  "부산개인회생",
  "부산개인회생법무사",
  "개인회생파산",
  "상속",
];
const MAX_EXAMPLES = 8;

/** 순위 잠금 페이지(rank-frozen-paths.ts의 세 목록)는 예전 순서를 바꾸지 않으므로 링크 줄 규칙만 뺀다 */
const FROZEN_SOURCE = fs.readFileSync(path.join(process.cwd(), "src/data/seo/rank-frozen-paths.ts"), "utf8");
const FROZEN = new Set([...FROZEN_SOURCE.matchAll(/^\s+"(\/[^"]*)"(?:,|: \{.*\},)\r?$/gm)].map((m) => m[1]));
if (FROZEN.size < 100) {
  console.error(`[seo-dom] 순위 잠금 목록을 읽지 못했습니다(${FROZEN.size}쪽)`);
  process.exit(1);
}

/** 제목 앞에 '부산이 아니어도…'를 두지 않는 글(local-lead-paths.ts) */
const LOCAL_LEAD = new Set(
  [...fs.readFileSync(path.join(process.cwd(), "src/data/seo/local-lead-paths.ts"), "utf8").matchAll(/^\s+"(\/[^"]*)",\r?$/gm)].map((m) => m[1]),
);
if (LOCAL_LEAD.size === 0) {
  console.error("[seo-dom] local-lead-paths 목록을 읽지 못했습니다");
  process.exit(1);
}

function listHtml(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) listHtml(path.join(dir, entry.name), acc);
    } else if (entry.name.endsWith(".html")) acc.push(path.join(dir, entry.name));
  }
  return acc;
}

if (!fs.existsSync(OUT)) {
  console.error("[seo-dom] out/이 없습니다. 먼저 빌드하세요.");
  process.exit(1);
}

const missing = MUST_EXIST.filter(
  (name) => !fs.existsSync(path.join(OUT, `${name}.html`)) && !fs.existsSync(path.join(OUT, name, "index.html")),
);
const broken = new Map();
let checked = 0;
let skipped = 0;
for (const file of listHtml(OUT)) {
  const html = fs.readFileSync(file, "utf8");
  if (!isContentPage(html)) {
    skipped += 1;
    continue;
  }
  checked += 1;
  const page = path.relative(OUT, file).replaceAll("\\", "/").replace(/\.html$/, "");
  const ignore = FROZEN.has(`/${page}`) ? ["answer-before-related-links"] : [];
  const localLead = LOCAL_LEAD.delete(`/${page}`);
  for (const { rule, message } of checkHtmlOrder(html, { ignore, localLead })) {
    if (!broken.has(rule)) broken.set(rule, { message, pages: [] });
    broken.get(rule).pages.push(page);
  }
}

// 목록에만 있고 빌드에는 없는 글
for (const page of LOCAL_LEAD) missing.push(page.slice(1));
for (const name of missing) console.error(`[seo-dom] 대표 페이지 없음: /${name}`);
for (const [rule, { message, pages }] of broken) {
  const more = pages.length > MAX_EXAMPLES ? ` 외 ${pages.length - MAX_EXAMPLES}쪽` : "";
  console.error(`[seo-dom] ${rule}: ${message} — ${pages.length}쪽\n  ${pages.slice(0, MAX_EXAMPLES).join(", ")}${more}`);
}
if (missing.length || broken.size || checked === 0) process.exit(1);
console.log(`[seo-dom] ${checked}쪽 글 순서 정상(본문 없는 ${skipped}쪽 제외)`);
