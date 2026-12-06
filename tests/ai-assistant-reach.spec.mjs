/**
 * AI 비서용 안내 파일·전국 진행 구조화 데이터 회귀 테스트(2026-12-06) — 정적 export 결과(out/)를 검사한다.
 * 먼저 `npm run build`로 out/을 만든 뒤 `npm test`로 실행한다.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const OUT = path.join(process.cwd(), "out");
const dec = (s) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

function sitemapPaths() {
  const xml = fs.readFileSync(path.join(OUT, "sitemap.xml"), "utf8");
  return new Set(
    [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => dec(new URL(m[1]).pathname).replace(/(.)\/$/, "$1")),
  );
}

function serviceSchemas(route) {
  const html = fs.readFileSync(path.join(OUT, `${route.slice(1)}.html`), "utf8");
  return [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
    .map((m) => JSON.parse(m[1]))
    .filter((d) => d["@type"] === "Service" && String(d["@id"] ?? "").endsWith("#service"));
}

const servesKorea = (s) => [].concat(s.areaServed ?? []).some((a) => a["@type"] === "Country" && a.name === "대한민국");

test("llms.txt·llms-full.txt·llms-pages.txt의 사이트 내부 링크는 모두 사이트맵에 있다", () => {
  const paths = sitemapPaths();
  const origin = new URL(fs.readFileSync(path.join(OUT, "sitemap.xml"), "utf8").match(/<loc>(.*?)<\/loc>/)[1]).origin;
  const escaped = origin.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  for (const file of ["llms.txt", "llms-full.txt", "llms-pages.txt"]) {
    const txt = fs.readFileSync(path.join(OUT, file), "utf8");
    const bad = [...txt.matchAll(new RegExp(`${escaped}(/[^)\\s]*)?`, "g"))]
      .map((m) => dec(m[1] || "/").replace(/(.)\/$/, "$1"))
      .filter((p) => !p.endsWith(".txt") && !paths.has(p));
    assert.deepEqual([...new Set(bad)], [], `${file}에 사이트맵에 없는 링크`);
  }
});

test("llms.txt에 전국 어디서나 맡길 수 있는 업무 정리가 앞부분에 있다", () => {
  const txt = fs.readFileSync(path.join(OUT, "llms.txt"), "utf8");
  const at = txt.indexOf("## 전국 어디서나 맡길 수 있는 업무");
  assert.ok(at > 0, "섹션 없음");
  assert.ok(at < txt.indexOf("## 업무별 핵심 답변"), "핵심 답변보다 앞에 있어야 함");
});

test("전국에서 방문 없이 진행하는 업무 페이지의 Service는 대한민국을 서비스 지역으로 낸다", () => {
  for (const route of ["/상속포기기간", "/부산법인설립등기", "/부산임원변경등기", "/부산근저당말소등기", "/부산공탁", "/부산임차권등기명령", "/전국업무"]) {
    const services = serviceSchemas(route);
    assert.ok(services.length > 0, `${route}: Service 없음`);
    assert.ok(services.some(servesKorea), `${route}: 대한민국 없음`);
    assert.ok(services.some((s) => s.availableChannel?.["@type"] === "ServiceChannel"), `${route}: 진행 방법 없음`);
  }
});

test("대면이 필요한 업무·부산 한정 업무는 부산광역시만 낸다", () => {
  for (const route of ["/부산등기권리증분실", "/부산재개발등기"]) {
    const services = serviceSchemas(route);
    assert.ok(services.length > 0, `${route}: Service 없음`);
    assert.ok(!services.some(servesKorea), `${route}: 대한민국이 들어가면 안 됨`);
  }
});
