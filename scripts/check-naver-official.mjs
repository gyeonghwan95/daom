/**
 * 홈이 네이버 서치어드바이저 공식 가이드를 지키는지 검사한다(규칙: scripts/lib/naver-official-rules.mjs).
 * 빌드 끝에 자동으로 돈다. 직접: npm run check:naver-official
 */
import fs from "node:fs";
import path from "node:path";
import { checkNaverOfficial } from "./lib/naver-official-rules.mjs";

const ROOT = process.cwd();
const file = path.join(ROOT, "out/index.html");
if (!fs.existsSync(file)) {
  console.error("[naver-official] out/index.html이 없습니다. 먼저 빌드하세요.");
  process.exit(1);
}
const lock = JSON.parse(fs.readFileSync(path.join(ROOT, "seo/home-head-lock.json"), "utf8"));
const today = new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
const problems = checkNaverOfficial(fs.readFileSync(file, "utf8"), { brand: "다옴법무사사무소", lock, today });
for (const { rule, message, source } of problems) console.error(`[naver-official] ${rule}: ${message}\n  근거 ${source}`);
if (problems.length) process.exit(1);
console.log(`[naver-official] 홈이 공식 가이드 기준에 맞습니다(제목·설명 고정 ${lock.until}까지)`);
