#!/usr/bin/env node
/**
 * 네이버 모바일 통합검색 칸별 순위 측정(2026-12-06). goal-check.mjs의 후속이다.
 *
 * 왜 새로 만들었나: 2026-12 네이버 화면이 바뀌어 기존 측정기는 AI 브리핑 인용과 새 마크업의 웹 결과를 놓쳤다.
 * 예: '부산 법무사'는 AI 브리핑 출처 두 곳이 모두 다옴 사이트였는데 기존 측정기는 '순위 밖'으로 기록했다.
 *
 * 화면을 칸 단위로 나눠 각각 기록한다.
 *   - 플레이스: 지도 목록에서 다옴 플레이스(2035745096)의 순서
 *   - AI 브리핑: 출처에 다옴 사이트·블로그(law-yoon-91)가 있는지, 어떤 페이지인지
 *   - 웹 결과: 플레이스·AI 브리핑·이미지·관련질문을 뺀 블로그·카페·사이트·지식iN을 출처(사이트 도메인·블로그 ID·카페 ID) 단위로 센 순서
 *   - 의도 일치: 웹 결과에 잡힌 다옴 페이지가 seo/keyword-map.json의 담당 페이지와 같은지
 *
 * 순위를 올리거나 약속하는 도구가 아니다. 지금 어디에 있는지를 같은 방법으로 반복해 잰다.
 *
 *   node scripts/naver-rank/serp-check.mjs "부산 법무사" "부산 상속등기"
 *   SERP_KW_FILE=목록.txt SERP_OUT=reports/naver-rank/serp-이름.json node scripts/naver-rank/serp-check.mjs
 *   SERP_DUMP_DIR=폴더 를 주면 검색 화면 원본 HTML을 키워드별로 저장한다(경쟁 결과 분석용).
 *   SERP_FROM_DIR=폴더 를 주면 네이버에 요청하지 않고 저장해 둔 화면(NN-키워드.html)으로 다시 계산한다.
 *
 * 네이버는 짧은 시간에 요청이 많으면(약 110회) 막는다. 한 번에 75개 이하, 키워드당 6~10초 간격, 묶음 사이 20분 이상 쉰다.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const args = process.argv.slice(2);
const keywords = args.length
  ? args
  : fs
      .readFileSync(process.env.SERP_KW_FILE || path.join(ROOT, "scripts/naver-rank/goal-keywords.txt"), "utf8")
      .split(/\r?\n/)
      .map((s) => s.replace(/#.*/, "").trim())
      .filter(Boolean);
if (keywords.length > 75) {
  console.error("한 번에 75개 이하로 나눠 실행하세요(네이버 차단 방지).");
  process.exit(1);
}
const owners = JSON.parse(fs.readFileSync(path.join(ROOT, "seo/keyword-map.json"), "utf8")).queries;

const UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
const SITE = /xn--2j1br1na42lvxja38mk8r\.kr|다옴법무사사무소\.kr/i;
const BLOG_ID = "law-yoon-91";
const PLACE_ID = "2035745096";

/** 결과로 세지 않는 칸 — 지도·AI 브리핑·관련질문·이미지·검색 옵션·페이지 이동 */
const NON_ORGANIC = /^(ugB_pk|kwX_|fqL_|urB_im|opt$|pag$|ugB_im|nmb_|ntm_|plc_|loc_)/;

const decodeHtml = (s) =>
  s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");

function entityOf(raw) {
  let x;
  try {
    x = new URL(decodeHtml(raw).replace(/\\u002F/g, "/"));
  } catch {
    return null;
  }
  const host = x.hostname.replace(/^(m|www)\./, "");
  if (/place\.naver\.com$/.test(host)) {
    const id = (x.pathname.match(/\/(\d{5,})/) || [])[1];
    return id ? { kind: "플레이스", group: `place:${id}`, page: id } : null;
  }
  if (/^blog\.naver\.com$/.test(host)) {
    const p = x.pathname.split("/").filter(Boolean);
    const id = x.searchParams.get("blogId") || p[0];
    if (!id || /^(PostView|PostList)/.test(id)) return null;
    return { kind: "블로그", group: `blog:${id}`, page: x.searchParams.get("logNo") || p[1] || "" };
  }
  if (/^cafe\.naver\.com$/.test(host)) {
    const id = x.pathname.split("/")[1];
    return id ? { kind: "카페", group: `cafe:${id}`, page: x.pathname } : null;
  }
  if (/^kin\.naver\.com$/.test(host)) return { kind: "지식iN", group: "kin", page: x.searchParams.get("docId") || "" };
  if (/(^|\.)naver\.(com|net)$|pstatic\.net$|navercorp\.com$/.test(host)) return null;
  let page = x.pathname;
  try {
    page = decodeURIComponent(x.pathname);
  } catch {
    /* 그대로 */
  }
  return { kind: "사이트", group: `site:${host}`, page: page.replace(/(.)\/$/, "$1") || "/" };
}

function analyze(html) {
  // 칸 경계: data-slog-container="이름"
  const marks = [...html.matchAll(/data-slog-container="([^"]+)"/g)].map((m) => ({ at: m.index, name: m[1] }));
  const containerAt = (pos) => {
    let cur = null;
    for (const m of marks) {
      if (m.at > pos) break;
      cur = m.name;
    }
    return cur;
  };
  const firstOrganic = marks.find((m) => !NON_ORGANIC.test(m.name))?.at ?? Infinity;
  // 2026-12-19: AI 브리핑 상자(abL_ 등 새 칸 이름)가 firstOrganic으로 잡혀 그 안의 출처를 놓쳤다.
  // 출처는 첫 웹 결과 칸(urB_)까지 읽는다(lib/serp-cards.mjs와 같은 기준).
  const aibCut = marks.find((m) => /^urB_/.test(m.name))?.at ?? firstOrganic;

  // AI 브리핑 출처 — 첫 웹 결과 칸보다 앞에 있는 "sources" JSON
  const aibSources = [];
  for (const m of html.matchAll(/"sources":\[([\s\S]*?)\]\s*[,}]/g)) {
    if (m.index > aibCut) break;
    for (const s of m[1].matchAll(/"sourceName":"([^"]*)"[\s\S]*?"url":"(https?:[^"]+)"/g)) {
      const e = entityOf(s[2]);
      if (e) aibSources.push({ name: s[1], ...e });
    }
  }
  const aibShown = /fds-aib/.test(html.slice(0, aibCut === Infinity ? html.length : aibCut));

  // 플레이스·웹 결과 — 화면 순서대로
  const places = [];
  const organic = [];
  const seen = new Set();
  for (const m of html.matchAll(/href="(https?:\/\/[^"]+)"([^>]*)>([^<]{0,120})/g)) {
    const e = entityOf(m[1]);
    // 화면에 보이는 주소 표시(예: "다옴법무사사무소.kr›부산법인설립등기")가 붙은 링크가 실제로 노출된 문서다
    const isDisplayUrl = /›|\.(kr|com|net|org|co\.kr|go\.kr|or\.kr)/.test(m[3] || "");
    // 2026-12-19: 결과 카드의 제목·주소 표시 링크(data-nlog-area="칸.w.link|bread")가 가리키는 문서가 노출 문서다.
    // 홈 화면이 뜬 카드도 이것으로 알아본다(예전에는 홈을 건너뛰어 '부산 법무사'를 /about으로 잘못 적었다).
    const isCardDoc = /data-nlog-area="urB_[A-Za-z0-9]+\.w\.(link|bread)"/.test(m[2] || "");
    if (!e) continue;
    const box = containerAt(m.index) || "";
    if (e.kind === "플레이스") {
      if (!places.includes(e.page)) places.push(e.page);
      continue;
    }
    if (m.index < firstOrganic || NON_ORGANIC.test(box)) continue;
    const prev = organic.find((o) => o.group === e.group);
    if (prev) {
      if (e.page && !prev.pages.includes(e.page)) prev.pages.push(e.page);
      if (isDisplayUrl && !prev.main) prev.main = e.page;
      if (isCardDoc && prev.cardDoc == null) prev.cardDoc = e.page;
      continue;
    }
    if (seen.has(e.group)) continue;
    seen.add(e.group);
    const near = html.slice(m.index, m.index + 1500);
    const title = decodeHtml((near.match(/>([^<>]{6,80})</) || [])[1] || "").trim();
    organic.push({ rank: organic.length + 1, kind: e.kind, group: e.group, pages: e.page ? [e.page] : [], main: isDisplayUrl ? e.page : null, cardDoc: isCardDoc ? e.page : null, title, box });
  }
  return { aibShown, aibSources, places, organic };
}

/** 카드에서 실제로 노출된 문서 — 카드 제목·주소 표시 링크(홈이어도 그대로), 없으면 예전 방식(주소 표시 → 사이트 이름 다음 첫 문서) */
const mainOf = (o) =>
  o.cardDoc ?? (o.main && o.main !== "/" ? o.main : o.pages.find((p) => p !== "/") ?? o.main ?? o.pages[0] ?? "");

function ownerFor(q) {
  const norm = q.replace(/\s+/g, "");
  const hit = Object.entries(owners).find(([k]) => k.replace(/\s+/g, "") === norm);
  return hit ? hit[1].owner ?? hit[1] : null;
}

const results = [];
for (const [i, q] of keywords.entries()) {
  const fromDir = process.env.SERP_FROM_DIR;
  let html;
  let status = 200;
  if (fromDir) {
    const want = `-${q.replace(/\s+/g, "_")}.html`;
    const hit = fs.readdirSync(fromDir).find((f) => /^\d+-/.test(f) && f.slice(f.indexOf("-")) === want);
    if (!hit) {
      console.error(`[건너뜀] ${q}: 저장한 화면이 없습니다`);
      continue;
    }
    html = fs.readFileSync(path.join(fromDir, hit), "utf8");
  } else {
    const res = await fetch(`https://m.search.naver.com/search.naver?query=${encodeURIComponent(q)}`, {
      headers: { "User-Agent": UA, "Accept-Language": "ko-KR,ko;q=0.9", Accept: "text/html" },
    });
    html = await res.text();
    status = res.status;
  }
  if (status !== 200 || /이용이 제한|비정상적인 검색/.test(html.slice(0, 20000))) {
    console.error(`[중단] ${q}: 상태 ${status} — 네이버가 요청을 제한했습니다. 20분 이상 쉰 뒤 남은 키워드로 다시 실행하세요.`);
    break;
  }
  if (process.env.SERP_DUMP_DIR && !fromDir) {
    // 경쟁 결과를 나중에 자세히 보기 위해 검색 화면 원본을 남긴다(선택).
    fs.mkdirSync(process.env.SERP_DUMP_DIR, { recursive: true });
    fs.writeFileSync(path.join(process.env.SERP_DUMP_DIR, `${String(i + 1).padStart(2, "0")}-${q.replace(/\s+/g, "_")}.html`), html);
  }
  const a = analyze(html);
  const site = a.organic.find((o) => SITE.test(o.group));
  const blog = a.organic.find((o) => o.group === `blog:${BLOG_ID}`);
  const aibSite = a.aibSources.filter((s) => SITE.test(s.group)).map((s) => s.page);
  const aibBlog = a.aibSources.some((s) => s.group === `blog:${BLOG_ID}`);
  const owner = ownerFor(q);
  // 노출 문서: 주소 표시 링크 → 없으면 사이트 이름(홈) 다음 첫 문서 → 홈
  const sitePages = site ? [mainOf(site), ...site.pages.filter((p) => p !== mainOf(site))] : [];
  const row = {
    keyword: q,
    placeRank: a.places.includes(PLACE_ID) ? a.places.indexOf(PLACE_ID) + 1 : null,
    placeCount: a.places.length,
    aib: a.aibShown,
    aibSite: [...new Set(aibSite)],
    aibBlog,
    aibOthers: a.aibSources.filter((s) => !SITE.test(s.group) && s.group !== `blog:${BLOG_ID}`).map((s) => s.name).slice(0, 6),
    webRank: site?.rank ?? null,
    webPages: sitePages,
    blogRank: blog?.rank ?? null,
    owner,
    intentMatch: owner && sitePages.length ? sitePages[0] === owner : null,
    top: a.organic.slice(0, 8).map((o) => `${o.rank}.${o.kind} ${o.group.replace(/^\w+:/, "")} ${String(mainOf(o)).slice(0, 40)}`),
  };
  results.push(row);
  const best = [
    row.placeRank ? `지도${row.placeRank}` : "",
    row.aibSite.length || row.aibBlog ? `AI브리핑★${row.aibSite.join(",")}${row.aibBlog ? "+블로그" : ""}` : row.aib ? "AI브리핑(미인용)" : "",
    row.webRank ? `웹${row.webRank}위 ${sitePages[0] ?? ""}` : "웹밖",
    row.blogRank ? `블로그${row.blogRank}위` : "",
    row.intentMatch === false ? `의도불일치(담당 ${owner})` : "",
  ]
    .filter(Boolean)
    .join(" · ");
  console.log(`${String(i + 1).padStart(3)} ${q.padEnd(22)} ${best}  | 웹1위 ${row.top[0] ?? "-"}`);
  if (!process.env.SERP_FROM_DIR) await new Promise((r) => setTimeout(r, 6000 + Math.random() * 4000));
}

const outFile =
  process.env.SERP_OUT || path.join(ROOT, "reports/naver-rank", `serp-${new Date().toISOString().slice(0, 10)}.json`);
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify({ measuredAt: new Date().toISOString(), results }, null, 2));
const n = results.length;
const web1 = results.filter((r) => r.webRank === 1).length;
const aib = results.filter((r) => r.aibSite.length || r.aibBlog).length;
const out10 = results.filter((r) => !r.webRank && !r.aibSite.length && !r.aibBlog && !r.placeRank).length;
const mismatch = results.filter((r) => r.intentMatch === false).length;
console.log(`\n${n}개 · 웹 1위 ${web1} · AI브리핑 인용 ${aib} · 어디에도 없음 ${out10} · 의도 불일치 ${mismatch}\n저장: ${path.relative(ROOT, outFile)}`);
