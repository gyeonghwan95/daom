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

test("틀 문장·면책 문장·주소 문장·예시 문장은 긋지 않는다", () => {
  for (const line of [
    "부동산등기 비용 사건은 서류·관할·기한에 따라 진행 순서가 달라집니다.",
    "서구에 본점을 두는 회사의 상업등기는 부산 전역과 같이 부산지방법원 등기국(부산광역시 연제구 법원로 8) 관할입니다.",
    "연산역(연제구) 소재 부동산의 등기는 부산지방법원 등기국 관할입니다.",
    "기간은 사건·보정·법원 일정에 따라 달라 확정 일정을 약속하지 않습니다.",
    "이해를 위한 예시로, 부모 소유의 부산 아파트 지분 일부를 자녀에게 이전하려는 경우가 있습니다.",
    "카드값·여러 곳 대출이 쌓였을 때 많은 분들이 개인회생을 볼 수 있는지부터 찾습니다.",
  ]) {
    assert.equal(scoreSentence(line), null, line);
  }
});

test("붉은 줄은 해로운 결과가 있을 때만 — 규칙 설명은 금빛", () => {
  const rule = scoreSentence("개인파산은 주소지를 관할하는 회생법원에 신청하고, 반대 의사를 밝히지 않으면 면책도 함께 신청한 것으로 봅니다.");
  assert.equal(rule?.kind, "core");
  assert.ok(rule.score >= KEY_LINE_LIMITS.fillScore, `법적 효과 문장은 보충 기준 이상: ${rule.score}`);
  assert.equal(scoreSentence("상호·목적·임원·자본금을 한 번에 맞추지 않으면 보정과 일정 지연이 반복됩니다.")?.kind, "risk");
});

test("기준에 한두 점 모자라 0~1개로 남는 페이지는 2점 이상으로 2개를 채운다", () => {
  const blocks = [
    { section: 0, sentences: splitSentences("소유권이전등기는 매수인이 사는 곳이 아니라 부동산 소재지를 관할하는 등기소에 신청합니다.") },
    { section: 1, sentences: splitSentences("부산 소유권이전등기는 등기원인이 정해지는 순간 신고 기한과 취득세 표준세율이 함께 정해집니다.") },
    { section: 2, sentences: splitSentences("경우가 많아서 보통은 그렇게 합니다만 개별 사정은 다릅니다.") },
  ];
  const picks = pickKeyLines(blocks, 0);
  assert.equal(picks.length, KEY_LINE_LIMITS.fillTo);
  assert.deepEqual(picks.map((p) => p.block), [0, 1]);
});

test("어느 업무에나 붙는 틀 문장은 말이 세도(기한·과태료) 긋지 않는다", () => {
  for (const line of [
    "관할·당사자·원인서류·기한을 먼저 맞추는 것이 공통 포인트입니다.",
    "절차가 필요한 시점과 기한을 먼저 보면 판단이 쉽습니다.",
    "결의·인가 주체를 확인하지 않으면 서류가 어긋나기 쉽습니다.",
    "신청 주체와 확인 서류를 맞추지 않으면 접수가 어긋나기 쉽습니다.",
    "지연하거나 잘못 처리하면 보정·재신청·과태료·기한 문제로 이어질 수 있습니다.",
    "지연하거나 누락하면 등기 기한 경과 위험이 있습니다.",
    "준비가 덜 된 상태에서 직접 진행하면 기본재산 증빙 누락 같은 실수가 생기기 쉽습니다.",
    "경남 유증등기는 상속과 같이 관할 특례 검토 대상입니다.",
    "본 안내는 일반적인 정보이며, 개별 사건은 등기부·계약서를 확인한 뒤 기한이 확정됩니다.",
    "다옴법무사사무소는 부산 해운대구에 있으며, 그 지역에 사무소가 있다는 뜻은 아닙니다.",
    "행정 구분: 범방동은 법정동이며, 주민등록·증명서 업무는 녹산동 행정복지센터가 맡습니다.",
  ]) {
    assert.equal(scoreSentence(line), null, line);
  }
});

test("판단을 가르는 문장 — 안 되는 것·접수처·조문 근거·잘못했을 때 결과를 잡는다", () => {
  for (const line of [
    "누가 상속인인지 확정되지 않으면 ‘연락두절’만으로 등기·포기를 진행할 수 없습니다.",
    "재산명시와 재산조회는 재산을 찾는 절차일 뿐 돈을 받는 절차가 아닙니다.",
    "매매·증여 같은 부동산등기는 부동산 소재지를 관할하는 등기소에 신청합니다(부동산등기법 제7조).",
    "취득세는 등기 신청 전에 부산진구청에 신고·납부합니다.",
    "예술인 등록·단체 등록과 법인 설립은 별개이므로, 등록만으로 등기부가 생기지 않습니다.",
  ]) {
    const scored = scoreSentence(line);
    assert.ok(scored && scored.score >= KEY_LINE_LIMITS.fillScore, `${line} → ${scored?.score}`);
    assert.equal(scored.kind, "core", line);
  }
  const setback = scoreSentence("관할 오접수는 반려·이송 사유가 될 수 있습니다.");
  assert.equal(setback?.kind, "risk");
  assert.ok(setback.score >= KEY_LINE_LIMITS.fillScore);
});

test("조건이 어긋나면 멈추는 일·있어야만 되는 일을 잡고, 비슷한 꼴의 틀 문장은 고르지 않는다", () => {
  for (const [line, kind] of [
    ["정관과 실제 임원·주소가 다르면 접수가 멈춥니다.", "risk"],
    ["인지 금액이 틀리면 접수가 반려될 수 있습니다.", "risk"],
    ["판결은 확정 또는 가집행 선고가 있어야 집행문을 받을 수 있습니다(제30조①).", "core"],
    ["남은 재산은 특별연고자 분여 청구가 없으면 국가에 귀속됩니다.", "core"],
    ["대장이 없으면 대장부터 만들어야 보존등기를 할 수 있습니다.", "core"],
  ]) {
    const scored = scoreSentence(line);
    assert.ok(scored && scored.score >= KEY_LINE_LIMITS.fillScore, `${line} → ${scored?.score}`);
    assert.equal(scored.kind, kind, line);
  }
  for (const line of [
    "신청 주체와 확인 서류를 맞추지 않으면 접수가 어긋나기 쉽습니다.",
    "회사 설립등기는 서류 하나가 빠지면 접수가 늦어지기 쉬워서, 준비 순서를 먼저 아는 것이 좋습니다.",
    "대표 상속인이 없으면 순서대로 서류를 우편으로 돌리며 진행 상황을 공유하는 방법도 있습니다.",
    "이름·생년월일이 다르면 추가 확인이 필요할 수 있습니다.",
    "서류가 없으면 상담으로 확인하고 등기 접수가 막히지 않게 도와드립니다.",
  ]) {
    assert.ok((scoreSentence(line)?.score ?? 0) < KEY_LINE_LIMITS.fillScore, line);
  }
});

test("불이익이 없다는 문장은 붉은 줄이 아니다", () => {
  const line = scoreSentence("상속등기는 법에 정한 신청기한이 없고, 늦게 해도 과태료가 부과되지 않습니다.");
  assert.equal(line?.kind, "core");
  assert.ok(line.score >= KEY_LINE_LIMITS.fillScore);
});

test("문단이 하나뿐인 글은 같은 문단의 센 문장으로 2개를 채운다", () => {
  const blocks = [
    { section: 0, sentences: splitSentences("3개월 안에 포기나 한정승인을 하지 않으면 단순승인한 것으로 봅니다(민법 제1026조 제2호). 기한은 상속개시가 있음을 안 날부터 3개월입니다(민법 제1019조 제1항).") },
  ];
  const picks = pickKeyLines(blocks, 0);
  assert.equal(picks.length, KEY_LINE_LIMITS.fillTo);
  assert.ok(picks[0].sentence.start < picks[1].sentence.start);
});
