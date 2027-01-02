/** 모든 쪽에 똑같이 반복되던 신호(홈 링크 이름·사무소 주소 마크업) — 2027-01-01 정리가 되돌아가지 않는지 out으로 확인한다. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { keepsSiteSignals } from "../src/data/seo/rank-frozen-paths.ts";

const OUT = path.join(process.cwd(), "out");
const OFFICE_PAGES = new Set(["/", "/about", "/contact", "/office", "/location", "/부산법무사무소"]);
const SKIP = new Set(["_next", "_img", "image", "images", "fonts", "video", "data", "admin"]);

const pages = [];
(function walk(dir, base) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) {
      if (!SKIP.has(e.name)) walk(path.join(dir, e.name), `${base}${e.name}/`);
    } else if (e.name.endsWith(".html")) {
      const html = fs.readFileSync(path.join(dir, e.name), "utf8");
      const url = `${base}${e.name.replace(/\.html$/, "")}`.replace(/^\/index$/, "/");
      const nav = html.match(/<nav aria-label="breadcrumb"[\s\S]*?<\/nav>/)?.[0] ?? "";
      const crumb = nav.match(/<a [^>]*href="\/"[^>]*>([^<]*)<\/a>/)?.[1];
      let schemaCrumb;
      let address = false;
      for (const m of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
        const data = JSON.parse(m[1]);
        // 강의 장소처럼 사무소가 아닌 주소는 세지 않는다
        if (data["@id"]?.endsWith("/#organization") || data["@id"]?.endsWith("/#localbusiness")) address ||= Boolean(data.address);
        if (data["@type"] === "BreadcrumbList") schemaCrumb = data.itemListElement[0]?.name;
      }
      pages.push({ url, crumb, schemaCrumb, address });
    }
  }
})(OUT, "/");

const sample = (list) => `${list.length}쪽: ${list.slice(0, 5).map((p) => p.url).join(", ")}`;

test("이동 경로 첫 칸은 사무소 이름이고, 순위가 확인된 쪽만 예전 이름을 쓴다", () => {
  const withCrumb = pages.filter((p) => p.crumb);
  assert.ok(withCrumb.length > 1900, `이동 경로가 있는 쪽이 ${withCrumb.length}쪽뿐입니다`);
  const wrong = withCrumb.filter((p) => p.crumb !== (keepsSiteSignals(p.url) ? "부산 법무사" : "다옴법무사사무소"));
  assert.equal(wrong.length, 0, sample(wrong));
});

test("화면과 구조화 데이터의 첫 칸 이름이 같다", () => {
  const wrong = pages.filter((p) => p.crumb && p.schemaCrumb && p.crumb !== p.schemaCrumb);
  assert.equal(wrong.length, 0, sample(wrong));
});

test("사무소 주소 마크업은 사무소 안내 쪽과 순위가 확인된 쪽에만 있다", () => {
  const missing = pages.filter((p) => !p.address && (OFFICE_PAGES.has(p.url) || keepsSiteSignals(p.url)));
  const extra = pages.filter((p) => p.address && !OFFICE_PAGES.has(p.url) && !keepsSiteSignals(p.url));
  assert.equal(missing.length, 0, `주소가 빠진 ${sample(missing)}`);
  assert.equal(extra.length, 0, `주소가 반복된 ${sample(extra)}`);
});
