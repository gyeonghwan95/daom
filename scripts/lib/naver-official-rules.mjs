/**
 * 네이버 서치어드바이저 공식 가이드로 홈(루트) HTML을 점검한다. 업체 글의 추정은 넣지 않고 원문에 있는 기준만 둔다.
 * 원문 확인일 2026-12-28. 규칙을 더할 때는 source 주소와 tests/naver-official-rules.spec.mjs의 예를 함께 둔다.
 */
import { stripInert } from "./html-order-contract.mjs";

const GUIDE = "https://searchadvisor.naver.com/guide";
/** 연관채널로 지원한다고 적힌 도메인 가운데 이 사무소가 쓸 수 있는 것 */
const CHANNEL_HOSTS = /^https:\/\/(blog\.naver\.com|kin\.naver\.com|clip\.naver\.com|pf\.kakao\.com|(www\.)?youtube\.com|(www\.)?instagram\.com|[a-z0-9-]+\.tistory\.com)\//;

const decode = (text) =>
  text.replaceAll("&#x27;", "'").replaceAll("&quot;", '"').replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&");
const attr = (tag, name) => decode(tag.match(new RegExp(`\\s${name}="([^"]*)"`, "i"))?.[1] ?? "");

/** 한글 낱말별 횟수. 사무소 이름(브랜드)은 고유명사라 뺀다 */
export function repeatedWords(text, brand) {
  const counts = new Map();
  for (const word of text.replaceAll(brand, " ").match(/[가-힣]{2,}/g) ?? []) counts.set(word, (counts.get(word) ?? 0) + 1);
  return [...counts].filter(([, n]) => n > 1).map(([word]) => word);
}

export function readHead(html) {
  const metas = html.match(/<meta\b[^>]*>/gi) ?? [];
  const meta = (key, value) => {
    const tag = metas.find((m) => attr(m, key) === value);
    return tag ? attr(tag, "content") : "";
  };
  return {
    titles: [...stripInert(html).matchAll(/<title>([^<]*)<\/title>/gi)].map((m) => decode(m[1])),
    description: meta("name", "description"),
    ogTitle: meta("property", "og:title"),
    ogDescription: meta("property", "og:description"),
    ogImage: meta("property", "og:image"),
  };
}

function siteChannels(html) {
  const found = new Set();
  for (const [, json] of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    const data = JSON.parse(json);
    for (const node of Array.isArray(data) ? data : (data["@graph"] ?? [data])) {
      if (!["Organization", "Person"].includes(node["@type"]) || !node.name || !node.url) continue;
      for (const url of node.sameAs ?? []) if (CHANNEL_HOSTS.test(`${url}/`)) found.add(url);
    }
  }
  return found;
}

/**
 * @param {string} html
 * @param {{ brand: string, lock: { until: string, title: string, description: string }, today: string }} options
 * @returns {{ rule: string, message: string, source: string }[]}
 */
export function checkNaverOfficial(html, { brand, lock, today }) {
  const head = readHead(html);
  const title = head.titles[0] ?? "";
  const problems = [];
  const fail = (rule, message, page) => problems.push({ rule, message, source: `${GUIDE}/${page}` });

  if (head.titles.length !== 1) fail("one-title", `제목이 ${head.titles.length}개입니다`, "seo-help");
  if (!title.includes(brand)) fail("brand-in-title", "메인 페이지 제목에 사이트 이름이 없습니다", "markup-content");
  if (today < lock.until && title !== lock.title) fail("title-lock", `${lock.until} 전에는 홈 제목을 바꾸지 않습니다`, "markup-content");
  if (today < lock.until && head.description !== lock.description)
    fail("description-lock", `${lock.until} 전에는 홈 설명을 바꾸지 않습니다`, "markup-content");

  const titleRepeats = repeatedWords(title, brand);
  if (titleRepeats.length) fail("title-repeat", `제목에 되풀이된 낱말: ${titleRepeats.join(", ")}`, "markup-content");
  const descriptionRepeats = repeatedWords(head.description, brand);
  if (descriptionRepeats.length) fail("description-repeat", `설명에 되풀이된 낱말: ${descriptionRepeats.join(", ")}`, "markup-content");
  const sentences = head.description.split(/(?<=[.!?])\s+/).filter(Boolean).length;
  if (sentences < 1 || sentences > 2) fail("description-length", `설명은 1~2문장이어야 합니다(지금 ${sentences})`, "markup-content");
  if (head.ogTitle !== title || head.ogDescription !== head.description || !head.ogImage)
    fail("open-graph", "오픈 그래프 제목·설명·이미지가 빠졌거나 다릅니다", "markup-content");

  const images = stripInert(html).match(/<img\b[^>]*>/gi) ?? [];
  const missing = images.filter((tag) => !/\salt=/i.test(tag)).length;
  if (missing) fail("image-alt", `설명(alt) 속성이 없는 이미지 ${missing}개`, "seo-help");
  const alts = images.map((tag) => attr(tag, "alt")).filter(Boolean);
  const repeated = [...new Set(alts.filter((alt, i) => alts.indexOf(alt) !== i))];
  if (repeated.length) fail("repeated-alt", `같은 이미지 설명이 되풀이됩니다: ${repeated.slice(0, 3).join(" / ")}`, "report-seo");

  if (siteChannels(html).size < 2) fail("site-channel", "연관채널(블로그·카카오톡 채널 등) 마크업이 부족합니다", "structured-data-channel");
  return problems;
}
