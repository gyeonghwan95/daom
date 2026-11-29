/**
 * 상속포기·한정승인 기간 계산기 회귀 검사.
 * 민법 제157조(초일 불산입)·제160조(역에 의한 계산, 해당일 없으면 말일)·제161조(토요일·공휴일이면 익일, 일요일만 반영).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { civilMonthPeriodEnd, parseInputDate, runToolCalculator } from "../src/lib/tools/calculators.ts";

const ymd = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const at = (s) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const end3 = (s) => ymd(civilMonthPeriodEnd(at(s), 3).end);

test("일반 날짜: 안 날 다음 날부터 3개월째 같은 날의 전날", () => {
  assert.equal(end3("2026-09-01"), "2026-12-01"); // 화요일
});

test("월말: 2월 28일에 알면 5월 31일(3개월은 90일이 아님)", () => {
  assert.equal(end3("2027-02-28"), "2027-05-31");
});

test("최종 월에 해당일이 없으면 그 달 말일", () => {
  assert.equal(end3("2026-01-30"), "2026-04-30");
});

test("윤년 2월 말일", () => {
  assert.equal(end3("2027-11-29"), "2028-02-29");
});

test("말일이 토요일·일요일이면 다음 월요일", () => {
  const r = civilMonthPeriodEnd(at("2026-10-02"), 3); // 원래 2027-01-02(토)
  assert.equal(ymd(r.end), "2027-01-04");
  assert.equal(r.shiftedFrom && ymd(r.shiftedFrom), "2027-01-02");
  assert.equal(end3("2026-11-30"), "2027-03-01"); // 원래 2027-02-28(일)
});

test("잘못된 입력은 오류로만 처리하고 우선도 평가를 내지 않는다", () => {
  for (const bad of ["", "202609-01-01", "2026-02-30", "2099-01-01"]) {
    const r = runToolCalculator("inheritance-renunciation-deadline", { situation: "general", knownDate: bad });
    assert.equal(r.invalid, true, `입력 ${JSON.stringify(bad)}`);
    assert.equal(r.timeline, undefined);
  }
  assert.ok("error" in parseInputDate("2099-01-01", "날짜"));
});

test("정상 입력은 값이 계산에 반영된다", () => {
  const r = runToolCalculator("inheritance-renunciation-deadline", { situation: "general", knownDate: "2026-09-01" });
  assert.equal(r.invalid, undefined);
  assert.ok(r.details[0].includes("2026") && r.details[0].includes("9월 1일"));
  assert.ok(r.timeline?.some((t) => t.date?.includes("12월 1일")));
});

test("추가 사실이 필요한 상황은 날짜를 계산하지 않는다", () => {
  for (const situation of ["later-heir", "minor-or-incapacity", "debt-found-later", "unknown"]) {
    const r = runToolCalculator("inheritance-renunciation-deadline", { situation, knownDate: "2026-09-01" });
    assert.equal(r.invalid, undefined);
    assert.equal(r.timeline, undefined, situation);
  }
});

// ── 비용 계산기: 법정 세율·수수료(2025년 8월 1일 시행 등기신청수수료) ──
const totalOf = (r) => Number(/약 ([\d,]+)원/.exec(r.summary)[1].replace(/,/g, ""));

test("매매 1주택 6억 이하: 취득세 1% + 지방교육세 0.1%, 85㎡ 이하 농특세 비과세", () => {
  const r = runToolCalculator("real-estate-sale-cost", { salePrice: "500,000,000", smallHouse: "yes" });
  assert.equal(totalOf(r), 5_000_000 + 500_000 + 18_000);
});

test("매매 1주택 7.5억: 구간 세율 2%, 지방교육세 0.2%, 농특세 0.2%", () => {
  const r = runToolCalculator("real-estate-sale-cost", { salePrice: "750000000" });
  assert.equal(totalOf(r), 15_000_000 + 1_500_000 + 1_500_000 + 18_000);
});

test("조정대상지역 밖 3주택은 8% 중과, 조정대상지역 2주택도 8%", () => {
  const a = runToolCalculator("real-estate-sale-cost", { salePrice: "300000000", houseCount: "3" });
  const b = runToolCalculator("real-estate-sale-cost", { salePrice: "300000000", houseCount: "2", adjustedArea: "yes" });
  assert.equal(totalOf(a), 24_000_000 + 1_200_000 + 1_800_000 + 18_000);
  assert.equal(totalOf(a), totalOf(b));
});

test("상가·토지 4.6%, 전자신청 수수료는 부동산마다 10,000원", () => {
  const r = runToolCalculator("real-estate-sale-cost", { salePrice: "300000000", propertyType: "other", propertyCount: "2", filingMethod: "electronic" });
  assert.equal(totalOf(r), 13_800_000 + 20_000);
});

test("법인설립: 최저 등록면허세 112,500원 + 교육세 22,500원 + 서면 35,000원", () => {
  const r = runToolCalculator("company-establishment-cost", { capital: "10000000" });
  assert.equal(totalOf(r), 170_000);
  const big = runToolCalculator("company-establishment-cost", { capital: "100000000", overcrowded: "yes", filingMethod: "electronic" });
  assert.equal(totalOf(big), 1_200_000 + 240_000 + 20_000);
});

test("상속포기·한정승인 법원 실비: 1인 인지대 5,000원 + 송달료 6회분", () => {
  const r = runToolCalculator("inheritance-court-cost", { applicants: "3" });
  assert.equal(totalOf(r), 3 * (5_000 + 6 * 5_640));
  assert.equal(runToolCalculator("inheritance-court-cost", { applicants: "0" }).invalid, true);
});

test("구간 세율(7억, 1.6667%)도 10원 단위가 정확하다", () => {
  const r = runToolCalculator("real-estate-sale-cost", { salePrice: "700000000", smallHouse: "yes" });
  assert.equal(totalOf(r), 11_666_900 + 1_166_900 + 18_000);
});
