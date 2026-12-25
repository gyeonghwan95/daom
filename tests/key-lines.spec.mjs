/**
 * 읽는 만큼 그어지는 핵심 밑줄 — 문장 나누기·고르기 회귀 검사(src/lib/readability/key-lines.ts).
 * - 날짜·소수점·조문 번호 안에서 문장을 끊지 않는지
 * - 사무소 안내·서류 목록 같은 줄에는 긋지 않고, 불이익 문장은 붉은 줄(risk)로 고르는지
 * - 첫 화면 요약 항목이 같은 뜻 말(사망 → 상속개시)만으로 엉뚱한 문장에 이어지지 않는지
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  KEY_LINE_LIMITS,
  createSummaryMatcher,
  pickKeyLines,
  scoreSentence,
  splitSentences,
} from "../src/lib/readability/key-lines.ts";
import { askGroups, scoreText } from "../src/lib/readability/page-ask.ts";

const texts = (text) => splitSentences(text).map((s) => s.text);

test("문장 나누기: 마침표 뒤 빈칸에서만 끊고, 날짜·소수·괄호 근거는 문장 안에 둔다", () => {
  assert.deepEqual(
    texts("2025.08.01부터 바뀌었습니다. 수수료는 1.5% 입니다(민법 제1019조). 마지막 줄"),
    ["2025.08.01부터 바뀌었습니다.", "수수료는 1.5% 입니다(민법 제1019조).", "마지막 줄"],
  );
  // 목록 기호는 문장에 넣지 않는다 — 위치(start)도 기호 뒤
  const [first] = splitSentences("✓ 신고 기한은 3개월입니다.");
  assert.equal(first.text, "신고 기한은 3개월입니다.");
  assert.equal(first.start, 2);
});

test("사무소 안내·서류 목록·짧은 줄은 긋지 않는다", () => {
  for (const line of [
    "상담 시 서류·일정·비용 범위를 항목별로 안내합니다.",
    "기한·가족관계·신청 흐름의 자세한 설명은 부산 상속포기 안내에 정리돼 있습니다.",
    "사망일과 부동산 주소만 먼저 보내도 비용 확인에 필요한 항목을 안내받을 수 있습니다.",
    "피상속인 사망 사실을 확인할 수 있는 서류(제적·사망진단서 등)",
    "가능합니다.",
  ]) {
    assert.equal(scoreSentence(line), null, line);
  }
});

test("불이익 문장은 붉은 줄, 구제 방법은 금빛", () => {
  assert.equal(scoreSentence("3개월 안에 포기나 한정승인을 하지 않으면 단순승인한 것으로 봅니다(민법 제1026조 제2호).")?.kind, "risk");
  assert.equal(scoreSentence("상속재산을 처분하면 단순승인한 것으로 봅니다(민법 제1026조 제1호).")?.kind, "risk");
  assert.equal(scoreSentence("재산 조사가 늦어지면 기간 안에 가정법원에 기간 연장을 청구할 수 있습니다.")?.kind, "core");
  const core = scoreSentence("상속포기는 등기소가 아니라 가정법원에 신고합니다. 관할은 고인의 마지막 주소지로 정해집니다.");
  assert.equal(core?.kind, "core");
});

test("고르기: 페이지 5개·문단 1개·소제목 2개까지, 결과는 글 순서", () => {
  const strong = "3개월 안에 포기나 한정승인을 하지 않으면 단순승인한 것으로 봅니다(민법 제1026조 제2호).";
  const blocks = Array.from({ length: 9 }, (_, i) => ({
    section: Math.floor(i / 3),
    sentences: splitSentences(`${strong.replace("3개월", `${i + 1}개월`)} 또 하나의 기한은 6개월 안에 신고해야 합니다.`),
  }));
  const picks = pickKeyLines(blocks, 0);
  assert.equal(picks.length, KEY_LINE_LIMITS.total);
  assert.equal(new Set(picks.map((p) => p.block)).size, picks.length, "문단마다 하나");
  const perSection = new Map();
  for (const p of picks) perSection.set(blocks[p.block].section, (perSection.get(blocks[p.block].section) ?? 0) + 1);
  assert.ok([...perSection.values()].every((n) => n <= KEY_LINE_LIMITS.perSection));
  assert.deepEqual(picks.map((p) => p.block), [...picks.map((p) => p.block)].sort((a, b) => a - b));
});

test("같은 문장이 되풀이되면 처음 것만", () => {
  const line = "기한은 상속개시가 있음을 안 날부터 3개월입니다(민법 제1019조 제1항).";
  const picks = pickKeyLines(
    [
      { section: 0, sentences: splitSentences(line) },
      { section: 1, sentences: splitSentences(line) },
    ],
    0,
  );
  assert.equal(picks.length, 1);
  assert.equal(picks[0].block, 0);
});

test("요약 연결: 요약 낱말이 실제로 든 문장에만 잇고, 주제어 줄은 잇지 않는다", () => {
  const blocks = [
    // 같은 뜻 말(상속개시)만 겹치는 문장 — 잇지 않아야 한다
    { section: 1, sentences: splitSentences("관할은 상속인의 주소가 아니라 고인의 마지막 주소지(상속개시지)로 정합니다(가사소송법 제44조 제1항 제6호).") },
    { section: 1, sentences: splitSentences("3개월 기한은 사망일과 인지일을 구분해 달력에 적습니다.") },
    { section: 2, sentences: splitSentences("배우자·자녀가 공동상속인인데 자녀만 전부 포기하면 배우자가 단독상속인이 되는 경우가 있습니다.") },
  ];
  const summaries = ["사망일과 사망 사실을 안 날", "상속인 구성(배우자·자녀·다음 순위)", "개인파산"];
  const picks = pickKeyLines(blocks, summaries.length, createSummaryMatcher(summaries, { askGroups, scoreText }));
  const linked = Object.fromEntries(picks.filter((p) => p.summary !== null).map((p) => [p.summary, p.block]));
  assert.equal(linked[0], 1, "사망일 → 3개월 기한 문장");
  assert.equal(linked[1], 2, "상속인 구성 → 배우자·자녀 문장");
  assert.equal(linked[2], undefined, "주제어 줄은 잇지 않음");
});
