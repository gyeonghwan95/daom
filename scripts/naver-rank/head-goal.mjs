#!/usr/bin/env node
/**
 * 머리 검색어 1위 점검(2026-12-19).
 *
 * 검색어마다 네이버 모바일 화면을 카드 단위로 읽어 다음을 한 표로 낸다.
 *   1) 지도(플레이스) 순위, AI 브리핑·관련질문이 출처로 쓴 다옴 문서와 네이버가 뽑아 간 소개 문장
 *   2) 웹 결과에서 다옴 사이트·블로그 카드의 위치(위에서 몇 번째 카드인지)와 실제로 뜬 문서
 *   3) 뜬 문서가 담당 문서와 같은지(의도 일치)
 *   4) 다옴보다 위에 있는 카드 목록 — 종류(사이트·블로그·카페·지식iN)·이름·제목·날짜
 *   5) 담당 페이지의 '1위 자질' 점검표 — out/ 빌드 결과에서 제목·H1·설명·색인·canonical·첫 문단·구조화 데이터·사이트맵
 *
 * 네이버 순위는 누구도 약속할 수 없다. 이 도구는 1위까지 무엇이 가로막는지와,
 * 사이트 쪽에서 1위 자질을 갖췄는지를 같은 방법으로 반복해 재는 도구다.
 *
 *   node scripts/naver-rank/head-goal.mjs                        # 대상 목록 전체를 지금 잰다(22개)
 *   node scripts/naver-rank/head-goal.mjs --from <폴더>           # 저장해 둔 검색 화면(NN-검색어.html)으로 다시 계산(요청 없음)
 *   node scripts/naver-rank/head-goal.mjs --only "부산 법무사,부산 상속 법무사"
 *   node scripts/naver-rank/head-goal.mjs --save <폴더>           # 이번에 받은 검색 화면을 저장
 *   node scripts/naver-rank/head-goal.mjs --strict                # 사용자 지정 검색어 중 하나라도 1위가 아니면 종료 코드 1
 *
 * 결과: reports/naver-rank/head-goal-YYYY-MM-DD.json·.md
 * 네이버는 짧은 시간에 요청이 많으면 막는다. 한 번에 24개 이하, 검색어 사이 9~14초, 다른 측정과는 30분 이상 띄운다.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseSerp, cardLine, PLACE_ID } from "./lib/serp-cards.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const argv = process.argv.slice(2);
const opt = (name) => {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : undefined;
};
const fromDir = opt("--from");
const saveDir = opt("--save");
const only = opt("--only")?.split(",").map((s) => s.trim()).filter(Boolean);
const strict = argv.includes("--strict");
const targetsFile = opt("--targets") || path.join(ROOT, "scripts/naver-rank/head-goal-targets.json");

const owners = JSON.parse(fs.readFileSync(path.join(ROOT, "seo/keyword-map.json"), "utf8")).queries;
const norm = (s) => s.replace(/\s+/g, "");
const ownerOf = (q) => {
  const hit = Object.entries(owners).find(([k]) => norm(k) === norm(q));
  return hit ? hit[1] : null;
};

let targets = JSON.parse(fs.readFileSync(targetsFile, "utf8")).keywords;
if (only) targets = targets.filter((t) => only.some((o) => norm(o) === norm(t.keyword)));
if (!fromDir && targets.length > 24) {
  console.error("한 번에 24개 이하로 나눠 실행하세요(네이버 차단 방지). --only로 고를 수 있습니다.");
  process.exit(1);
}

const UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fileKey = (q) => q.replace(/\s+/g, "_");

async function loadHtml(q, i) {
  if (fromDir) {
    const f = fs.readdirSync(fromDir).find((n) => n.replace(/^\d+-/, "").replace(/\.html$/, "") === fileKey(q));
    return f ? fs.readFileSync(path.join(fromDir, f), "utf8") : null;
  }
  const res = await fetch(`https://m.search.naver.com/search.naver?query=${encodeURIComponent(q)}`, {
    headers: { "User-Agent": UA, "Accept-Language": "ko-KR,ko;q=0.9", Accept: "text/html" },
  });
  const html = await res.text();
  if (res.status !== 200 || /이용이 제한|비정상적인 검색/.test(html.slice(0, 20000))) {
    throw new Error(`네이버가 요청을 제한했습니다(상태 ${res.status}). 30분 이상 쉰 뒤 --only로 남은 검색어만 다시 재세요.`);
  }
  if (saveDir) {
    fs.mkdirSync(saveDir, { recursive: true });
    fs.writeFileSync(path.join(saveDir, `${String(i + 1).padStart(2, "0")}-${fileKey(q)}.html`), html);
  }
  return html;
}

// ── 사이트 쪽 '1위 자질' 점검 ────────────────────────────────────────────
const decodeHtml = (s) =>
  s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ");
const sitemapText = (() => {
  const dir = path.join(ROOT, "public/sitemaps");
  if (!fs.existsSync(dir)) return "";
  return fs.readdirSync(dir).filter((f) => f.endsWith(".xml")).map((f) => fs.readFileSync(path.join(dir, f), "utf8")).join("\n");
})();
const ORIGIN = "https://xn--2j1br1na42lvxja38mk8r.kr";

function readiness(target, keyword) {
  const file = target === "/" ? path.join(ROOT, "out/index.html") : path.join(ROOT, "out", `${target.slice(1)}.html`);
  if (!fs.existsSync(file)) return { score: 0, total: 0, checks: [{ ok: false, label: "빌드 결과(out/)에 페이지가 없음 — npm run build 뒤 다시 실행" }] };
  const h = fs.readFileSync(file, "utf8");
  const g = (re) => decodeHtml((h.match(re) || [])[1] || "");
  const title = g(/<title>([^<]*)<\/title>/);
  const desc = g(/<meta name="description" content="([^"]*)"/);
  const canonical = decodeURIComponent(g(/<link rel="canonical" href="([^"]*)"/));
  const robots = g(/<meta name="robots" content="([^"]*)"/);
  const h1 = g(/<h1[^>]*>([\s\S]*?)<\/h1>/).replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
  const afterH1 = h.slice(Math.max(0, h.search(/<h1[\s>]/)));
  // H1 바로 밑이 짧은 부제(홈 등)인 화면이 있어, H1 뒤 앞쪽 문단 3개 가운데 가장 긴 것을 본다
  const firstP = [...afterH1.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].slice(0, 3)
    .map((m) => decodeHtml(m[1].replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim())
    .sort((x, y) => y.length - x.length)[0] || "";
  const text = decodeHtml(h.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<style[\s\S]*?<\/style>/gi, "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ");
  // '부산상속법무사'처럼 붙여 쓴 검색어는 흔한 낱말로 나눠 본다
  const parts = keyword.split(/\s+/).filter(Boolean);
  const tokens = parts.length > 1 ? parts : /^부산/.test(keyword) ? ["부산", ...splitJoined(keyword)] : parts;
  const hasAll = (s) => {
    const n = norm(s);
    return tokens.every((t) => n.includes(t));
  };
  const loc = encodeURI(`${ORIGIN}${target === "/" ? "" : target}`);
  const inSitemap = new RegExp(`<loc>${loc.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/?</loc>\\s*<lastmod>`).test(sitemapText);
  const checks = [
    { ok: /index/.test(robots) && !/noindex/.test(robots), label: "색인 허용(robots)" },
    { ok: canonical.replace(/\/$/, "") === `${ORIGIN}${target === "/" ? "" : target}`, label: "canonical이 자기 주소" },
    { ok: hasAll(title), label: `제목에 검색어 낱말 모두 — 「${title.slice(0, 40)}」` },
    { ok: norm(title).startsWith(norm(keyword)) || norm(title).startsWith(norm(keyword.split(/\s+/).slice(0, 2).join(""))), label: "제목이 검색어(또는 앞 두 낱말)로 시작" },
    { ok: hasAll(h1), label: `H1에 검색어 낱말 모두 — 「${h1.slice(0, 40)}」` },
    { ok: hasAll(desc), label: "설명(description)에 검색어 낱말 모두" },
    { ok: /법무사/.test(firstP + h1) && firstP.length >= 40, label: "H1 바로 뒤 앞쪽 문단이 답으로 시작(40자 이상)" },
    { ok: /"@type":"(LegalService|Organization|LocalBusiness)"/.test(h) || /"@type":\["LegalService"/.test(h), label: "사무소 구조화 데이터(LegalService·Organization)" },
    { ok: /"@type":"FAQPage"/.test(h), label: "자주 묻는 질문 구조화 데이터(FAQPage)" },
    { ok: /010-4277-1279|051-/.test(text) && /센텀동로|해운대/.test(text), label: "본문에 전화·주소(사무소 정보)" },
    { ok: text.length >= 3000, label: `본문 3,000자 이상(${text.length.toLocaleString("ko-KR")}자)` },
    { ok: inSitemap, label: "사이트맵에 lastmod와 함께 등록" },
  ];
  return { score: checks.filter((c) => c.ok).length, total: checks.length, checks, title, h1 };
}

/** '부산상속포기법무사' → ['상속포기','법무사'] 처럼 흔한 낱말로 나눈다(점검용) */
function splitJoined(q) {
  const words = ["상속포기", "상속전문", "상속등기", "한정승인", "개인회생", "법무사", "상속", "상담", "사무소", "추천", "비용", "전문"];
  const out = [];
  let rest = norm(q).replace(/^부산/, "");
  while (rest) {
    const w = words.find((x) => rest.startsWith(x));
    if (!w) break;
    out.push(w);
    rest = rest.slice(w.length);
  }
  return out.length ? out : [norm(q).replace(/^부산/, "")];
}

// ── 측정 ───────────────────────────────────────────────────────────────
const rows = [];
for (const [i, t] of targets.entries()) {
  const map = ownerOf(t.keyword);
  const target = t.target || map?.owner || null;
  const accept = new Set([target, ...(t.accept || []), ...((map?.supporting) || [])].filter(Boolean));
  let html;
  try {
    html = await loadHtml(t.keyword, i);
  } catch (e) {
    console.error(`[중단] ${t.keyword}: ${e.message}`);
    break;
  }
  if (!html) {
    console.error(`[건너뜀] ${t.keyword}: 저장된 화면이 없습니다.`);
    continue;
  }
  const s = parseSerp(html);
  const oursSite = s.cards.filter((c) => c.oursSite);
  const oursBlog = s.cards.filter((c) => c.ours && !c.oursSite);
  const firstOurs = s.cards.find((c) => c.ours);
  const above = firstOurs ? s.cards.filter((c) => c.pos < firstOurs.pos) : s.cards.slice(0, 10);
  const isOurs = (x) => x.source.kind === "site" && /xn--2j1br1na42lvxja38mk8r/.test(x.url);
  const aibOurs = [...new Set(s.aib.sources.filter(isOurs).map((x) => x.source.page))];
  // 관련질문 칸: 출처 가운데 다옴 글과, 네이버가 그 글의 소개로 뽑아 간 문장
  const relatedOurs = [...new Map(s.related.sources.filter(isOurs).map((x) => [x.source.page, { page: x.source.page, excerpt: x.excerpt }])).values()];
  const shownPage = oursSite[0]?.source.page ?? null;
  const row = {
    keyword: t.keyword,
    userListed: !!t.userListed,
    target,
    placeRank: s.places.includes(PLACE_ID) ? s.places.indexOf(PLACE_ID) + 1 : null,
    placeCount: s.places.length,
    aibShown: s.aib.shown,
    aibOurs,
    aibBlog: s.aib.sources.some((x) => x.source.group === "blog:law-yoon-91"),
    aibOthers: [...new Set(s.aib.sources.filter((x) => !/xn--2j1br1na42lvxja38mk8r/.test(x.url)).map((x) => x.name))].slice(0, 6),
    relatedShown: s.related.shown,
    relatedOurs,
    relatedCount: { ours: s.related.sources.filter(isOurs).length, all: s.related.sources.length },
    firstPos: firstOurs?.pos ?? null,
    firstKind: firstOurs ? (firstOurs.oursSite ? "사이트" : "블로그") : null,
    sitePos: oursSite[0]?.pos ?? null,
    shownPage,
    siteCards: oursSite.map((c) => ({ pos: c.pos, page: c.source.page, title: c.title, date: c.date })),
    blogCards: oursBlog.map((c) => ({ pos: c.pos, title: c.title, date: c.date })),
    intent: shownPage == null ? null : shownPage === target ? "담당" : accept.has(shownPage) ? "허용" : "불일치",
    cardCount: s.cards.length,
    above: above.map((c) => ({ pos: c.pos, kind: c.kindLabel, name: c.brand || c.source.group, title: c.title, date: c.date, home: c.isHome, url: c.url })),
    aboveByKind: above.reduce((m, c) => ((m[c.kindLabel] = (m[c.kindLabel] || 0) + 1), m), {}),
    readiness: target ? readiness(target, t.keyword) : null,
  };
  row.verdict = row.firstPos === 1 ? "1위" : row.firstPos ? `${row.firstPos}번째 카드` : "1쪽 밖";
  rows.push(row);
  const bits = [
    row.placeRank ? `지도 ${row.placeRank}위` : `지도 밖(${row.placeCount}곳)`,
    row.aibOurs.length || row.aibBlog ? `AI브리핑 인용 ${row.aibOurs.join(",")}${row.aibBlog ? " +블로그" : ""}` : row.aibShown ? "AI브리핑 미인용" : "AI브리핑 없음",
    row.relatedShown ? `관련질문 출처 ${row.relatedCount.all}건 중 다옴 ${row.relatedCount.ours}건` : "",
    row.sitePos ? `사이트 ${row.sitePos}번째 ${shownPage} (${row.intent})` : "사이트 1쪽 밖",
    row.blogCards.length ? `블로그 ${row.blogCards.map((b) => b.pos).join("·")}번째` : "",
    row.readiness ? `자질 ${row.readiness.score}/${row.readiness.total}` : "",
  ].filter(Boolean);
  console.log(`${String(i + 1).padStart(2)} ${t.keyword.padEnd(14)} ${row.verdict.padEnd(8)} ${bits.join(" · ")}`);
  if (!fromDir) await sleep(9000 + Math.random() * 5000);
}

// ── 보고서 ─────────────────────────────────────────────────────────────
const day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const base = opt("--out") || path.join(ROOT, "reports/naver-rank", `head-goal-${day}`);
fs.mkdirSync(path.dirname(base), { recursive: true });
fs.writeFileSync(`${base}.json`, JSON.stringify({ measuredAt: new Date().toISOString(), source: fromDir ? "saved-html" : "live", rows }, null, 2));

const md = [];
md.push(`# 머리 검색어 1위 점검 — ${day}`, "");
md.push("네이버 순위는 누구도 약속할 수 없습니다. 이 표는 1위까지 무엇이 가로막는지와 담당 페이지가 1위 자질을 갖췄는지를 보여 줍니다.", "");
md.push("| 검색어 | 판정 | 지도 | AI 브리핑 | 다옴 사이트 카드 | 의도 | 위에 있는 카드 | 자질 |", "|---|---|---|---|---|---|---|---|");
for (const r of rows) {
  const ab = Object.entries(r.aboveByKind).map(([k, n]) => `${k} ${n}`).join(", ") || "—";
  md.push(
    `| ${r.userListed ? "**" + r.keyword + "**" : r.keyword} | ${r.verdict} | ${r.placeRank ? r.placeRank + "위" : "밖"} | ${r.aibOurs.length ? "인용 " + r.aibOurs.join(", ") : r.aibShown ? "미인용" : "없음"} | ${r.siteCards.map((c) => `${c.pos}번째 ${c.page}`).join("<br>") || "1쪽 밖"} | ${r.intent ?? "—"} | ${ab} | ${r.readiness ? `${r.readiness.score}/${r.readiness.total}` : "—"} |`,
  );
}
md.push("");
for (const r of rows) {
  md.push(`## ${r.keyword} — ${r.verdict}`, "");
  md.push(`- 담당 문서: ${r.target ?? "없음"}${r.shownPage ? ` · 실제로 뜬 다옴 문서: ${r.shownPage} (${r.intent})` : ""}`);
  if (r.aibShown) md.push(`- AI 브리핑: ${r.aibOurs.length ? `다옴 인용 ${r.aibOurs.join(", ")}` : "다옴 미인용"}${r.aibOthers.length ? ` · 다른 출처 ${r.aibOthers.join(", ")}` : ""}`);
  if (r.relatedShown) {
    md.push(`- 관련질문: 출처 ${r.relatedCount.all}건 중 다옴 ${r.relatedCount.ours}건`);
    for (const x of r.relatedOurs) md.push(`  - ${x.page} — 네이버가 뽑은 소개: 「${x.excerpt.slice(0, 80)}」`);
  }
  md.push(`- ${r.firstPos ? "다옴보다 위에 있는 카드" : "1쪽 카드(위에서 10개)"}:`);
  for (const a of r.above) md.push(`  - ${a.pos}. [${a.kind}${a.home ? "·홈" : ""}] ${a.name} — ${a.title || "(제목 없음)"}${a.date ? ` · ${a.date}` : ""}`);
  if (r.readiness) {
    const miss = r.readiness.checks.filter((c) => !c.ok);
    md.push(`- 담당 페이지 자질 ${r.readiness.score}/${r.readiness.total}${miss.length ? ` — 부족: ${miss.map((c) => c.label).join(" / ")}` : " — 모두 갖춤"}`);
  }
  md.push("");
}
fs.writeFileSync(`${base}.md`, md.join("\n"));
const listed = rows.filter((r) => r.userListed);
const won = listed.filter((r) => r.firstPos === 1).length;
console.log(`\n사용자 지정 ${listed.length}개 중 1위 ${won}개 · 전체 ${rows.length}개 중 1위 ${rows.filter((r) => r.firstPos === 1).length}개`);
// 홈 제목 변경(2026-12-19) 같은 수정 뒤 이미 1·2위이던 검색어가 떨어지지 않았는지 본다(대상 파일의 guard: true)
const guards = targets.filter((t) => t.guard).map((t) => rows.find((r) => r.keyword === t.keyword)).filter(Boolean);
if (guards.length) console.log(`감시 검색어: ${guards.map((r) => `${r.keyword} ${r.verdict}`).join(" · ")}`);
console.log(`저장: ${path.relative(ROOT, base)}.json / .md`);
if (strict && won < listed.length) process.exit(1);
