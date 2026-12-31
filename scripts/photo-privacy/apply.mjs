#!/usr/bin/env node
/**
 * 공개 사진의 개인정보 처리.
 *   node scripts/photo-privacy/apply.mjs            # 가림 + 촬영 정보 제거
 *   node scripts/photo-privacy/apply.mjs --check    # 바꾸지 않고, 남은 촬영 정보와 가리지 않은 사진만 알린다
 *
 * 1) masks.mjs의 자리를 주변 종이색으로 덮는다. 글자가 섞인 픽셀을 흐리는 방식이 아니라
 *    넓은 칸마다 밝은 쪽 대표색 하나만 남기므로 되살릴 수 없다.
 * 2) JPG의 촬영 정보(위치 좌표·기기·시각)를 지운다. 화소는 다시 압축하지 않고 회전 방향만 남긴다.
 * 같은 사진을 두 번 덮지 않도록 처리한 파일의 지문을 applied.json에 적는다.
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { PHOTO_MASKS } from "./masks.mjs";
import { readOrientation, stripJpegMetadata, hasCaptureMetadata } from "./jpeg-metadata.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, "../..");
const LEDGER = path.join(HERE, "applied.json");
const check = process.argv.includes("--check");
const digest = (buf) => createHash("sha256").update(buf).digest("hex").slice(0, 16);
const ledger = existsSync(LEDGER) ? JSON.parse(readFileSync(LEDGER, "utf8")) : {};

/** 칸마다 밝은 쪽 색(80번째 백분위) 하나만 남긴 뒤 부드럽게 잇는다 */
async function paperPatch(raw, info, box) {
  const [L, T, W, H] = box;
  const cell = Math.max(12, Math.round(info.width * 0.016));
  const cols = Math.max(2, Math.round(W / cell));
  const rows = Math.max(2, Math.round(H / cell));
  const grid = Buffer.alloc(cols * rows * 3);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x0 = L + Math.floor((c * W) / cols);
      const x1 = L + Math.ceil(((c + 1) * W) / cols);
      const y0 = T + Math.floor((r * H) / rows);
      const y1 = T + Math.ceil(((r + 1) * H) / rows);
      const px = [];
      for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 2) {
        const i = (y * info.width + x) * 3;
        px.push([raw[i], raw[i + 1], raw[i + 2]]);
      }
      px.sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]);
      const pick = px.slice(Math.floor(px.length * 0.72), Math.ceil(px.length * 0.92));
      for (let k = 0; k < 3; k++) grid[(r * cols + c) * 3 + k] = Math.round(pick.reduce((s, p) => s + p[k], 0) / pick.length);
    }
  }
  return sharp(grid, { raw: { width: cols, height: rows, channels: 3 } }).resize(W, H, { fit: "fill", kernel: "cubic" }).png().toBuffer();
}

async function mask(file, shapes) {
  const input = readFileSync(file);
  const base = await sharp(input).rotate().toColorspace("srgb").removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = base.info;
  const layers = [];
  for (const shape of shapes) {
    const pts = Array.isArray(shape[0]) ? shape : [[shape[0], shape[1]], [shape[2], shape[1]], [shape[2], shape[3]], [shape[0], shape[3]]];
    const xy = pts.map(([x, y]) => [(x / 100) * width, (y / 100) * height]);
    const L = Math.max(0, Math.floor(Math.min(...xy.map((p) => p[0]))));
    const T = Math.max(0, Math.floor(Math.min(...xy.map((p) => p[1]))));
    const W = Math.min(width, Math.ceil(Math.max(...xy.map((p) => p[0])))) - L;
    const H = Math.min(height, Math.ceil(Math.max(...xy.map((p) => p[1])))) - T;
    const patch = await paperPatch(base.data, base.info, [L, T, W, H]);
    const poly = xy.map(([x, y]) => `${(x - L).toFixed(1)},${(y - T).toFixed(1)}`).join(" ");
    const cut = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><polygon points="${poly}" fill="#fff"/></svg>`);
    layers.push({ input: await sharp(patch).ensureAlpha().composite([{ input: cut, blend: "dest-in" }]).png().toBuffer(), left: L, top: T });
  }
  const out = sharp(base.data, { raw: base.info }).composite(layers);
  return /\.png$/i.test(file) ? out.png({ compressionLevel: 9 }).toBuffer() : out.jpeg({ quality: 88, mozjpeg: true }).toBuffer();
}

let failed = 0;
let masked = 0;
for (const [rel, shapes] of Object.entries(PHOTO_MASKS)) {
  const file = path.join(ROOT, rel);
  if (!existsSync(file)) {
    console.error("사진 없음:", rel);
    failed++;
    continue;
  }
  const spec = digest(JSON.stringify(shapes));
  const now = digest(readFileSync(file));
  if (ledger[rel]?.file === now && ledger[rel]?.spec === spec) continue;
  if (check) {
    console.error("가림 전이거나 원본으로 되돌아간 사진:", rel);
    failed++;
    continue;
  }
  const out = await mask(file, shapes);
  writeFileSync(file, out);
  ledger[rel] = { file: digest(out), spec };
  masked++;
}
if (!check && masked) writeFileSync(LEDGER, JSON.stringify(ledger, null, 2) + "\n");

const tracked = execFileSync("git", ["ls-files", "-z", "public", "assets"], { cwd: ROOT, maxBuffer: 1e8 })
  .toString()
  .split("\0")
  .filter((f) => /\.jpe?g$/i.test(f) && existsSync(path.join(ROOT, f)));
let stripped = 0;
for (const rel of tracked) {
  const file = path.join(ROOT, rel);
  const buf = readFileSync(file);
  if (!hasCaptureMetadata(buf)) continue;
  if (check) {
    console.error("촬영 정보가 남은 사진:", rel);
    failed++;
    continue;
  }
  const out = stripJpegMetadata(buf);
  if (readOrientation(out) !== readOrientation(buf)) throw new Error("회전 방향이 바뀜: " + rel);
  writeFileSync(file, out);
  if (ledger[rel]) ledger[rel].file = digest(out);
  stripped++;
}
if (!check && stripped) writeFileSync(LEDGER, JSON.stringify(ledger, null, 2) + "\n");
console.log(check ? `점검: JPG ${tracked.length}장, 문제 ${failed}건` : `가림 ${masked}장, 촬영 정보 제거 ${stripped}장`);
if (failed) process.exitCode = 1;
