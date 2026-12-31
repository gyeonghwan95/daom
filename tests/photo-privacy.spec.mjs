/** 공개 사진에 의뢰인 정보와 촬영 정보가 남지 않는다(2026-12-31). 걸리면: node scripts/photo-privacy/apply.mjs */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

test("가릴 자리는 모두 가렸고, JPG에 위치 좌표·촬영 시각이 없다", () => {
  let output = "";
  try {
    output = execFileSync(process.execPath, ["scripts/photo-privacy/apply.mjs", "--check"], { cwd: ROOT, encoding: "utf8" });
  } catch (error) {
    assert.fail(`${error.stdout ?? ""}${error.stderr ?? ""}`);
  }
  assert.match(output, /문제 0건/);
});
