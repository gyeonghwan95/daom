/** 순위 잠금(2026-12-27) — 이미 상위에 있는 페이지에 새 답변 카드나 링크가 붙지 않는지 확인한다. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { RANK_FROZEN_PATHS, SIBLING_RANKED_PATHS, UNMEASURED_PATHS, isRankFrozen } from "../src/data/seo/rank-frozen-paths.ts";
import { SERVICE_CONTEXT_LINKS } from "../src/data/seo/service-answers/context-links.ts";
import { INSOLVENCY_ANSWERS } from "../src/data/seo/service-answers/insolvency.ts";
import { DISTRICT_INHERITANCE_FACTS } from "../src/data/seo/district-inheritance-facts.ts";
import { LEAD_FIRST_SLUGS } from "../src/data/seo/seo-landing-fact-sheets.ts";
import { missingFrozen, readFrozen } from "../scripts/naver-rank/update-rank-frozen.mjs";
import { collectPages } from "../scripts/naver-rank/lib/measured-pages.mjs";

test("측정에 한 번이라도 나온 페이지는 모두 잠금 목록에 있다", () => {
  assert.deepEqual(missingFrozen(), [], "node scripts/naver-rank/update-rank-frozen.mjs 를 실행하세요");
});

test("측정 파일의 칸 이름이 달라도 노출 페이지를 읽고, 목표를 적는 칸은 빼놓는다", () => {
  const got = new Set();
  collectPages(
    {
      results: [
        { chosen: "/가", owner: "/목표", target: "/목표2" },
        { sitePages: ["/나/"], top: ["2. xn--2j1br1na42lvxja38mk8r.kr/업무사례/다 | 다옴법무사사무소"] },
        { firms: ["다옴법무사사무소.kr›라"], shownPage: encodeURI("/마?x=1") },
      ],
    },
    (p) => got.add(p),
  );
  assert.deepEqual([...got].sort(), ["/가", "/나", "/업무사례/다", "/라", "/마"].sort());
});

test("주소 표기가 달라도 같은 페이지로 본다", () => {
  assert.equal(isRankFrozen("/"), true);
  assert.equal(isRankFrozen("/부산한정승인"), true);
  assert.equal(isRankFrozen("/부산한정승인/"), true);
  assert.equal(isRankFrozen(encodeURI("/부산한정승인")), true);
  assert.equal(isRankFrozen("/없는페이지"), false);
  assert.equal(isRankFrozen(undefined), false);
  assert.equal(isRankFrozen("/%E0%A4%A"), false);
});

test("다른 우리 페이지가 상위인 검색어의 페이지도 함께 잠기고, 그 상위 페이지는 잠금 목록에 있다", () => {
  for (const [path, { keyword, page }] of Object.entries(SIBLING_RANKED_PATHS)) {
    assert.equal(isRankFrozen(path), true, path);
    assert.equal(RANK_FROZEN_PATHS.has(page), true, `${keyword}의 상위 ${page}`);
    assert.notEqual(path, page);
  }
});

test("아직 재지 않은 페이지도 잠기지만, 순위가 확인된 목록과는 섞이지 않는다", () => {
  assert.deepEqual([...readFrozen()].sort(), [...RANK_FROZEN_PATHS].sort());
  for (const path of UNMEASURED_PATHS) {
    assert.equal(isRankFrozen(path), true, path);
    assert.equal(RANK_FROZEN_PATHS.has(path), false, `${path}은 순위가 확인됐으니 안 잰 목록에서 빼세요`);
  }
});

test("새 문맥 링크는 순위 잠금 페이지에서 출발하지 않고, 자기 자신을 가리키지 않는다", () => {
  for (const [from, links] of Object.entries(SERVICE_CONTEXT_LINKS)) {
    assert.equal(isRankFrozen(from), false, `${from}은 순위 잠금 페이지입니다`);
    assert.ok(links.length >= 1 && links.length <= 3, `${from}의 링크 수: ${links.length}`);
    for (const [href, label] of links) {
      assert.notEqual(href, from);
      assert.ok(href.startsWith("/") && label.trim().length > 0);
    }
  }
});

test("새 핵심 답변은 순위 잠금 페이지에 붙지 않고, 답과 사실 항목을 갖춘다", () => {
  for (const [path, a] of Object.entries(INSOLVENCY_ANSWERS)) {
    assert.equal(isRankFrozen(path), false, `${path}은 순위 잠금 페이지입니다`);
    assert.ok(a.answer.length >= 80, `${path}의 답이 너무 짧습니다`);
    assert.ok(a.facts.length >= 5, `${path}의 사실 항목: ${a.facts.length}`);
    assert.equal(new Set(a.facts.map(([label]) => label)).size, a.facts.length, `${path}에 같은 항목 이름이 있습니다`);
  }
});

test("구 상속등기 자료는 접수처·취득세 부서로 답을 시작하고, 구마다 확인 사항이 서로 다르다", () => {
  const seen = new Set();
  for (const [slug, fact] of Object.entries(DISTRICT_INHERITANCE_FACTS)) {
    assert.ok(slug.startsWith(fact.district), `${slug}의 구 이름: ${fact.district}`);
    assert.match(fact.lead, /접수합니다/, `${slug}: 첫 문단에 등기 접수처가 없습니다`);
    assert.ok(fact.lead.includes("취득세"), `${slug}: 첫 문단에 취득세 안내가 없습니다`);
    assert.ok(fact.points.length >= 3 && fact.faqs.length >= 1, slug);
    for (const text of [fact.summary, ...fact.points, ...fact.faqs.map((f) => f.question)]) {
      assert.equal(seen.has(text), false, `다른 구와 같은 문장: ${text}`);
      seen.add(text);
    }
  }
});

test("결론을 H1 바로 아래로 올린 페이지는 순위 잠금 페이지가 아니다", () => {
  assert.ok(LEAD_FIRST_SLUGS.length > 0);
  for (const slug of LEAD_FIRST_SLUGS) assert.equal(isRankFrozen(`/${slug}`), false, `/${slug}`);
});
