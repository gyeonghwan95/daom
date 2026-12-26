import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { buildLawTexts, flat, readSource, SOURCES } from "../scripts/generate-law-texts.mjs";

const SRC = fileURLToPath(new URL("../src/", import.meta.url));
registerHooks({
  resolve(specifier, context, next) {
    return next(specifier.startsWith("@/") ? pathToFileURL(join(SRC, specifier.slice(2))).href : specifier, context);
  },
});
const { LAW_REFS, LAW_TEXTS, matchLawRef, pairsInSentence, toneRuns } = await import("../src/lib/law-refs.ts");

test("화면의 조문은 받아 둔 원문과 글자까지 같다", { skip: !existsSync(SOURCES) }, () => {
  assert.deepEqual(JSON.parse(JSON.stringify(LAW_TEXTS)), JSON.parse(JSON.stringify(buildLawTexts())));
  for (const text of Object.values(LAW_TEXTS)) {
    const source = readSource(text.file);
    for (const paragraph of text.paragraphs) assert.ok(source.includes(flat(paragraph)), `${text.law} ${text.article}`);
  }
});

test("모든 근거 단추에 원문이 있고, 원문이 없는 조문은 목록에 없다", () => {
  for (const ref of LAW_REFS) {
    assert.ok(ref.texts.length > 0, ref.id);
    for (const id of ref.texts) assert.ok(LAW_TEXTS[id]?.paragraphs.length, `${ref.id} → ${id}`);
    assert.equal(LAW_TEXTS[ref.texts[0]].law, ref.law);
    assert.equal(LAW_TEXTS[ref.texts[0]].jo, ref.jo);
  }
  const laws = LAW_REFS.map((ref) => `${ref.law} ${ref.jo}`).join("|");
  assert.doesNotMatch(laws, /특별조치법|주택임대차보호법|상속세 및 증여세법/);
});

test("짝으로 잇는 말은 조문에 글자 그대로 있다", () => {
  for (const ref of LAW_REFS) {
    const text = ref.texts.flatMap((id) => LAW_TEXTS[id].paragraphs).join("\n");
    for (const pair of ref.pairs) assert.ok(text.includes(pair.law), `${ref.id}: ${pair.law}`);
  }
});

test("색칠한 조각을 이으면 원문 그대로다", () => {
  for (const ref of LAW_REFS) {
    for (const id of ref.texts) {
      for (const paragraph of LAW_TEXTS[id].paragraphs) {
        assert.equal(toneRuns(paragraph, ref.pairs).map((run) => run.text).join(""), paragraph);
      }
    }
  }
});

test("문장에 맞는 조문을 고르고 함께 나오는 말만 짝짓는다", () => {
  const sentence = "상속포기는 상속이 시작된 것을 안 날부터 3개월 안에 신고합니다.";
  const hit = matchLawRef([sentence], new Set());
  assert.equal(hit?.ref.id, "renounce");
  assert.deepEqual(pairsInSentence(hit.ref, sentence).map((pair) => pair.law), ["3월", "포기", "안 날"]);
  assert.equal(matchLawRef(["특별한정승인은 채무초과를 안 날부터 3개월 안에 신고합니다."], new Set())?.ref.id, "special-limited");
  assert.equal(matchLawRef(["잔금일부터 60일 안에 소유권이전등기를 신청합니다."], new Set()), null);
  assert.equal(matchLawRef(["임차권등기명령을 신청하면 보증금을 받기 전에 이사할 수 있습니다."], new Set()), null);
});
