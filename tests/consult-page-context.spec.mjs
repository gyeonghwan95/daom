/**
 * 글 끝 '이 내용으로 상담 남기기' → 상담 창 → 접수 메일까지 글 내용이 빠지지 않는지.
 */
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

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

const { CONSULT_SITUATIONS, CONSULT_SITUATION_GROUPS, CONSULT_DOCS_BY_GROUP, suggestSituationsFromPath } = await import("../src/lib/consult-wizard/catalog.ts");
const { buildConsultCarry, buildConsultMessage, buildConsultSummaryLines } = await import("../src/lib/consult-wizard/message.ts");
const { buildChatText, pageTopic } = await import("../src/lib/consult-wizard/page-topic.ts");
const { inquirySituations } = await import("../src/lib/my-situation/page.ts");
const { sanitizeMultiline } = await import("../src/lib/quick-inquiry/core/sanitize.ts");
const { validateInquiryBody } = await import("../src/lib/quick-inquiry/core/validate.ts");
const { MESSAGE_MAX } = await import("../src/lib/quick-inquiry/core/constants.ts");

const draft = (patch = {}) => ({
  step: 1, situationIds: [], situationNote: "", documentIds: [], name: "", contact: "", contactPreference: "any", contactTime: "any",
  consent: false, pageTitle: "", pageUrl: "", ...patch,
});

test("글마다 그 글의 상황이 골라진다", () => {
  const cases = [
    ["/부산강제집행법무사", "", ["enforcement"]],
    ["/부산고소장작성", "", ["complaint"]],
    ["/부산상속포기", "", ["inheritance-renunciation"]],
    ["/근저당말소비용", "", ["mortgage"]],
    ["/부산가압류신청", "", ["provisional"]],
    ["/부산가압류말소등기", "", ["registry-fix"]],
    ["/통장압류해제신청", "", ["account-seized"]],
    ["/광안역전세권설정", "", ["lease-right"]],
    ["/임차권등기명령기간", "", ["jeonse-deposit"]],
    ["/공탁자가진단", "부산 공탁 자가진단 — 채권·보증금 공탁", ["deposit-office"]],
    ["/부산이혼재산분할등기", "", ["divorce-transfer"]],
    ["/수영구부동산등기", "", ["ownership-transfer"]],
    ["/부산경매인도명령", "", ["eviction"]],
    ["/대표자사망시법인등기", "", ["corporate"]],
    ["/부산법인해산청산등기", "", ["corporate-close"]],
    ["/부산기관법률특강", "", ["lecture"]],
    // 영문 주소는 큰제목으로
    ["/blog/mortgage-cancellation-risks", "근저당 말소를 안 하면 생기는 문제", ["mortgage"]],
    ["/situations/inheritance-unknown-debt", "부모님 빚이 있는지 모르는데 상속을 받아도 되나요?", ["inheritance-registration", "family-passed"]],
  ];
  for (const [path, heading, expected] of cases) {
    assert.deepEqual(suggestSituationsFromPath(encodeURI(path), heading), expected, path);
  }
});

test("여러 업무를 함께 다루는 글은 한 가지로 짐작하지 않는다", () => {
  assert.deepEqual(suggestSituationsFromPath("/광안동법무사", "부산 광안동 법무사, 행정동 실거주 아파트 소유권"), []);
  assert.deepEqual(suggestSituationsFromPath("/업무사례/부산감전동법무사", "부산 감전동 업무 사례 상속·매매"), []);
  assert.deepEqual(suggestSituationsFromPath("/업무사례/부산정관읍법무사", "부산 정관읍 업무 사례"), []);
  assert.deepEqual(suggestSituationsFromPath("/등기어디서하나요", "등기 어디서 하나요 — 상담 전 확인 가이드"), []);
});

test("상황 항목은 빠짐없이 한 묶음에만 있고 서류 묶음이 있다", () => {
  const grouped = CONSULT_SITUATION_GROUPS.flatMap((group) => group.ids);
  assert.equal(new Set(grouped).size, grouped.length);
  assert.deepEqual([...grouped].sort(), CONSULT_SITUATIONS.map((item) => item.id).sort());
  for (const item of CONSULT_SITUATIONS) assert.ok(CONSULT_DOCS_BY_GROUP[item.docGroup]?.length, item.id);
  // 간편 상담 페이지 본문 선택판은 처음 18개 그대로(서버 HTML이 바뀌지 않게)
  assert.equal(CONSULT_SITUATIONS.filter((item) => !item.panelOnly).length, 18);
});

test("보신 글·핵심 문장·상황·메모가 접수 본문에 모두 들어가고, 뺀 것은 빠진다", () => {
  const value = draft({
    topic: "부산 강제집행 법무사", topicOn: true, situationIds: ["enforcement", "provisional"], situationNote: "판결문은 있습니다",
    pageLines: [{ text: "재산 종류별로 신청서가 다릅니다.", on: true }, { text: "뺀 문장입니다.", on: false }, { text: "집행비용은 채무자가 부담합니다.", on: true }],
    mySituationIds: ["seized"], mySituationNote: "압류·가압류·경매가 걸려 있음", checklistNote: "있음 1/3 — 판결문",
  });
  const message = buildConsultMessage(value);
  assert.match(message, /^보신 글: 부산 강제집행 법무사$/m);
  assert.match(message, /^상담 분야·상황: 판결은 받았는데 돈을 못 받고 있어요 \/ 상대방 재산을/m);
  assert.match(message, /^글에서 담아 온 내용:\n1\. 재산 종류별로 신청서가 다릅니다\.\n2\. 집행비용은 채무자가 부담합니다\.$/m);
  assert.match(message, /한 줄 메모: 판결문은 있습니다/);
  assert.match(message, /페이지 서류 체크: 있음 1\/3/);
  assert.doesNotMatch(message, /뺀 문장/);
  assert.doesNotMatch(buildConsultMessage({ ...value, topicOn: false }), /보신 글/);
  assert.ok(buildConsultSummaryLines(value).some((row) => row.label === "담아 온 내용" && row.value.includes("집행비용")));
  const carry = buildConsultCarry(value);
  assert.match(carry, /집행비용은 채무자가 부담합니다/);
  assert.doesNotMatch(carry, /성함|단계형 상담 신청/);
});

test("상황을 고르지 않아도 어느 글을 보고 묻는지 남는다", () => {
  const message = buildConsultMessage(draft({ topic: "부산 광안동 법무사", topicOn: true }));
  assert.match(message, /보신 글: 부산 광안동 법무사/);
  assert.doesNotMatch(message, /업무명을 모르겠어요/);
});

test("서버가 줄바꿈을 살리고, 가장 길게 채워도 잘리지 않는다", () => {
  assert.equal(sanitizeMultiline(" 가  나 \r\n\r\n\r\n\r\n <b>다</b>\t라 ", 100), "가 나\n\n다 라");
  assert.equal(sanitizeMultiline("가\u0000나", 10), "가나");
  const message = buildConsultMessage(draft({
    topic: "가".repeat(71), topicOn: true, situationIds: CONSULT_SITUATIONS.map((item) => item.id), situationNote: "나".repeat(400),
    pageLines: Array.from({ length: 5 }, () => ({ text: "다".repeat(150), on: true })), checklistNote: "라".repeat(600), name: "마".repeat(20),
    mySituationNote: "바".repeat(300),
  }));
  assert.ok(message.length < MESSAGE_MAX, String(message.length));
  const result = validateInquiryBody({ message, contact: "010-1234-5678", consent: true, turnstileToken: "t" });
  assert.equal(result.ok, true);
  assert.match(result.data.message, /\n5\. 다+\n/);
});

test("Cloudflare 함수 쪽 사본이 같다", () => {
  for (const file of ["sanitize", "validate", "notify"]) {
    const read = (dir) => readFileSync(new URL(`../${dir}/${file}.ts`, import.meta.url), "utf8").replaceAll("\r\n", "\n");
    assert.equal(read("functions/_lib/quick-inquiry"), read("src/lib/quick-inquiry/core"), file);
  }
});

test("업무 글이 아닌 화면에서는 보신 글을 적지 않고, 긴 제목은 줄인다", () => {
  for (const path of ["/", "/contact", "/contact/inquiry", "/search", "/%EC%83%81%EB%8B%B4", "/cases", "/업무사례/지역별"]) assert.equal(pageTopic(path, "제목"), "", path);
  assert.equal(pageTopic("/부산상속포기", " 부산 상속포기\n 법무사 "), "부산 상속포기 법무사");
  assert.ok(pageTopic("/긴글", `${"가".repeat(80)}`).length <= 71);
  assert.equal(buildChatText("부산 공탁", ["첫째."]), "‘부산 공탁’ 글을 보고 문의드립니다.\n1. 첫째.");
});

test("다른 글에서 골라 둔 상황은 이 글에 해당할 때만 켜 둔다", () => {
  assert.deepEqual(inquirySituations(["loan", "tenant"], ["loan", "minor"]), { options: ["loan", "tenant", "minor"], selected: ["loan"] });
  assert.deepEqual(inquirySituations([], ["minor"]), { options: ["minor"], selected: ["minor"] });
});
