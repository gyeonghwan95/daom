/**
 * 홈 첫 장면(영상 + 상황 선택판) 회귀 검사.
 * - 배경 영상·첫 프레임 포스터 파일이 있는지, 상담 장면이 맨 앞인지
 * - 상황 선택판 데이터가 상담 신청 단계·계산기와 어긋나지 않는지(계산기 결과 줄 이름이 바뀌면 여기서 잡힌다)
 * - 매매 60일 기한(초일 불산입, 주말이면 다음 월요일)
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import {
  HERO_SCENE_CLIPS,
  HERO_SITUATIONS,
  parseKrDate,
  parseYmd,
  saleDeadline,
} from "../src/lib/home-hero-scene.ts";
import { runToolCalculator } from "../src/lib/tools/calculators.ts";

const ROOT = process.cwd();
const ymd = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

test("배경 영상: 파일과 첫 프레임 포스터가 있고 상담 장면이 맨 앞", () => {
  assert.equal(HERO_SCENE_CLIPS.length, 5);
  assert.equal(HERO_SCENE_CLIPS[0].src, "/video/홈-마주앉은상담.mp4");
  for (const clip of HERO_SCENE_CLIPS) {
    assert.ok(existsSync(join(ROOT, "public", clip.src)), `영상 없음: ${clip.src}`);
    assert.ok(existsSync(join(ROOT, "public", clip.poster)), `포스터 없음: ${clip.poster}`);
    assert.ok(existsSync(join(ROOT, "public", clip.mobileSrc)), `휴대폰 영상 없음: ${clip.mobileSrc}`);
    assert.ok(existsSync(join(ROOT, "public", clip.mobilePoster)), `휴대폰 포스터 없음: ${clip.mobilePoster}`);
    // 휴대폰 360px에서 다섯 칸에 잘리지 않는 길이
    assert.ok(clip.label.trim() && [...clip.label].length <= 6, `장면 이름이 비었거나 김: ${clip.label}`);
  }
});

test("상황 선택판: 다섯 상황, 겹치지 않는 id·상담 단계, 칩은 휴대폰 한 줄에 들어가는 길이", () => {
  assert.equal(HERO_SITUATIONS.length, 5);
  assert.equal(new Set(HERO_SITUATIONS.map((s) => s.id)).size, 5);
  assert.equal(new Set(HERO_SITUATIONS.map((s) => s.preset)).size, 5);
  for (const s of HERO_SITUATIONS) {
    assert.ok([...s.chip].length <= 10, `칩이 깁니다: ${s.chip}`);
    assert.equal(s.steps.length, 3);
    for (const step of s.steps) assert.ok(step.trim(), `${s.id}: 빈 단계`);
    assert.ok(s.tool || s.toolLink, `${s.id}: 기한 도구나 도구 링크가 있어야 함`);
    assert.ok(s.guide.href.startsWith("/") && s.guide.label.trim(), `${s.id}: 안내 페이지 링크`);
  }
});

test("화면 문구에 견적 비교·과장·내부 표현이 없다", () => {
  const banned = /허브|최저가|견적 비교|100%|무조건|최고의|1위/;
  for (const s of HERO_SITUATIONS) {
    const text = [s.chip, s.service, s.title, ...s.steps, s.guide.label].join(" ");
    assert.doesNotMatch(text, banned, `${s.id}: ${text}`);
  }
});

test("계산기 기한 줄: 고른 줄이 실제 계산 결과에 있고 날짜로 읽힌다", () => {
  for (const s of HERO_SITUATIONS) {
    const tool = s.tool;
    if (!tool || tool.kind !== "calculator") continue;
    const result = runToolCalculator(tool.calculatorType, { [tool.field]: "2026-10-20" });
    assert.ok(!result.invalid, `${s.id}: 계산 실패 ${result.summary}`);
    const rows = (result.timeline ?? []).filter((item) => tool.rows.test(item.label));
    assert.ok(rows.length > 0, `${s.id}: 보여 줄 기한 줄이 없음 (${(result.timeline ?? []).map((t) => t.label).join(", ")})`);
    for (const row of rows) assert.ok(parseKrDate(row.date), `${s.id}: 날짜를 읽지 못함 "${row.date}"`);
  }
});

test("상속: 상속포기·한정승인 기한과 상속 취득세 기한 두 줄", () => {
  const s = HERO_SITUATIONS.find((x) => x.id === "inherit");
  assert.ok(s?.tool && s.tool.kind === "calculator");
  const result = runToolCalculator(s.tool.calculatorType, { [s.tool.field]: "2026-10-20" });
  const rows = (result.timeline ?? []).filter((item) => s.tool.rows.test(item.label));
  assert.equal(rows.length, 2);
  assert.equal(ymd(parseKrDate(rows[0].date)), "2027-01-20");
});

test("매매 60일: 잔금일 다음 날부터 세고, 끝날이 토·일요일이면 다음 월요일", () => {
  assert.equal(ymd(saleDeadline(new Date(2026, 9, 20))), "2026-12-21"); // 원래 12-19(토)
  assert.equal(ymd(saleDeadline(new Date(2026, 9, 22))), "2026-12-21"); // 원래 12-21(월)
  assert.equal(ymd(saleDeadline(new Date(2027, 0, 5))), "2027-03-08"); // 원래 03-06(토)
});

test("날짜 입력: 연-월-일만 받고 없는 날짜는 거른다", () => {
  assert.equal(ymd(parseYmd("2026-12-21")), "2026-12-21");
  assert.equal(parseYmd("2027-02-30"), null);
  assert.equal(parseYmd("2026/12/21"), null);
  assert.equal(parseKrDate("2027년 1월 20일(수)")?.getDate(), 20);
  assert.equal(parseKrDate(undefined), null);
});
