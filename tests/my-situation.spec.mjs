import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { existsSync } from "node:fs";
import { join } from "node:path";

// "@/…"와 확장자 없는 상대 경로를 node가 직접 읽게 한다
const SRC = fileURLToPath(new URL("../src/", import.meta.url));
registerHooks({
  resolve(specifier, context, next) {
    const base = specifier.startsWith("@/")
      ? join(SRC, specifier.slice(2))
      : specifier.startsWith(".") && context.parentURL?.includes("/src/")
        ? fileURLToPath(new URL(specifier, context.parentURL))
        : null;
    if (base) for (const file of [`${base}.ts`, base]) if (existsSync(file)) return next(pathToFileURL(file).href, context);
    return next(specifier, context);
  },
});

const { MY_SITUATIONS, clauseOf, situationsOfRow, situationsOfSentence } = await import("../src/lib/my-situation/options.ts");
const { mergeSituations, mySituationNote, parseMySituation, situationsFromCaseFile, toggleSituation } = await import("../src/lib/my-situation/memory.ts");
const { buildConsultMessage, buildConsultSummaryLines } = await import("../src/lib/consult-wizard/message.ts");

test("조건 문장에서 상황을 읽는다", () => {
  assert.deepEqual(situationsOfSentence("미성년 상속인이 있는 경우 특별대리인 선임이 필요할 수 있습니다."), ["minor"]);
  assert.deepEqual(situationsOfSentence("대출이 남아 있으면 말소 서류를 잔금일에 함께 받습니다."), ["loan"]);
  assert.deepEqual(situationsOfSentence("상속인 중 해외 거주자가 있으면 서명 인증 서류를 먼저 준비합니다."), ["abroad"]);
});

test("조건 문장이 아니거나 상황을 가릴 수 없으면 고르지 않는다", () => {
  assert.equal(clauseOf("미성년 상속인은 특별대리인이 대신 서명합니다."), null);
  assert.deepEqual(situationsOfSentence("미성년 상속인은 특별대리인이 대신 서명합니다."), []);
  assert.deepEqual(situationsOfSentence("서류가 모두 준비되면 등기소에 접수합니다."), []);
  assert.deepEqual(situationsOfSentence("부산지방법원에 접수하면 영수증을 드립니다."), []);
});

test("사는 쪽·파는 쪽은 표에서만 맞춰 본다", () => {
  assert.deepEqual(situationsOfRow("매수인"), ["buyer"]);
  assert.deepEqual(situationsOfRow("매도인"), ["seller"]);
  assert.deepEqual(situationsOfRow("매도인·매수인"), []);
  assert.deepEqual(situationsOfSentence("매도인이 서류를 늦게 주는 경우 잔금일을 다시 정합니다."), []);
});

test("업무를 모두 늘어놓은 표 줄은 한 상황으로 보지 않는다", () => {
  assert.deepEqual(situationsOfRow("상속·매매·증여·근저당"), []);
});

test("정리표 답은 고른 것으로 보고, 직접 끈 것은 다시 켜지지 않는다", () => {
  const derived = situationsFromCaseFile({ files: { sale: { third: "buyer" }, headOffice: { third: "outside" } } });
  assert.deepEqual(derived, ["crossRegion", "buyer"]);
  assert.deepEqual(mergeSituations({ ids: ["loan"], off: [] }, derived), ["loan", "crossRegion", "buyer"]);
  const off = toggleSituation({ ids: [], off: [] }, derived, "buyer");
  assert.deepEqual(mergeSituations(off, derived), ["crossRegion"]);
});

test("사는 쪽과 파는 쪽은 함께 고를 수 없다", () => {
  const next = toggleSituation({ ids: ["buyer", "loan"], off: [] }, ["buyer", "loan"], "seller");
  assert.deepEqual(mergeSituations(next, ["buyer"]), ["loan", "seller"]);
});

test("30일이 지났거나 모르는 값은 버린다", () => {
  const now = Date.now();
  assert.deepEqual(parseMySituation(JSON.stringify({ at: now - 31 * 86_400_000, ids: ["minor"], off: [] }), now).ids, []);
  assert.deepEqual(parseMySituation(JSON.stringify({ at: now, ids: ["minor", "없는것", 3], off: "x" }), now), { at: now, ids: ["minor"], off: [] });
  assert.deepEqual(parseMySituation("{깨진 값", now).ids, []);
});

test("고른 상황이 상담 메모와 접수 내용에 들어가고, 빼면 사라진다", () => {
  const draft = {
    step: 1, situationIds: [], situationNote: "", documentIds: [], name: "", contact: "", contactPreference: "any", contactTime: "any",
    consent: false, pageTitle: "", pageUrl: "", mySituationNote: mySituationNote(["minor", "loan"]),
  };
  assert.match(buildConsultMessage(draft), /내 상황: 미성년 상속인·당사자가 있음 \/ 부동산에 대출·근저당이 있음/);
  assert.ok(buildConsultSummaryLines(draft).some((line) => line.label === "내 상황"));
  assert.doesNotMatch(buildConsultMessage({ ...draft, mySituationNote: "" }), /내 상황:/);
});

test("화면 문구에 판단·보장 표현이 없다", () => {
  for (const { label, note } of MY_SITUATIONS) assert.doesNotMatch(`${label} ${note}`, /반드시|무조건|확실|보장|해결|최고/);
});
