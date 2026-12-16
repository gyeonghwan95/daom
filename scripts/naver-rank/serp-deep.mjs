#!/usr/bin/env node
/**
 * 네이버 통합검색 2쪽 이후에서 다옴 사이트·블로그가 처음 나오는 위치를 잰다(2026-12-16).
 *
 * serp-check.mjs는 1쪽(약 8개 출처)만 본다. 1쪽 밖이면 '웹밖'으로만 나와서,
 * 바로 뒤(10위권)에 있는지, 아예 걸러졌는지 구분할 수 없었다. 이 도구는 PC 통합검색의
 * 쪽 이동 주소(ssc=tab.ur.all&start=12, 32, 52 …)를 차례로 열어 출처 단위 순서를 센다.
 *
 * 2026-12-16 결과 예: '부산 상속포기 법무사' → /부산상속포기가 3쪽 7번째(통합 약 20번째),
 * '부산 상속전문 법무사' → 5쪽(약 90번째)까지 없음. 1·2쪽은 블로그·카페·지식iN이 대부분이었다.
 *
 * 순위를 올리거나 약속하는 도구가 아니다. 1쪽 밖에서 얼마나 떨어져 있는지만 잰다.
 *
 *   node scripts/naver-rank/serp-deep.mjs "부산 상속포기 법무사" "부산 상속전문 법무사"
 *   SERP_DEEP_STARTS=12,32,52 SERP_DEEP_OUT=reports/naver-rank/serp-deep-이름.json node scripts/naver-rank/serp-deep.mjs …
 *
 * 요청 하나가 검색 한 번이다. 키워드 × 쪽 수가 24를 넘지 않게 하고, serp-check와 이어서 돌릴 때는 30분 이상 쉰다.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const SITE = /xn--2j1br1na42lvxja38mk8r\.kr/;
const BLOG_ID = "law-yoon-91";

const keywords = process.argv.slice(2);
if (!keywords.length) {
  console.error('키워드를 인자로 주세요. 예: node scripts/naver-rank/serp-deep.mjs "부산 상속 법무사"');
  process.exit(1);
}
const starts = (process.env.SERP_DEEP_STARTS || "12,32,52,72").split(",").map(Number);
if (keywords.length * starts.length > 24) {
  console.error("키워드 × 쪽 수가 24를 넘습니다. 나눠서 실행하세요(네이버 차단 방지).");
  process.exit(1);
}
const outFile =
  process.env.SERP_DEEP_OUT ||
  path.join(ROOT, "reports/naver-rank", `serp-deep-${new Date().toISOString().slice(0, 10)}.json`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** 결과 제목 링크를 출처(사이트 도메인·블로그 ID·카페 ID) 단위로 순서대로 모은다. 광고·네이버 내부 링크는 뺀다. */
function organicSources(html) {
  const items = [];
  const re =
    /<a[^>]+href="(https?:\/\/[^"]+)"[^>]*data-heatmap-target="\.?[a-z]*title"|<a[^>]+data-heatmap-target="[^"]*title"[^>]*href="(https?:\/\/[^"]+)"|<a[^>]+href="(https?:\/\/[^"]+)"[^>]*data-nlog-area="urB_[a-zA-Z0-9]+\.[a-z]+\.(?:title|link)"/g;
  let m;
  while ((m = re.exec(html))) {
    const u = (m[1] || m[2] || m[3]).replace(/&amp;/g, "&");
    if (/ader\.naver|search\.naver\.com/.test(u)) continue;
    const host = u.replace(/^https?:\/\/(www\.|m\.)?/, "").split("/")[0];
    const key = /blog\.naver/.test(u) ? `blog:${u.split("/")[3]}` : /cafe\.naver/.test(u) ? `cafe:${u.split("/")[3]}` : host;
    if (!items.find((x) => x.key === key)) items.push({ key, url: u });
  }
  return items;
}

const out = [];
const save = () => {
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify({ measuredAt: new Date().toISOString(), results: out }, null, 2));
};

for (const q of keywords) {
  const row = { keyword: q, site: null, blog: null, pages: [] };
  let before = 0;
  for (const start of starts) {
    const page = (start - 12) / 20 + 2;
    const url = `https://search.naver.com/search.naver?nso=&page=${page}&qdt=0&query=${encodeURIComponent(q)}&sm=tab_pge&ssc=tab.ur.all&start=${start}`;
    const res = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "ko-KR,ko;q=0.9" } });
    const html = await res.text();
    if (res.status !== 200 || /이용이 제한|비정상적인 검색/.test(html.slice(0, 30000))) {
      console.error(`[중단] ${q} ${page}쪽: 상태 ${res.status} — 네이버가 요청을 제한했습니다. 30분 이상 쉰 뒤 다시 실행하세요.`);
      out.push(row);
      save();
      process.exit(2);
    }
    const items = organicSources(html);
    const siteAt = items.findIndex((x) => SITE.test(x.url));
    const blogAt = items.findIndex((x) => x.key === `blog:${BLOG_ID}`);
    const sitePage = siteAt >= 0 ? decodeURIComponent(items[siteAt].url.split(".kr")[1] || "/") : null;
    row.pages.push({ page, start, sources: items.length, siteAt: siteAt >= 0 ? siteAt + 1 : null, sitePage, blogAt: blogAt >= 0 ? blogAt + 1 : null, first5: items.slice(0, 5).map((x) => x.key) });
    if (siteAt >= 0 && !row.site) row.site = { page, approxRank: before + siteAt + 1, path: sitePage };
    if (blogAt >= 0 && !row.blog) row.blog = { page, approxRank: before + blogAt + 1 };
    before += items.length;
    console.log(`${q.padEnd(18)} ${page}쪽 출처 ${String(items.length).padStart(2)} · 사이트 ${siteAt >= 0 ? `${siteAt + 1}번째 ${sitePage}` : "-"} · 블로그 ${blogAt >= 0 ? `${blogAt + 1}번째` : "-"}`);
    if (row.site) break;
    await sleep(9000 + Math.random() * 5000);
  }
  out.push(row);
  await sleep(9000 + Math.random() * 5000);
}
save();
console.log(`저장: ${path.relative(ROOT, outFile)}`);
