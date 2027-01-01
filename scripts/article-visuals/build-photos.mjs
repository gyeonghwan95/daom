#!/usr/bin/env node
/**
 * 본문 중간 사진(ArticleVisual)용 사진 만들기 — 블로그 포스팅용 폴더의 실제 업무 사진을 16:9로 자르고 톤만 맞춘다.
 * 문구는 사진에 굽지 않는다(페이지마다 HTML로 얹는다 — src/lib/article-visuals/topics.ts).
 *
 * - 얼굴·몸은 변형하지 않는다(crop·톤 보정만). 인물 사진은 문구가 놓일 반대쪽에 사람이 오도록 자른다.
 * - 서류 사진은 개인정보를 가린 원본만 쓴다.
 * - 출력: public/image/article/<id>.jpg (1920×1080). 폭별 WebP는 scripts/optimize-images.mjs가 만든다.
 *
 * Usage: node scripts/article-visuals/build-photos.mjs [--only=<id>[,<id>]]
 * 원본 폴더: POSTING_DIR (기본 C:/Users/your1/Desktop/윤정블로그/포스팅용)
 */
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { ARTICLE_PHOTO_SPECS } from "./photo-specs.mjs";

const POSTING_DIR = process.env.POSTING_DIR ?? "C:/Users/your1/Desktop/윤정블로그/포스팅용";
const OUT_DIR = path.join(process.cwd(), "public", "image", "article");
const OW = 1920;
const OH = 1080;

const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7);
mkdirSync(OUT_DIR, { recursive: true });

let made = 0;
for (const spec of ARTICLE_PHOTO_SPECS) {
  if (only && !only.split(",").includes(spec.id)) continue;
  const src = spec.file.startsWith("@field/")
    ? path.join(process.cwd(), "assets", "thumbnail-sources", spec.file.slice(7))
    : path.join(POSTING_DIR, spec.file);
  if (!existsSync(src)) {
    console.error(`missing ${src}`);
    process.exitCode = 1;
    continue;
  }
  const rotated = await sharp(src).rotate().toBuffer();
  const meta = await sharp(rotated).metadata();
  const W = meta.width;
  const H = meta.height;
  // crop: [x0, x1] 가로 범위(정규화)와 세로 중심 cy. 16:9를 넘으면 세로 기준으로 다시 맞춘다.
  let cw = Math.round((spec.x1 - spec.x0) * W);
  let ch = Math.round((cw * 9) / 16);
  if (ch > H) {
    ch = H;
    cw = Math.round((ch * 16) / 9);
  }
  let left = Math.round(((spec.x0 + spec.x1) / 2) * W - cw / 2);
  let top = Math.round(spec.cy * H - ch / 2);
  left = Math.max(0, Math.min(W - cw, left));
  top = Math.max(0, Math.min(H - ch, top));
  let img = sharp(rotated)
    .extract({ left, top, width: cw, height: ch })
    .resize(OW, OH, { kernel: "lanczos3", fit: "fill" });
  if (cw < OW * 0.95) img = img.sharpen({ sigma: 0.6 });
  // 톤: 채도를 조금 낮추고 대비를 살짝 올려 사이트 남색·베이지와 어울리게
  img = img
    .modulate({ saturation: spec.saturation ?? 0.9, brightness: spec.brightness ?? 1.02 })
    .linear(1.04, -5);
  await img
    .jpeg({ quality: 86, mozjpeg: true, chromaSubsampling: "4:4:4" })
    .toFile(path.join(OUT_DIR, `${spec.id}.jpg`));
  made += 1;
  console.log(`${spec.id} ← ${spec.file} crop ${cw}x${ch}@${left},${top}${cw < OW ? " (upscaled)" : ""}`);
}
console.log(`done ${made} → ${OUT_DIR}`);
