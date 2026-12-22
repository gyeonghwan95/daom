/**
 * 상속 가계도·내 사건 정리표의 상속인 계산(민법 제1000·1003·1009조 일반 원칙) 회귀 검사.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { agreementSigners, computeHeirs, fractionText } from "../src/lib/case-file/heirs.ts";

const shares = (input) =>
  computeHeirs(input).heirs.map((h) => `${h.label}:${fractionText(h)}`);

test("배우자 + 자녀 2명: 배우자 3/7, 자녀 각 2/7, 세 명이 협의서에 서명", () => {
  const result = computeHeirs({ spouse: true, children: 2 });
  assert.deepEqual(shares({ spouse: true, children: 2 }), ["배우자:3/7", "자녀 1:2/7", "자녀 2:2/7"]);
  assert.equal(agreementSigners(result), 3);
  assert.equal(result.rank, "child");
});

test("자녀가 있으면 부모는 상속인이 아니다", () => {
  const result = computeHeirs({ spouse: false, children: 1, parents: 2 });
  assert.deepEqual(shares({ spouse: false, children: 1, parents: 2 }), ["자녀:전부"]);
  assert.equal(result.parentsExcludedByChildren, true);
  assert.equal(agreementSigners(result), 0);
});

test("자녀 없이 배우자 + 부모 2명: 배우자 3/7, 부모 각 2/7", () => {
  assert.deepEqual(shares({ spouse: true, children: 0, parents: 2 }), ["배우자:3/7", "아버지:2/7", "어머니:2/7"]);
});

test("배우자가 있고 자녀·부모가 없으면 형제자매가 있어도 배우자 단독", () => {
  const result = computeHeirs({ spouse: true, children: 0, parents: 0, siblings: 3 });
  assert.deepEqual(shares({ spouse: true, siblings: 3 }), ["배우자:전부"]);
  assert.equal(result.siblingsExcludedBySpouse, true);
});

test("배우자·자녀·부모가 없으면 형제자매가 똑같이 나눈다", () => {
  assert.deepEqual(shares({ siblings: 2 }), ["형제자매 1:1/2", "형제자매 2:1/2"]);
});

test("아무도 없으면 4순위 확인", () => {
  const result = computeHeirs({});
  assert.equal(result.needsFourthRank, true);
  assert.equal(result.heirs.length, 0);
});

test("입력 범위를 넘으면 잘라 낸다(자녀 6명까지)", () => {
  assert.equal(computeHeirs({ children: 40 }).heirs.length, 6);
  assert.equal(computeHeirs({ children: -3, spouse: true }).heirs.length, 1);
});
