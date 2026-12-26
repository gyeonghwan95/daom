import assert from "node:assert/strict";
import test from "node:test";
import { sentenceStart, spreadMarks } from "../src/lib/readability/rail-marks.ts";
import { docSceneProgress, docSceneRatio, docSceneTimeline } from "../src/lib/readability/doc-scene-layout.ts";
import { LAWYER_MARGIN_NOTES } from "../src/data/lawyer-margin-notes.ts";

test("눈금 점은 글 순서를 지키고 서로 가리지 않으며 눈금 밖으로 나가지 않는다", () => {
  assert.deepEqual(spreadMarks([], 200, 20), []);
  assert.deepEqual(spreadMarks([0.5], 200, 20), [100]);
  for (const ratios of [[0.1, 0.11, 0.12], [0.97, 0.98, 0.99, 1], [0, 0, 0, 0.5], [-1, 2]]) {
    const out = spreadMarks(ratios, 200, 20);
    assert.ok(out[0] >= 0 && out.at(-1) <= 200, String(out));
    for (let i = 1; i < out.length; i += 1) assert.ok(out[i] - out[i - 1] >= 20 - 1e-6, String(out));
  }
});

test("자리가 모자라면 점을 고르게 나눈다", () => {
  const out = spreadMarks([0.5, 0.5, 0.5, 0.5, 0.5], 40, 20);
  assert.deepEqual(out.map(Math.round), [0, 10, 20, 30, 40]);
});

test("말풍선 문장은 낱말 중간에서 끊지 않는다", () => {
  assert.equal(sentenceStart("짧은 문장입니다."), "짧은 문장입니다.");
  const long = "상속포기는 상속개시가 있음을 안 날부터 3개월 안에 가정법원에 신고해야 하고 기간을 넘기면 어렵습니다.";
  const cut = sentenceStart(long);
  assert.ok(cut.length <= 45 && cut.endsWith("…"));
  assert.ok(long[cut.length - 1] === " " || long.startsWith(cut.slice(0, -1)));
});

test("서류 장면: 서류가 차례로 내려온 뒤에 도장이 찍힌다", () => {
  for (const count of [3, 5, 8]) {
    const { sheets, stamp } = docSceneTimeline(count);
    assert.equal(sheets.length, count);
    for (let i = 1; i < count; i += 1) assert.ok(sheets[i][0] > sheets[i - 1][0]);
    assert.ok(sheets.at(-1)[1] <= stamp[0] + 1e-9 && stamp[0] < stamp[1] && stamp[1] < stamp[2]);
    assert.ok(docSceneRatio(count) > 0.5);
  }
});

test("서류 장면: 진행값은 스크롤을 따라 0에서 1까지만 움직인다", () => {
  assert.equal(docSceneProgress(2000, 400, 800), 0);
  assert.equal(docSceneProgress(-500, 400, 800), 1);
  const mid = docSceneProgress(400, 400, 800);
  assert.ok(mid > 0 && mid < 1);
});

test("여백 메모: 한두 줄, 근거가 있고 단정·보장·내부 표현이 없다", () => {
  const banned = /같은 업무|여기가 맞나요|반드시|무조건|확실히|보장|100%|최고|저희|제가|많습니다|대부분|키워드|노출|랜딩|SEO/;
  for (const [path, notes] of Object.entries(LAWYER_MARGIN_NOTES)) {
    assert.match(path, /^\/[^/].*[^/]$/);
    assert.ok(notes.length <= 2, path);
    for (const note of notes) {
      assert.ok(note.text.length <= 110, `${path}: ${note.text.length}자`);
      assert.ok(note.text.split(/(?<=다\.)\s/).length <= 2, path);
      assert.match(note.basis, /제\d+조|\d+(므|다|스)\d+/, path);
      assert.doesNotMatch(note.text, banned, path);
      if (note.signed) assert.match(note.signed, /^\d{4}-\d{2}-\d{2}$/);
    }
  }
});
