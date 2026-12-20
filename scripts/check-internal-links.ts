/**
 * 검색의도 내부링크 href가 seo-paths(또는 신규 seed)에 있는지 검사
 * 실행: npx tsx scripts/check-internal-links.ts
 */
import fs from "node:fs";
import path from "node:path";
import { getAllSearchIntentContents } from "../src/lib/local-landing/search-intent";
import { getRealEstateCreateNewIntents } from "../src/data/seo/real-estate-search-intents";
import { getAllPublishedPaths, normalizeRouteSlug } from "./lib/published-paths.mjs";

const seoPaths = JSON.parse(
  fs.readFileSync(
    path.join(process.cwd(), "scripts/output/seo-paths.json"),
    "utf8",
  ),
) as { paths: string[] };

const known = new Set<string>(seoPaths.paths.map((p) => normalizeRouteSlug(p)));
// seo-paths.json 은 이전 빌드 기준이라 새 페이지가 빠질 수 있다 — 현재 공개 경로 전체를 더한다.
for (const p of getAllPublishedPaths() as string[]) known.add(normalizeRouteSlug(p));
for (const intent of getRealEstateCreateNewIntents()) {
  known.add(normalizeRouteSlug(intent.targetUrl));
}

/** 문의 링크처럼 ?field=… 가 붙은 href 도 경로만으로 판단한다. */
function pathOf(href: string): string {
  const only = href.split("#")[0]?.split("?")[0] ?? href;
  return normalizeRouteSlug(only || "/");
}

const externalOk = new Set([
  "/contact",
  "/contact/inquiry",
  "/search-guides",
]);

let missing = 0;
for (const page of getAllSearchIntentContents()) {
  const links = [
    ...page.relatedServiceLinks,
    ...page.relatedGuideLinks,
    ...page.relatedCaseLinks,
  ];
  for (const link of links) {
    if (!link.href.startsWith("/")) continue;
    const target = pathOf(link.href);
    if (externalOk.has(target)) continue;
    if (known.has(target)) continue;
    console.error(`MISSING link from /${page.slug} → ${link.href}`);
    missing += 1;
  }
}

if (missing) {
  console.error(`\n${missing} missing internal links`);
  process.exit(1);
}
console.log("OK — search-intent internal links resolve");
