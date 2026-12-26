/**
 * 문장 공유 주소 회귀 검사(src/lib/share/text-fragment.ts) — 텍스트 조각 문법을 어기면 브라우저가 조각을 통째로 무시한다.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildSentenceShareUrl,
  contextHead,
  contextTail,
  edgePieces,
  encodeFragmentPart,
  parseSentenceMark,
  sentenceMark,
  textDirective,
} from "../src/lib/share/text-fragment.ts";

const SHORT = "신고 기한은 상속개시 있음을 안 날부터 3개월입니다.";
const LONG =
  "상속포기와 한정승인은 등기소가 아니라 법원에 신고하는 절차이고, 기준은 상속인이 사는 곳이 아니라 고인의 마지막 주소(상속개시지)입니다(가사소송법 제44조 제1항 제6호).";

test("구분 기호(- , &)와 특수문자는 퍼센트 인코딩 — 안 하면 조각이 쪼개진다", () => {
  assert.equal(encodeFragmentPart("가-나,다&라"), "%EA%B0%80%2D%EB%82%98%2C%EB%8B%A4%26%EB%9D%BC");
  assert.ok(!/[-,&()'!*]/.test(encodeFragmentPart("제1항(가) 'a' !*")));
});

test("짧은 문장은 전체를, 긴 문장은 처음·끝 조각(textStart,textEnd)으로 가리킨다", () => {
  const short = textDirective(SHORT);
  assert.equal(short.split(",").length, 1);
  assert.equal(decodeURIComponent(short.slice(5)), SHORT);

  const long = textDirective(LONG);
  const [start, end] = long.slice(5).split(",").map(decodeURIComponent);
  assert.ok(LONG.startsWith(start) && LONG.endsWith(end));
  assert.ok(start.length >= 28 && end.length >= 28);
  assert.ok(LONG.indexOf(start) + start.length <= LONG.lastIndexOf(end), "처음·끝 조각이 겹치지 않는다");
});

test("맥락(prefix·suffix)은 단어 중간에서 자르지 않고, 쓸 단어가 없으면 붙이지 않는다", () => {
  assert.equal(contextTail("앞 문장이 이어집니다. 별표 5)."), "이어집니다. 별표 5).", "자른 자리가 단어 시작이면 그대로");
  assert.equal(contextTail("앞문장이길게이어집니다. 별표 5)."), "별표 5).", "잘린 첫 단어는 버린다");
  assert.equal(contextTail("한단어만있는긴글자열로시작합니다"), "");
  assert.equal(contextHead("다음 문장이 곧 이어집니다 그리고 더"), "다음 문장이 곧 이어집니다", "자른 자리가 단어 끝이면 그대로");
  assert.equal(contextHead("다음 문장이 곧이어집니다만도 그리고 더"), "다음 문장이", "잘린 끝 단어는 버린다");
  const d = textDirective(SHORT, { prefix: "앞 문장입니다. 별표 5).", suffix: "다음 문장은 이렇게 시작합니다" });
  const parts = d.slice(5).split(",");
  assert.ok(parts[0].endsWith("-") && parts.at(-1).startsWith("-"), "prefix- … -suffix 형태");
  assert.equal(parts.length, 3);
});

test("공유 주소: ?from= 뒤에 표시와 텍스트 조각, 해시 표시는 되읽힌다", () => {
  const url = buildSentenceShareUrl("https://example.com/강서구상속포기?from=family", LONG);
  assert.match(url, /^https:\/\/example\.com\/강서구상속포기\?from=family#kl-[0-9a-z]+:~:text=/);
  const hash = url.slice(url.indexOf("#"));
  assert.equal(parseSentenceMark(hash), sentenceMark(LONG));
  // 브라우저가 텍스트 조각을 떼어 낸 뒤의 해시도 읽힌다
  assert.equal(parseSentenceMark(`#kl-${sentenceMark(LONG)}`), sentenceMark(LONG));
  assert.equal(parseSentenceMark("#section-1"), null);
  assert.equal(parseSentenceMark(""), null);
});

test("표시는 빈칸·줄바꿈 차이에 흔들리지 않고, 다른 문장과는 다르다", () => {
  assert.equal(sentenceMark("신고 기한은   3개월입니다."), sentenceMark("신고 기한은\n3개월입니다."));
  assert.notEqual(sentenceMark(SHORT), sentenceMark(LONG));
  assert.equal(edgePieces("짧은 글"), null);
});
