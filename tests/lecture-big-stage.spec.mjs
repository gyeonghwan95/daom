import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

/**
 * 강의를 섭외하는 담당자가 보는 쪽 — 개인 사건용 칸이 섞이지 않고, 행사 기획안과 강의 문의가 바로 보이는지(2027-01-02).
 * out/을 읽으므로 빌드 뒤에 돌린다.
 */
const ROOT = process.cwd();
const read = (route) => fs.readFileSync(path.join(ROOT, "out", `${route.slice(1)}.html`), "utf8");
const main = (html) => html.slice(html.indexOf("<main"), html.indexOf("</main>"));

const STAGE_PAGES = [
  "/세미나강연초청",
  "/교직원공무원특강",
  "/시민아카데미강사",
  "/고객초청세미나강사",
  "/퇴직예정자교육강사",
  "/온라인특강강사",
  "/상속특강",
  "/부산부동산특강",
  "/부산고등학교부동산특강",
];

test("행사 기획안이 서버 HTML에 완성된 채로 들어 있다", () => {
  for (const route of STAGE_PAGES) {
    const body = main(read(route));
    assert.ok(body.includes("행사 기획안을 바로 만들어 보세요"), route);
    assert.ok(body.includes("이 기획안으로 문의하기"), route);
    assert.ok(body.includes("질의응답"), route);
  }
});

test("강의 쪽에는 개인 사건 정리표가 없고 강의 문의 단추가 있다", () => {
  for (const route of STAGE_PAGES) {
    const body = main(read(route));
    assert.ok(!/class="[^"]*\bcase-file\b/.test(body), `${route}: 사건 정리표`);
    assert.ok(body.includes("강의 문의 남기기"), `${route}: 강의 문의 단추`);
  }
});

test("해 본 적 없는 행사 형식은 기록이 없다고 밝힌다", () => {
  for (const route of ["/고객초청세미나강사", "/퇴직예정자교육강사", "/온라인특강강사", "/세미나강연초청"]) {
    assert.match(main(read(route)).replace(/<[^>]+>/g, ""), /기록(은|이)[^.]{0,12}(아직 )?(없|이력에 없)/, route);
  }
});

test("강의 이력에서 여섯 가지 행사 안내로 이어진다", () => {
  const body = main(read("/강의이력"));
  for (const route of STAGE_PAGES.slice(0, 6)) {
    assert.ok(body.includes(`href="${route}"`) || body.includes(`href="${encodeURI(route)}"`), route);
  }
});
