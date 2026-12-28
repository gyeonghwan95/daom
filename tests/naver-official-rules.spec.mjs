/** 네이버 공식 가이드 점검 규칙(2026-12-28) — 실제 홈에 있던 어긋남이 걸리는지 확인한다. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkNaverOfficial, repeatedWords } from "../scripts/lib/naver-official-rules.mjs";

const brand = "다옴법무사사무소";
const title = "부산 법무사 안윤정 | 다옴법무사사무소";
const description = "센텀의 다옴법무사사무소입니다. 안윤정 법무사가 직접 맡습니다.";
const lock = { until: "2027-03-28", title, description };
const channels = ["https://blog.naver.com/a", "https://pf.kakao.com/_b"];
const page = ({ t = title, d = description, body = '<img src="a" alt="하나"><img src="b" alt="">', sameAs = channels, extra = "" } = {}) =>
  `<html><head><title>${t}</title>${extra}<meta name="description" content="${d}"/><meta property="og:title" content="${t}"/>` +
  `<meta property="og:description" content="${d}"/><meta property="og:image" content="x"/></head><body>${body}` +
  `<script type="application/ld+json">${JSON.stringify({ "@type": "Organization", name: brand, url: "https://x", sameAs })}</script></body></html>`;
const rules = (html, today = "2026-12-29") => checkNaverOfficial(html, { brand, lock, today }).map((p) => p.rule);

test("기준에 맞는 홈은 걸리지 않는다", () => assert.deepEqual(rules(page()), []));

test("고정 기간에는 제목·설명을 바꾸면 잡고, 기간이 지나면 허용한다", () => {
  const changed = page({ t: "부산 법무사 안윤정｜상속·등기 다옴법무사사무소" });
  assert.deepEqual(rules(changed), ["title-lock"]);
  assert.deepEqual(rules(changed, "2027-03-28"), []);
  assert.deepEqual(rules(page({ d: "다른 설명입니다." })), ["description-lock"]);
});

test("예전 홈 설명(세 문장)을 잡는다", () => {
  const old = "부산 법무사 다옴법무사사무소입니다. 안윤정 법무사가 진행합니다. 구분해 안내합니다.";
  assert.deepEqual(rules(page({ d: old }), "2027-04-01"), ["description-length"]);
});

test("낱말 반복은 사무소 이름을 빼고 센다", () => {
  assert.deepEqual(repeatedWords(title, brand), []);
  assert.deepEqual(repeatedWords("부산 법무사 부산 상속", brand), ["부산"]);
});

test("같은 이미지 설명·alt 없는 이미지·제목 두 개·채널 없음을 잡는다", () => {
  assert.deepEqual(rules(page({ body: '<img src="a" alt="회의"><img src="b" alt="회의">' })), ["repeated-alt"]);
  assert.deepEqual(rules(page({ body: '<img src="a">' })), ["image-alt"]);
  assert.deepEqual(rules(page({ extra: "<title>둘</title>" })), ["one-title"]);
  assert.deepEqual(rules(page({ sameAs: ["https://map.naver.com/p/1"] })), ["site-channel"]);
});
