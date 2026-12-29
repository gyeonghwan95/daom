/** 네이버 검색 화면 읽기(2026-12-29) — AI 브리핑과 관련질문을 섞지 않고, 이미지 칸이 앞에 와도 관련질문을 놓치지 않는다. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { answerBoxes } from "../scripts/naver-rank/lib/serp-cards.mjs";

const SITE = "https://xn--2j1br1na42lvxja38mk8r.kr";
const source = (name, url, content) => JSON.stringify({ content, sourceName: name, title: "제목", url });
const box = (name, inner) => `<div data-slog-container="${name}">${inner}</div>`;
const answers = (...list) => `<script>{"sources":[${list.join(",")}] ,"x":1}</script>`;
const relatedBox = (...list) => box("fqL_iaX", `<h2>관련질문</h2><div class="fds-aib-research-keyword"></div>${answers(...list)}`);
const briefBox = (...list) => box("plL_bnX", `<div class="fds-aib-header"></div>${answers(...list)}`);

test("이미지 칸 뒤에 있는 관련질문의 출처와 소개 문장을 읽는다", () => {
  const html = box("urB_imM", "이미지") + relatedBox(source("다옴법무사사무소", `${SITE}/${encodeURIComponent("부산법무사비교")}`, "비교 기준"), source("부산지방법원", "https://busan.scourt.go.kr/a.html", "상담 안내")) + box("urB_boR", "웹");
  const { aib, related } = answerBoxes(html);
  assert.equal(aib.shown, false);
  assert.equal(related.shown, true);
  assert.deepEqual(related.sources.map((x) => [x.source.page, x.excerpt]), [["/부산법무사비교", "비교 기준"], ["/a.html", "상담 안내"]]);
});

test("AI 브리핑과 관련질문이 함께 있으면 따로 센다", () => {
  const { aib, related } = answerBoxes(briefBox(source("가", "https://a.example/1", "가 글")) + relatedBox(source("나", "https://b.example/2", "나 글")));
  assert.deepEqual(aib.sources.map((x) => x.name), ["가"]);
  assert.deepEqual(related.sources.map((x) => x.name), ["나"]);
});

test("검색창에 붙은 AI 단추만 있는 화면은 AI 브리핑으로 세지 않는다", () => {
  const { aib, related } = answerBoxes(box("kwX_ndT", '<div class="fds-aib-connected fds-aib-collapsed"></div>') + box("urB_boR", "웹"));
  assert.equal(aib.shown, false);
  assert.equal(related.shown, false);
});
