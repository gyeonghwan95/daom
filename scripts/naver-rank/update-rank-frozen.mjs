#!/usr/bin/env node
/**
 * 순위 잠금 목록(src/data/seo/rank-frozen-paths.ts)을 측정 원본에 맞춘다(2026-12-27).
 *
 *   node scripts/naver-rank/update-rank-frozen.mjs --check   # 빠진 페이지만 보여 주고, 있으면 1로 끝난다
 *   node scripts/naver-rank/update-rank-frozen.mjs           # 빠진 페이지를 더해 다시 쓴다
 *
 * 더하기만 한다. 목록에서 빼는 일은 사용자 확인 뒤 손으로 한다.
 *
 * 기준일(BASELINE_UNTIL)까지 잰 것만 본다. 이 목록의 페이지는 '2026-12-27 개편 전 화면'을 그대로 내보내므로,
 * 개편이 배포된 뒤 새 화면으로 순위에 오른 페이지를 넣으면 오히려 순위가 있는 화면이 옛것으로 되돌아간다.
 * 배포 뒤에 순위가 생긴 페이지까지 살펴야 할 때는 --measured로 전체 목록을 뽑아 전후 비교에 쓴다.
 *   node scripts/naver-rank/update-rank-frozen.mjs --measured > 측정에나온페이지.txt
 *
 * 실제로 있는 페이지인지는 scripts/output/seo-paths.json(빌드 때 만드는 전체 주소 목록)으로 가린다.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { measuredPages, normalizePath } from "./lib/measured-pages.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
/** 2026-12-27 개편이 운영에 나가기 전에 잰 마지막 날. 배포가 늦어져 그 사이 다시 쟀으면 그날로 옮긴다. */
export const BASELINE_UNTIL = "2026-12-28";
const LIST = path.join(ROOT, "src/data/seo/rank-frozen-paths.ts");

/** RANK_FROZEN_PATHS 한 목록의 시작과 끝. 뒤에 있는 다른 목록(UNMEASURED_PATHS 등)과 섞지 않는다 */
function frozenRange(source) {
  const start = source.indexOf("new Set([", source.indexOf("export const RANK_FROZEN_PATHS")) + "new Set([".length;
  return [start, source.indexOf("]);", start)];
}

export function readFrozen(source = fs.readFileSync(LIST, "utf8")) {
  return new Set([...source.slice(...frozenRange(source)).matchAll(/^\s+"(\/[^"]*)",\r?$/gm)].map((m) => m[1]));
}

function existingPages() {
  const json = JSON.parse(fs.readFileSync(path.join(ROOT, "scripts/output/seo-paths.json"), "utf8"));
  const set = new Set();
  const walk = (v) => {
    if (typeof v === "string") {
      if (v.startsWith("/")) set.add(normalizePath(v));
    } else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") Object.values(v).forEach(walk);
  };
  walk(json);
  return set;
}

/** 측정에 나왔는데 잠금 목록에 없는, 지금 있는 페이지 */
export function missingFrozen() {
  const frozen = readFrozen();
  const exists = existingPages();
  return [...measuredPages(ROOT, { until: BASELINE_UNTIL })].filter((p) => !frozen.has(p) && exists.has(p)).sort((a, b) => a.localeCompare(b, "ko"));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.includes("--measured")) {
    const exists = existingPages();
    console.log([...measuredPages(ROOT)].filter((p) => exists.has(p)).sort((a, b) => a.localeCompare(b, "ko")).join("\n"));
    process.exit(0);
  }
  const missing = missingFrozen();
  console.log(`잠금 ${readFrozen().size}쪽 · 측정에 나왔는데 빠진 ${missing.length}쪽`);
  if (process.argv.includes("--check")) {
    for (const p of missing) console.log(`  ${p}`);
    process.exit(missing.length ? 1 : 0);
  }
  if (missing.length) {
    const source = fs.readFileSync(LIST, "utf8");
    const eol = source.includes("\r\n") ? "\r\n" : "\n";
    const all = [...readFrozen(source), ...missing].sort((a, b) => a.localeCompare(b, "ko"));
    const [start, end] = frozenRange(source);
    // 새로 순위가 확인된 페이지는 '아직 안 잰 페이지' 목록에서 뺀다
    const rest = missing.reduce((text, p) => text.replace(`  "${p}",${eol}`, ""), source.slice(end));
    fs.writeFileSync(LIST, `${source.slice(0, start)}${eol}${all.map((p) => `  "${p}",`).join(eol)}${eol}${rest}`);
    console.log(`→ ${all.length}쪽으로 갱신했습니다.`);
  }
}
