/**
 * 네이버 모바일 통합검색 화면을 '카드' 단위로 읽는다(2026-12-19).
 *
 * 2026-12 화면은 결과 하나하나에 data-nlog-area="칸.종류.부위"와 data-nlog-params의 cr_rank_legacy(칸 안 순서)가 붙는다.
 *   칸: urB_coR·urB_boR·urB_b1R·urB_b2R(웹 결과 묶음), loc_plc(지도), fqL_(AI 브리핑), ugB_(광고) …
 *   종류: w(웹사이트·블로그 홈), b(블로그 글), c(카페 글), k(지식iN)
 *   부위: link(제목·요약 — 실제로 노출된 문서), bread(주소 표시), brand(사이트 이름), sublink·cardc(아래 바로가기)
 *
 * 예전 측정기는 사이트 이름 링크(홈)를 건너뛰고 '그다음 문서'를 노출 문서로 적었다.
 * 그래서 홈 화면이 뜬 '부산 법무사'를 /about으로 잘못 기록했다(바로가기 첫 칸이 /about).
 * 여기서는 link·bread 부위의 주소만 노출 문서로 본다.
 */

export const SITE_HOST = /xn--2j1br1na42lvxja38mk8r\.kr|다옴법무사사무소\.kr/i;
export const BLOG_ID = "law-yoon-91";
export const PLACE_ID = "2035745096";

const WEB_BOX = /^urB_/;

const dec = (s) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ");

const textOf = (inner) => dec(inner.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

function safeDecode(s) {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

/** 주소 → 출처(사이트 도메인·블로그 ID·카페 ID·지식iN)와 문서 경로 */
export function sourceOf(rawUrl) {
  let u;
  try {
    u = new URL(dec(rawUrl).replace(/\\u002F/g, "/"));
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^(m|www)\./, "");
  if (/place\.naver\.com$/.test(host) || /map\.naver\.com$/.test(host)) {
    const id = (u.pathname.match(/\/(\d{5,})/) || [])[1];
    return id ? { kind: "place", group: `place:${id}`, page: id } : null;
  }
  if (host === "blog.naver.com") {
    const p = u.pathname.split("/").filter(Boolean);
    const id = u.searchParams.get("blogId") || p[0];
    if (!id) return null;
    return { kind: "blog", group: `blog:${id}`, page: u.searchParams.get("logNo") || p[1] || "" };
  }
  if (host === "cafe.naver.com") {
    const id = u.pathname.split("/")[1];
    return id ? { kind: "cafe", group: `cafe:${id}`, page: u.pathname } : null;
  }
  if (host === "kin.naver.com") {
    const id = u.searchParams.get("docId") || (u.pathname.match(/docs\/(\d+)/) || [])[1] || "";
    return { kind: "kin", group: "kin", page: id };
  }
  if (/(^|\.)naver\.(com|net)$|pstatic\.net$|navercorp\.com$/.test(host)) return null;
  const page = safeDecode(u.pathname).replace(/(.)\/$/, "$1") || "/";
  return { kind: "site", group: `site:${host}`, host, page };
}

/** 화면을 data-slog-container 칸 단위로 나눈다 */
function slogBoxes(html) {
  const marks = [...html.matchAll(/data-slog-container="[^"]+"/g)];
  return marks.map((m, i) => html.slice(m.index, marks[i + 1]?.index ?? html.length));
}

/** AI 답변의 출처. excerpt는 네이버가 그 글의 소개로 뽑아 간 문장이다 */
function answerSources(html) {
  const out = [];
  for (const m of html.matchAll(/"sources":\[([\s\S]*?)\]\s*[,}]/g)) {
    let from = 0;
    for (const s of m[1].matchAll(/"sourceName":"([^"]*)"[\s\S]*?"url":"(https?:[^"]+)"/g)) {
      const source = sourceOf(s[2]);
      const excerpt = (m[1].slice(from, s.index).match(/"content":"((?:[^"\\]|\\.)*)"/) || [])[1] ?? "";
      from = s.index + s[0].length;
      if (source) out.push({ name: s[1], url: safeDecode(s[2].replace(/\\u002F/g, "/")), source, excerpt });
    }
  }
  return out;
}

/**
 * AI 브리핑과 관련질문을 따로 읽는다.
 * 2026-10-22부터 관련질문이 별도 칸으로 나온 뒤 두 가지를 섞어 읽거나, 이미지 칸(urB_im…)이 앞에 오면
 * 관련질문 출처를 통째로 놓쳤다(12-29 '부산법무사'). 그래서 칸마다 나눠 읽는다.
 * @returns {{ aib: AnswerBox, related: AnswerBox }}
 */
export function answerBoxes(html) {
  const aib = { shown: false, sources: [] };
  const related = { shown: false, sources: [] };
  for (const box of slogBoxes(html)) {
    const isBrief = /fds-aib-header|fds-aib-answer/.test(box);
    const sources = answerSources(box);
    if (isBrief) {
      aib.shown = true;
      aib.sources.push(...sources);
    } else if (sources.length && />관련질문</.test(box)) {
      related.shown = true;
      related.sources.push(...sources);
    }
  }
  return { aib, related };
}

const KIND_LABEL = { w: "웹", b: "블로그", c: "카페", k: "지식iN" };

/**
 * 화면의 결과 카드를 위에서부터 순서대로 돌려준다.
 * @returns {{ aib: AnswerBox, related: AnswerBox, places: string[], cards: object[] }}
 *   AnswerBox = {shown:boolean, sources:{name:string,url:string,source:object,excerpt:string}[]}. related는 관련질문 칸이다.
 */
export function parseSerp(html) {
  const { aib, related } = answerBoxes(html);

  const places = [];
  const cards = new Map();
  for (const m of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)) {
    const attrs = m[1];
    const href = dec((attrs.match(/href="([^"]+)"/) || [])[1] || "");
    const area = (attrs.match(/data-nlog-area="([^"]+)"/) || [])[1] || "";
    const params = dec((attrs.match(/data-nlog-params="([^"]+)"/) || [])[1] || "");
    const rank = (params.match(/"cr_rank_legacy":"(\d+)"/) || [])[1];
    const [box = "", kind = "", part = ""] = area.split(".");
    const src = href.startsWith("http") ? sourceOf(href) : null;

    if (src?.kind === "place") {
      if (!places.includes(src.page)) places.push(src.page);
      continue;
    }
    if (!WEB_BOX.test(box) || !rank || !KIND_LABEL[kind]) continue;

    const key = `${box}#${rank}`;
    if (!cards.has(key)) cards.set(key, { box, rank: Number(rank), kind, at: m.index, url: "", source: null, title: "", snippet: "", date: "", brand: "", sublinks: [] });
    const c = cards.get(key);
    const text = textOf(m[2]);
    const target = (attrs.match(/data-heatmap-target="([^"]+)"/) || [])[1] || "";

    if (/createdDate/.test(target) || (part === "link" && /^(\d+(분|시간|일|주) 전|\d{4}\.\d{2}\.\d{2}\.)$/.test(text))) {
      c.date = text;
      if (!c.url && src && !/keep\.naver|help\.naver/.test(href)) {
        c.url = href;
        c.source = src;
      }
      continue;
    }
    if (part === "brand" || part === "profile" || /_title$/.test(target)) {
      if (!c.brand && text) c.brand = text;
      continue;
    }
    if (part === "sublink" || part === "cardc") {
      if (src && text) c.sublinks.push({ page: src.page, text });
      continue;
    }
    if (part === "link" || part === "bread" || part === "title") {
      if (src && !/keep\.naver|help\.naver/.test(href) && (!c.url || part === "bread")) {
        // 주소 표시(bread)가 있으면 그것이 노출 문서다
        if (part === "bread" || !c.url) {
          c.url = href;
          c.source = src;
        }
      }
      if ((part === "link" || part === "title") && text) {
        if (!c.title && text.length <= 90) c.title = text;
        else if (text.length > c.snippet.length) c.snippet = text;
      }
      continue;
    }
    // 지식iN 질문·답변 요약
    if ((part === "question" || part === "answer") && text.length > c.snippet.length && !/^\d+(분|시간|일|주) 전$/.test(text)) c.snippet = text;
  }

  const ordered = [...cards.values()].filter((c) => c.source).sort((a, b) => a.at - b.at);
  ordered.forEach((c, i) => {
    c.pos = i + 1;
    c.kindLabel = c.kind === "w" && c.source.kind === "blog" ? "블로그 홈" : KIND_LABEL[c.kind];
    c.isHome = c.source.kind === "site" && c.source.page === "/";
    c.ours = (c.source.kind === "site" && SITE_HOST.test(c.source.host)) || c.source.group === `blog:${BLOG_ID}`;
    c.oursSite = c.source.kind === "site" && SITE_HOST.test(c.source.host);
    delete c.at;
  });
  return { aib, related, places, cards: ordered };
}

/** 사람이 읽는 한 줄 */
export function cardLine(c) {
  const who = c.source.kind === "site" ? c.source.host : c.source.group.replace(/^\w+:/, "");
  const page = c.source.kind === "site" ? c.source.page : c.source.page ? `/${c.source.page}` : "";
  return `${c.pos}. [${c.kindLabel}] ${c.brand || who} — ${c.title || "(제목 없음)"}${c.date ? ` · ${c.date}` : ""} (${who}${c.source.kind === "site" ? page : ""})`;
}
