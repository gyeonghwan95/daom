#!/usr/bin/env node
/**
 * 핵심 밑줄 전수 점검 — 빌드된 out/의 모든 페이지를 실제 브라우저로 열어, 화면(KeyLines.tsx)과 같은 함수로
 * 문장을 읽고 고른 뒤 밑줄 개수 분포와 밑줄이 0~1개인 약한 페이지 목록을 낸다.
 *
 *   node scripts/audit-key-lines.mjs             말뭉치를 새로 뽑고 점검(out/이 바뀌었을 때)
 *   node scripts/audit-key-lines.mjs --cached    뽑아 둔 말뭉치로 점수 규칙만 다시 재기
 *   … --json=파일                               페이지별 결과를 파일로
 *   … --weak                                    약한 페이지의 후보 문장과 떨어진 문장까지 출력
 */
import fs from "node:fs";
import path from "node:path";
import { build } from "esbuild";
import { launchChrome, serveOut } from "./lib/headless-chrome.mjs";
import { createSummaryMatcher, pickKeyLines, scoreSentence, KEY_LINE_LIMITS } from "../src/lib/readability/key-lines.ts";
import { askGroups, scoreText } from "../src/lib/readability/page-ask.ts";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, "out");
const CACHE = path.join(ROOT, ".cache/key-lines-corpus.json");
const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const value = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);

/** KeyLines.tsx의 PATH_SKIP을 그대로 읽는다 — 두 곳이 어긋나지 않게 */
const component = fs.readFileSync(path.join(ROOT, "src/components/readability/KeyLines.tsx"), "utf8");
const skipSource = /const PATH_SKIP =\s*\/(.+)\/;/.exec(component)?.[1];
if (!skipSource) throw new Error("KeyLines.tsx에서 PATH_SKIP을 찾지 못했습니다.");
const PATH_SKIP = new RegExp(skipSource);

function pages() {
  const list = [];
  (function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== "_next" && entry.name !== "admin") walk(full);
      } else if (entry.name.endsWith(".html")) {
        const rel = `/${path.relative(OUT, full).replaceAll(path.sep, "/").replace(/\.html$/, "").replace(/(^|\/)index$/, "")}`;
        if (/^\/(?:404|_not-found|google|naver)/.test(rel)) continue;
        const html = fs.readFileSync(full, "utf8");
        if (!html.includes('id="main-content"')) continue;
        list.push({ path: rel, noindex: /<meta name="robots" content="[^"]*noindex/.test(html) });
      }
    }
  })(OUT);
  return list;
}

/** 브라우저 안에서 도는 추출기 — body-dom.ts를 묶어 window.__extract로 둔다 */
const EXTRACT = `
import { bodyBlocks, readBlock, sectionsOf, wrappableSentences } from "./src/lib/readability/body-dom.ts";
const clean = (el) => (el?.textContent ?? "").replace(/\\s+/g, " ").trim();
window.__extract = () => {
  const root = document.getElementById("main-content");
  if (!root) return null;
  const blocks = bodyBlocks(root);
  const sections = sectionsOf(root, blocks);
  return {
    h1: clean(root.querySelector("h1")),
    heads: [...root.querySelectorAll("h2, h3")].filter((h) => h.offsetParent !== null).map(clean),
    summaries: [...root.querySelectorAll(".article-summary__list > li, .readability-summary__item")].filter((el) => el.offsetParent !== null).map(clean),
    blocks: blocks.map((el, i) => ({ section: sections[i], sentences: wrappableSentences(readBlock(el)) })),
    tables: [...root.querySelectorAll("table")].map((t) => [...t.rows].map((r) => [...r.cells].map(clean))),
    docs: [...root.querySelectorAll(".doc-check__text")].map(clean),
    caseFile: root.querySelector("[data-case-file]")?.dataset.caseFile ?? null,
    links: [...root.querySelectorAll("p a, li a, dd a")].filter((a) => a.offsetParent !== null).length,
  };
};`;

async function extract() {
  const bundled = await build({
    stdin: { contents: EXTRACT, resolveDir: ROOT, loader: "ts" },
    bundle: true,
    write: false,
    format: "iife",
  });
  const code = bundled.outputFiles[0].text;
  const server = await serveOut(OUT);
  const chrome = await launchChrome(["--blink-settings=imagesEnabled=false"]);
  const queue = pages();
  const total = queue.length;
  const corpus = [];
  const work = async () => {
    const page = await chrome.newPage();
    await page.call("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
    // 화면 스크립트 파일은 막고(덧붙임 없는 서버 HTML 그대로) 추출기만 돌린다
    await page.call("Network.enable");
    await page.call("Network.setBlockedURLs", { urls: ["*.js", "*.woff2"] });
    for (let item = queue.shift(); item; item = queue.shift()) {
      await page.goto(server.url + encodeURI(item.path));
      const data = await page.eval(`${code};window.__extract()`);
      if (data) corpus.push({ ...item, ...data });
      if (corpus.length % 200 === 0) console.log(`  ${corpus.length}/${total}`);
    }
  };
  await Promise.all(Array.from({ length: 8 }, work));
  await chrome.close();
  server.close();
  corpus.sort((a, b) => a.path.localeCompare(b.path, "ko"));
  fs.mkdirSync(path.dirname(CACHE), { recursive: true });
  fs.writeFileSync(CACHE, JSON.stringify(corpus));
  return corpus;
}

const corpus = flag("cached") && fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, "utf8")) : await extract();
const target = corpus.filter((page) => !PATH_SKIP.test(page.path));
const results = target.map((page) => {
  const picks = pickKeyLines(page.blocks, page.summaries.length, createSummaryMatcher(page.summaries, { askGroups, scoreText }), page.summaries);
  const cands = [];
  for (const block of page.blocks) {
    for (const s of block.sentences) {
      const scored = scoreSentence(s.text);
      if (scored && scored.score > 0) cands.push({ text: s.text, ...scored });
    }
  }
  cands.sort((a, b) => b.score - a.score);
  return {
    path: page.path,
    noindex: page.noindex,
    sentences: page.blocks.reduce((n, b) => n + b.sentences.length, 0),
    picks: picks.map((p) => ({ text: p.sentence.text, kind: p.kind, score: p.score, summary: p.summary })),
    best: cands[0]?.score ?? 0,
    cands: cands.slice(0, 6),
  };
});

const dist = new Map();
for (const r of results) dist.set(r.picks.length, (dist.get(r.picks.length) ?? 0) + 1);
console.log(`점검 ${results.length}쪽(밑줄을 긋지 않는 화면 ${corpus.length - target.length}쪽 제외)`);
for (const n of [...dist.keys()].sort((a, b) => a - b)) {
  console.log(`  밑줄 ${n}개: ${String(dist.get(n)).padStart(5)}쪽  ${((dist.get(n) / results.length) * 100).toFixed(1)}%`);
}
const weak = results.filter((r) => r.picks.length < KEY_LINE_LIMITS.fillTo);
console.log(`끝 카드가 안 생기는 쪽(0~1개): ${weak.length} · 그중 최고 후보가 1점대 이하: ${weak.filter((r) => r.best < KEY_LINE_LIMITS.fillScore).length}`);
const uses = new Map();
for (const r of results) for (const p of r.picks) uses.set(p.text, (uses.get(p.text) ?? 0) + 1);
const repeated = [...uses].filter(([, n]) => n >= 8).sort((a, b) => b[1] - a[1]);
console.log(`여러 쪽에서 똑같이 뽑힌 문장(8쪽 이상): ${repeated.length}개`);
for (const [text, n] of repeated.slice(0, flag("weak") ? 60 : 12)) console.log(`  ${n}쪽  ${text}`);
if (flag("weak")) {
  for (const r of weak) {
    console.log(`\n${r.path}${r.noindex ? " (noindex)" : ""} · 문장 ${r.sentences} · 밑줄 ${r.picks.length} · 최고 ${r.best}`);
    for (const c of r.cands) console.log(`   ${c.score.toFixed(1)} ${c.kind} ${c.text}`);
  }
}
const json = value("json");
if (json) fs.writeFileSync(json, JSON.stringify(results, null, 1));
