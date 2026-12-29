/** 서버 HTML 글 순서 계약(2026-12-27) — 실제로 있었던 사고를 그대로 본뜬 예가 걸리는지 확인한다. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkHtmlOrder, isContentPage } from "../scripts/lib/html-order-contract.mjs";
import { isLocalLeadPath } from "../src/data/seo/local-lead-paths.ts";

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

test("답변 우선 페이지: 정리표가 본문 첫 섹션보다 먼저면 잡고, 표시가 없는 페이지는 보지 않는다", () => {
  const body = '<section class="readability-section section-anchor"><h2>상담은 어떻게 받나요?</h2></section>';
  const tool = '<section class="case-file" data-case-file="inheritance"></section>';
  const wrap = (inner) => `<p>답</p><div data-answer-first="true">${inner}</div>`;
  assert.deepEqual(rules(page({ afterH1: wrap(tool + body) })), ["answer-first-body-before-tools"]);
  assert.deepEqual(rules(page({ afterH1: wrap(body + tool) })), []);
  assert.deepEqual(rules(page({ afterH1: `<p>답</p>${tool}${body}` })), []);
});

test("답변 우선 페이지에 정리표와 기한 계산 상자가 함께 나오면 잡는다", () => {
  const body = '<section class="readability-section section-anchor"><h2>상담은 어떻게 받나요?</h2></section>';
  const tool = '<section class="case-file" data-case-file="inheritance"></section>';
  const deadline = '<form class="inline-deadline__form"></form>';
  const wrap = (inner) => `<p>답</p><div data-answer-first="true">${inner}</div>`;
  assert.deepEqual(rules(page({ afterH1: wrap(body + tool + deadline) })), ["one-deadline-tool"]);
  assert.deepEqual(rules(page({ afterH1: wrap(body + deadline) })), []);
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

test("부산 법무사를 찾는 글은 제목 앞에 전국 안내가 있으면 잡고, 본문에 있거나 다른 글이면 통과한다(2026-12-29)", () => {
  const note = "<p>부산이 아니어도 괜찮습니다.</p>";
  const chip = '<span class="nationwide-region-chip">전 지역</span>';
  const wrap = (before, after) => `<html><body><main>${before}<h1>부산 법무사 비교</h1><p>답</p>${after}</main><footer>주소</footer></body></html>`;
  const run = (html, localLead) => checkHtmlOrder(html, { localLead }).map((v) => v.rule);
  assert.deepEqual(run(wrap(note, ""), true), ["local-lead-no-remote-note"]);
  assert.deepEqual(run(wrap(chip, ""), true), ["local-lead-no-remote-note"]);
  assert.deepEqual(run(wrap("", note), true), []);
  assert.deepEqual(run(wrap(note, ""), false), []);
});

test("제목 앞 전국 안내를 빼는 글 목록은 주소 표기가 달라도 같게 읽는다", () => {
  assert.equal(isLocalLeadPath("/부산법무사비교"), true);
  assert.equal(isLocalLeadPath(encodeURI("/부산법무사비교/")), true);
  assert.equal(isLocalLeadPath("/부산법무사비용"), false);
  assert.equal(isLocalLeadPath("/전국업무"), false);
  assert.equal(isLocalLeadPath(undefined), false);
});
