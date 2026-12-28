/** 서버 HTML 글 순서 계약(2026-12-27) — 실제로 있었던 사고를 그대로 본뜬 예가 걸리는지 확인한다. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkHtmlOrder, isContentPage } from "../scripts/lib/html-order-contract.mjs";

const page = ({ afterH1 = "<p>신고 기한은 3개월입니다.</p>", before = "", end = "", h1 = "<h1>부산 상속포기</h1>" } = {}) =>
  `<html><head></head><body>${before}<main id="main-content">${h1}${afterH1}</main><footer>주소</footer>${end}</body></html>`;
const rules = (html) => checkHtmlOrder(html).map((v) => v.rule);

test("정상 페이지는 걸리지 않는다", () => {
  assert.deepEqual(rules(page()), []);
});

test("H1과 답 사이에 숨은 창이 끼면 잡는다(1,003쪽 사고)", () => {
  const html = page({ afterH1: '<div id="credential-card" popover="auto"><p>자격 안내</p></div><p>답</p>' });
  assert.ok(rules(html).includes("no-popover-in-main"));
});

test("숨은 창이 본문 뒤에 있거나, 여는 단추(popovertarget)만 본문에 있으면 괜찮다", () => {
  const html = page({
    afterH1: '<p>답</p><button type="button" popovertarget="credential-card">자격 확인</button>',
    end: '<div id="credential-card" popover="auto">자격 안내</div>',
  });
  assert.deepEqual(rules(html), []);
});

test("첫 문단이 신뢰 띠면 잡고, 도입 문단 뒤면 통과한다", () => {
  const trust = '<p class="hero-trust-line">네이버 방문자 후기</p>';
  assert.ok(rules(page({ afterH1: `${trust}<p>답</p>` })).includes("answer-before-trust-line"));
  assert.deepEqual(rules(page({ afterH1: `<p>답</p>${trust}` })), []);
});

test("첫 문단이 '함께 보는 업무' 링크 줄이면 잡고, 도입 문단 뒤거나 순위 잠금 페이지면 통과한다", () => {
  const related = '<p data-related-tasks="true" class="mt-4">함께 보는 업무</p>';
  assert.deepEqual(rules(page({ afterH1: `${related}<p>답</p>` })), ["answer-before-related-links"]);
  assert.deepEqual(rules(page({ afterH1: `<p>답</p>${related}` })), []);
  assert.deepEqual(checkHtmlOrder(page({ afterH1: `${related}<p>답</p>` }), { ignore: ["answer-before-related-links"] }), []);
});

test("홈: 소개 문단이 상황 선택판 뒤로 밀리거나 빠지면 잡는다(2026-12-21~28 사고)", () => {
  const intro = '<p class="hero-scene__about-text">소개</p>';
  const picker = '<p class="hero-pick__ask">고르기</p>';
  assert.deepEqual(rules(page({ afterH1: `<p>한 문장</p>${picker}${intro}` })), ["home-intro-before-picker"]);
  assert.deepEqual(rules(page({ afterH1: `<p>한 문장</p>${picker}` })), ["home-intro-before-picker"]);
  assert.deepEqual(rules(page({ afterH1: `<p>한 문장</p>${intro}${picker}` })), []);
});

test("바닥글 먼저·H1 두 개·H1 없음·불러오는 중 문구를 잡는다", () => {
  assert.ok(rules(page({ before: "<footer>주소</footer>" })).includes("footer-after-main"));
  assert.ok(rules(page({ h1: "<h1>하나</h1><h1>둘</h1>" })).includes("single-h1"));
  assert.ok(rules(page({ h1: "" })).includes("single-h1"));
  assert.ok(rules(page({ afterH1: "<p>페이지를 불러오는 중입니다</p>" })).includes("no-loading-phrase"));
});

test("스크립트 안의 글자는 태그로 읽지 않는다", () => {
  assert.deepEqual(rules(page({ end: '<script>self.x="<h1>가짜</h1><footer popover>"</script>' })), []);
});

test("넘기기 전용 페이지는 건너뛰고, 색인 대상인데 H1이 없으면 검사한다", () => {
  const robots = '<meta name="robots" content="noindex, follow"/>';
  assert.equal(isContentPage(`${robots}<main><p>이동</p></main>`), false);
  assert.equal(isContentPage("google-site-verification: x"), false);
  assert.equal(isContentPage("<main><p>H1 없음</p></main>"), true);
});
