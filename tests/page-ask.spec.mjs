/**
 * "이 글에서 묻기" 문단 고르기 회귀 검사 — 생활 말 질문이 본문 말 문단으로 이어지는지.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { askGroups, bestSentence, isGoodMatch, scoreText } from "../src/lib/readability/page-ask.ts";

const pick = (query, paragraphs) => {
  const groups = askGroups(query);
  const ranked = paragraphs
    .map((text, index) => ({ index, ...scoreText(text, groups) }))
    .filter((r) => isGoodMatch(r, groups))
    .sort((a, b) => b.score - a.score);
  return ranked[0]?.index ?? -1;
};

const PARAGRAPHS = [
  "상속등기 자체에는 신청 기한이 없지만 취득세는 상속개시일이 속한 달의 말일부터 6개월 안에 신고해야 합니다.",
  "부동산에 근저당이 설정되어 있어도 상속등기는 할 수 있습니다. 채무는 상속인이 법정상속분대로 이어받습니다.",
  "필요 서류는 가족관계증명서, 제적등본, 상속인 인감증명서와 협의서입니다.",
  "비용은 취득세, 채권, 수수료, 법무사 보수로 나뉩니다.",
];

test("묻는 말 꼬리를 떼고 뜻 없는 말은 버린다", () => {
  const groups = askGroups("아버지 집에 대출 있으면 어떻게 되나요?");
  assert.deepEqual(groups.map((g) => g.words[0]), ["아버지", "집", "대출"]);
  assert.ok(groups[2].words.includes("근저당"));
});

test("대출 질문 → 근저당 문단", () => {
  assert.equal(pick("아버지 집에 대출 있으면 어떻게 되나요?", PARAGRAPHS), 1);
});

test("언제까지 신고해야 하나요 → 기한 문단", () => {
  assert.equal(pick("세금은 언제까지 내야 하나요", PARAGRAPHS), 0);
});

test("얼마나 드나요 → 비용 문단", () => {
  assert.equal(pick("비용이 얼마나 드나요", PARAGRAPHS), 3);
});

test("서류 질문 → 서류 문단", () => {
  assert.equal(pick("필요한 서류 알려주세요", PARAGRAPHS), 2);
});

test("상관없는 질문은 고르지 않는다", () => {
  assert.equal(pick("강아지 산책 시간", PARAGRAPHS), -1);
});

test("문단 안에서 질문에 가까운 문장을 고른다", () => {
  const s = bestSentence(PARAGRAPHS[1], askGroups("빚도 물려받나요"));
  assert.match(s.text, /^채무는/);
});
