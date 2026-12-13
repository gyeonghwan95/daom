#!/usr/bin/env node
/**
 * 긴 검색어 목록을 네이버 차단 없이 끝까지 재는 실행기(2026-12-13).
 *
 * serp-check.mjs를 묶음(기본 24개)으로 나눠 차례로 돌리고, 묶음 사이에 쉰다(기본 35분).
 * 네이버가 막으면(serp-check가 '[중단]'을 남기면) 40분 쉬고 남은 검색어부터 이어서 잰다.
 * 끝나면 묶음 결과를 하나로 합쳐 SERP_OUT(기본 reports/naver-rank/serp-날짜-all.json)에 저장한다.
 *
 * 순위를 올리거나 약속하는 도구가 아니다. 같은 방법으로 지금 위치를 다시 재는 도구다.
 *
 *   node scripts/naver-rank/serp-batches.mjs 목록1.txt [목록2.txt ...]
 *   SERP_BATCH=24 SERP_GAP_MIN=35 SERP_OUT=reports/naver-rank/serp-2026-12-13-all.json node scripts/naver-rank/serp-batches.mjs 목록.txt
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const files = process.argv.slice(2);
if (!files.length) {
  console.error("검색어 목록 파일을 하나 이상 주세요.");
  process.exit(1);
}
const BATCH = Math.min(Number(process.env.SERP_BATCH || 24), 30);
const GAP_MIN = Number(process.env.SERP_GAP_MIN || 35);
const BLOCK_WAIT_MIN = Number(process.env.SERP_BLOCK_WAIT_MIN || 40);
const today = new Date().toISOString().slice(0, 10);
const outFile = process.env.SERP_OUT || path.join(ROOT, "reports/naver-rank", `serp-${today}-all.json`);
const partDir = path.join(path.dirname(outFile), `${path.basename(outFile, ".json")}-parts`);
fs.mkdirSync(partDir, { recursive: true });

const norm = (s) => s.replace(/\s+/g, " ").trim();
const keywords = [
  ...new Set(
    files.flatMap((f) =>
      fs
        .readFileSync(f, "utf8")
        .split(/\r?\n/)
        .map((s) => norm(s.replace(/#.*/, "")))
        .filter(Boolean),
    ),
  ),
];

/** 이미 잰 검색어(중간에 멈췄다가 다시 실행해도 이어서 잰다) */
function measured() {
  const done = new Map();
  for (const f of fs.readdirSync(partDir).filter((x) => x.endsWith(".json")).sort()) {
    try {
      for (const r of JSON.parse(fs.readFileSync(path.join(partDir, f), "utf8")).results) done.set(norm(r.keyword), r);
    } catch {
      /* 쓰는 중이던 파일은 건너뛴다 */
    }
  }
  return done;
}

const sleepMin = (min) => {
  const until = new Date(Date.now() + min * 60000);
  console.log(`  … ${min}분 쉼(${until.toLocaleTimeString("ko-KR")}까지)`);
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, min * 60000);
};

console.log(`검색어 ${keywords.length}개 · 묶음 ${BATCH}개 · 묶음 사이 ${GAP_MIN}분`);
let part = fs.readdirSync(partDir).length;
for (;;) {
  const done = measured();
  const left = keywords.filter((k) => !done.has(k));
  if (!left.length) break;
  const batch = left.slice(0, BATCH);
  part += 1;
  const partFile = path.join(partDir, `part-${String(part).padStart(2, "0")}.json`);
  console.log(`\n[묶음 ${part}] ${batch.length}개 (남은 ${left.length}개) ${new Date().toLocaleTimeString("ko-KR")}`);
  const run = spawnSync(process.execPath, [path.join(ROOT, "scripts/naver-rank/serp-check.mjs"), ...batch], {
    cwd: ROOT,
    env: { ...process.env, SERP_OUT: partFile },
    encoding: "utf8",
  });
  process.stdout.write(run.stdout || "");
  const blocked = /\[중단\]/.test(run.stderr || "");
  if (run.stderr) process.stderr.write(run.stderr);
  if (measured().size >= keywords.length) break;
  sleepMin(blocked ? BLOCK_WAIT_MIN : GAP_MIN);
}

const done = measured();
const results = keywords.map((k) => done.get(k)).filter(Boolean);
fs.writeFileSync(outFile, JSON.stringify({ measuredAt: new Date().toISOString(), results }, null, 2));
const web1 = results.filter((r) => r.webRank === 1).length;
const aib = results.filter((r) => r.aibSite.length || r.aibBlog).length;
const none = results.filter((r) => !r.webRank && !r.aibSite.length && !r.aibBlog && !r.placeRank).length;
const mismatch = results.filter((r) => r.intentMatch === false).length;
console.log(
  `\n합계 ${results.length}개 · 웹 1위 ${web1} · AI브리핑 인용 ${aib} · 어디에도 없음 ${none} · 의도 불일치 ${mismatch}\n저장: ${path.relative(ROOT, outFile)}`,
);
