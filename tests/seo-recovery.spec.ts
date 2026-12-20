/**
 * SEO 회복 회귀 테스트 — 정적 export 결과(out/)를 검사한다.
 * 먼저 `npm run build`로 out/을 만든 뒤 `npm test`로 실행한다.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  OUT,
  scanAll,
  readSitemapUrls,
  readRedirectSources,
  readRobotsDisallow,
  isBlockedByRobots,
  isIndexable,
  canonicalPath,
  routeToFile,
} from "../scripts/lib/seo-recovery/scan-out.mjs";
import {
  FACT_RULES,
  SCOPE_RULES,
  findRuleHits,
  isViolation,
} from "../scripts/lib/seo-recovery/content-rules.mjs";

if (!fs.existsSync(OUT)) {
  throw new Error("out/ 폴더가 없습니다. npm run build 후 실행하세요.");
}

const CORE_URLS = [
  "/",
  "/about",
  "/location",
  "/부산법무사",
  "/부산상속등기",
  "/상속등기비용",
  "/부산상속포기",
  "/부산한정승인",
  "/부산부동산등기",
  "/부산법인등기",
  "/부산개인회생",
  "/services/inheritance-registration",
  // /services/inheritance-renunciation 은 2026-10-22 /부산상속포기로 통합(seo/index-policy.json noindex·canonical)
];

const pages = scanAll();
const all = [...pages.values()];
const indexable = all.filter(isIndexable);
const indexableSelf = indexable.filter((p) => canonicalPath(p.canonical) === p.route);

const redirects = readRedirectSources();
const redirectFrom = new Set(redirects.filter((r) => !r.from.includes("*")).map((r) => r.from));
const redirectPrefixes = redirects.filter((r) => r.from.endsWith("/*")).map((r) => r.from.slice(0, -1));
const isRedirect = (p: string) => redirectFrom.has(p) || redirectPrefixes.some((x) => p.startsWith(x));
const isAssetPath = (p: string) =>
  /^\/(admin|api)(\/|$)/.test(p) ||
  p.startsWith("/_next/") ||
  /\.(xml|txt|json|png|jpg|jpeg|webp|gif|svg|ico|pdf|rss|mp4|webm|woff2?)$/i.test(p);

const sample = (items: string[]) => items.slice(0, 10).join(", ");

function duplicateGroups(values: { route: string; value: string }[]) {
  const map = new Map<string, string[]>();
  for (const { route, value } of values) {
    if (!value) continue;
    const list = map.get(value) ?? [];
    list.push(route);
    map.set(value, list);
  }
  return [...map.entries()].filter(([, routes]) => routes.length > 1);
}

test("1. 핵심 URL에 noindex가 없다", () => {
  const missing = CORE_URLS.filter((r) => !pages.has(r));
  assert.deepEqual(missing, [], `out/에 없는 핵심 URL: ${sample(missing)}`);
  const noindex = CORE_URLS.filter((r) => !isIndexable(pages.get(r)!));
  assert.deepEqual(noindex, [], `noindex 핵심 URL: ${sample(noindex)}`);
});

test("2. 핵심 URL의 canonical이 자기 자신을 가리킨다", () => {
  const wrong = CORE_URLS.filter((r) => canonicalPath(pages.get(r)!.canonical) !== r);
  assert.deepEqual(wrong, [], `canonical 불일치: ${sample(wrong)}`);
});

test("3. 색인 대상 페이지끼리 title이 중복되지 않는다", () => {
  const dups = duplicateGroups(indexableSelf.map((p) => ({ route: p.route, value: p.title })));
  assert.equal(dups.length, 0, dups.slice(0, 5).map(([v, r]) => `${v} → ${r.join(", ")}`).join("\n"));
});

test("4. 색인 대상 페이지끼리 description이 중복되지 않는다", () => {
  const dups = duplicateGroups(indexableSelf.map((p) => ({ route: p.route, value: p.description })));
  assert.equal(dups.length, 0, dups.slice(0, 5).map(([v, r]) => `${v} → ${r.join(", ")}`).join("\n"));
});

test("5. H1이 두 개 이상인 페이지가 없다", () => {
  const multi = all.filter((p) => p.h1s.length > 1).map((p) => p.route);
  assert.deepEqual(multi, [], `H1 2개 이상: ${sample(multi)}`);
  const coreNoH1 = CORE_URLS.filter((r) => pages.get(r)!.h1s.length !== 1);
  assert.deepEqual(coreNoH1, [], `H1이 1개가 아닌 핵심 URL: ${sample(coreNoH1)}`);
});

const sitemap = readSitemapUrls();

test("모든 색인 대상 페이지 본문에 공식 상담 전화가 표시된다", () => {
  const missing = indexableSelf
    .filter((page) => !page.mainText.includes("010-4277-1279"))
    .map((page) => page.route);
  assert.deepEqual(missing, [], `본문에 상담 전화가 없는 URL: ${sample(missing)}`);
});

test("홈 첫 화면의 부산 법무사 안내와 수정일 신호를 유지한다", () => {
  const home = pages.get("/")!;
  // 2026-12-16: '부산 법무사'를 한 문단에 세 번 넣던 첫 문단을 자연스럽게 고쳤다. 검색어는 H1·제목이 맡는다.
  assert.ok(home.h1s.some((h: string) => h.includes("부산 법무사")));
  assert.ok(home.mainText.includes("부산 법무사 안윤정"));
  assert.ok(home.mainText.includes("업무명을 몰라도 괜찮습니다"));
  assert.ok(home.mainText.includes("사무소는 부산 해운대구 센텀에 있습니다"));
  assert.ok(home.mainText.includes("법원 무료 법률상담을 찾는 경우"));
  // 2026-11 홈 안내 문구 개편: "등기·신청 업무를 맡기려는 경우" 제목이 "맡길 일은 여기"로 바뀌었다(본문 설명은 그대로)
  // 2026-12-20: 직전 커밋에서 이 제목을 "서류 작성과 접수까지 맡기실 때"로 바꿨다
  assert.ok(home.mainText.includes("서류 작성과 접수까지 맡기실 때"));
  assert.ok(home.mainText.includes("업무 범위, 준비서류, 보수와 공과금 구분"));
  assert.ok(home.links.some((link: { href: string; text: string }) =>
    link.href === "/contact" && link.text.includes("다옴법무사사무소"),
  ));

  const webPage = home.jsonld.find(
    (schema: Record<string, unknown>) => schema["@type"] === "WebPage",
  );
  const root = sitemap.find((entry) => canonicalPath(entry.loc) === "/");
  assert.ok(webPage, "홈 WebPage 구조화 데이터가 없습니다");
  assert.ok(root?.lastmod, "홈 sitemap lastmod가 없습니다");
  assert.equal(webPage.dateModified, root.lastmod);
});

test("6. sitemap의 모든 URL이 실제 페이지(200)이고 리다이렉트가 아니다", () => {
  assert.ok(sitemap.length > 0, "sitemap URL이 비어 있습니다");
  const notFound: string[] = [];
  const redirected: string[] = [];
  for (const u of sitemap) {
    const p = canonicalPath(u.loc) ?? u.loc;
    if (!pages.has(p)) notFound.push(p);
    if (isRedirect(p)) redirected.push(p);
  }
  assert.deepEqual(notFound, [], `sitemap에 있으나 페이지 없음: ${sample(notFound)}`);
  assert.deepEqual(redirected, [], `sitemap에 리다이렉트 URL: ${sample(redirected)}`);
});

test("7. sitemap에 noindex·비자기 canonical URL이 없다", () => {
  const noindex: string[] = [];
  const nonSelf: string[] = [];
  for (const u of sitemap) {
    const p = canonicalPath(u.loc) ?? u.loc;
    const page = pages.get(p);
    if (!page) continue;
    if (!isIndexable(page)) noindex.push(p);
    const cp = canonicalPath(page.canonical);
    if (cp && cp !== p) nonSelf.push(p);
  }
  assert.deepEqual(noindex, [], `sitemap의 noindex URL: ${sample(noindex)}`);
  assert.deepEqual(nonSelf, [], `sitemap의 비자기 canonical URL: ${sample(nonSelf)}`);
});

test("8. robots.txt가 핵심 경로를 막지 않는다 (Yeti·전체)", () => {
  for (const agent of ["Yeti", "*"]) {
    const disallow = readRobotsDisallow(agent);
    const blocked = CORE_URLS.filter((r) => isBlockedByRobots(r, disallow));
    assert.deepEqual(blocked, [], `${agent} 차단 핵심 URL: ${sample(blocked)}`);
  }
});

test("9. 내부 링크가 깨지지 않는다", () => {
  const broken = new Map<string, string>();
  for (const p of all) {
    for (const { href } of p.links) {
      const target = href.split("?")[0];
      if (isAssetPath(target) || pages.has(target) || isRedirect(target) || routeToFile(target)) continue;
      if (!broken.has(target)) broken.set(target, p.route);
    }
  }
  const list = [...broken.entries()].map(([t, from]) => `${t} (from ${from})`);
  assert.deepEqual(list, [], `깨진 내부 링크: ${sample(list)}`);
});

test("9-1. 대표 페이지로 통합된 업무 상세에는 내부 링크를 걸지 않는다", () => {
  // seo/index-policy.json canonicalOverrides 의 /services/* 와 src/lib/seo/service-path.ts 가 같아야 한다
  const policy = JSON.parse(fs.readFileSync("seo/index-policy.json", "utf8")) as {
    canonicalOverrides: Record<string, string>;
  };
  const merged = Object.entries(policy.canonicalOverrides).filter(([from]) => from.startsWith("/services/"));
  const hits: string[] = [];
  for (const p of indexableSelf) {
    for (const { href } of p.links) {
      const target = href.split(/[?#]/)[0];
      if (merged.some(([from]) => from === target)) hits.push(`${p.route} → ${target}`);
    }
  }
  assert.deepEqual(hits.slice(0, 20), [], `통합된 주소로 가는 내부 링크 ${hits.length}건`);
});

test("10. JSON-LD가 모두 파싱된다", () => {
  const errors = all.filter((p) => p.jsonldErrors.length > 0).map((p) => p.route);
  assert.deepEqual(errors, [], `JSON-LD 파싱 오류: ${sample(errors)}`);
});

const factHits = all.flatMap((p) =>
  findRuleHits(p.mainText, FACT_RULES)
    .filter(isViolation)
    .map((h) => ({ route: p.route, ...h })),
);

test("11. '상속등기 6개월 신청기한' 단정 문구가 없다", () => {
  const hits = factHits.filter((h) => h.rule === "inheritance-registration-6month-deadline");
  assert.deepEqual(
    hits.map((h) => `${h.route}: ${h.context}`),
    [],
  );
});

test("12. '상속등기 늦으면 과태료'·'3개월 내 신고·등기 원칙' 단정 문구가 없다", () => {
  const hits = factHits.filter(
    (h) => h.rule === "inheritance-registration-penalty" || h.rule === "inheritance-3month-registration",
  );
  assert.deepEqual(
    hits.map((h) => `${h.route}: ${h.context}`),
    [],
  );
});

test("13. 법무사가 소송대리·형사변론을 하는 것처럼 보이는 문구가 없다", () => {
  const hits = all.flatMap((p) =>
    findRuleHits(p.mainText, SCOPE_RULES)
      .filter(isViolation)
      .filter((h) => ["litigation-agency", "trial-agency", "criminal-defense", "pleading"].includes(h.rule))
      .map((h) => `${p.route}: ${h.context}`),
  );
  assert.deepEqual(hits.slice(0, 20), [], `업무범위 오인 문구 ${hits.length}건`);
});

function articleBodyParagraphs(route: string): string[] {
  const file = routeToFile(route);
  assert.ok(file && fs.existsSync(file), `${route} HTML 없음`);
  const html = fs.readFileSync(file, "utf8");
  const section = html.match(
    /id=["']article-body["'][\s\S]*?<\/section>/i,
  );
  if (!section) return [];
  return [...section[0].matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)]
    .map((m) =>
      m[1]
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter((text) => text.length > 40);
}

test("14. /상속·/법인등기 자세히 알아보기 구간에 연속 동일 문단이 없다", () => {
  for (const route of ["/상속", "/법인등기"]) {
    const paras = articleBodyParagraphs(route);
    for (let i = 1; i < paras.length; i += 1) {
      assert.notEqual(
        paras[i],
        paras[i - 1],
        `${route} 연속 동일 문단: ${paras[i].slice(0, 80)}`,
      );
    }
  }
});

test("15. /유언공증준비가 색인 가능한 공개 경로로 존재한다", () => {
  const page = pages.get("/유언공증준비");
  assert.ok(page, "out/에 /유언공증준비 없음");
  assert.equal(isIndexable(page), true, "/유언공증준비 noindex");
  assert.equal(canonicalPath(page.canonical), "/유언공증준비");
});

test("16. 본문이 없는 페이지 TOC는 자세히 알아보기를 만들지 않는다", () => {
  const file = routeToFile("/법인등기");
  assert.ok(file && fs.existsSync(file), "/법인등기 HTML 없음");
  const html = fs.readFileSync(file, "utf8");
  const hasBodySection = /id=["']article-body["']/.test(html);
  const tocHasBody = /href=["']#article-body["']/.test(html);
  assert.equal(
    tocHasBody,
    hasBodySection,
    "/법인등기 TOC #article-body와 본문 섹션 존재 여부가 다름",
  );
});

test("17. 공탁·민사소송 허브 표지는 영문 슬러그 alt가 아니다", () => {
  for (const route of ["/공탁채권회수", "/민사소송"]) {
    const file = routeToFile(route);
    assert.ok(file && fs.existsSync(file), `${route} HTML 없음`);
    const html = fs.readFileSync(file, "utf8");
    assert.equal(
      /alt=["']payment-order 업무 안내["']/.test(html),
      false,
      `${route} 표지 alt가 영문 슬러그`,
    );
    assert.equal(
      /alt=["']inheritance-registration 업무 안내["']/.test(html),
      false,
      `${route} 표지 alt가 상속 슬러그`,
    );
  }
});
