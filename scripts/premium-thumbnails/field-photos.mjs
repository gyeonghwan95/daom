/**
 * 현장 사진 원본(2026-12-31 받은 '사진들' 폴더) — 장소는 간판과 촬영 위치(GPS)로 하나씩 확인했다.
 *
 * - file: FIELD_DIR 기준 파일명(from: "posting"이면 POSTING_DIR 기준), desc: 사진에 실제로 보이는 장소, head: 법무사 머리 박스 [x0, y0, x1, y1](원본 비율)
 * - hide: 가릴 자리(원본 비율, 네모 [x0, y0, x1, y1] 또는 꼭짓점 목록) — 의뢰인 서류, 지나가는 사람·창구 직원 얼굴, 차 번호판
 *   여섯 칸 안팎의 평균색만 남기고 다시 잇기 때문에 되살릴 수 없다. 가린 사본만 저장소에 둔다.
 * - brightness: 어두운 사진만 밝기 보정(색·모양은 그대로)
 * - 저장되는 사본(assets/thumbnail-sources/<키>.jpg)에는 촬영 정보가 없다.
 *
 * 사본 만들기: node scripts/premium-thumbnails/field-photos.mjs [키…]
 */
import { existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const FIELD_DIR = process.env.FIELD_DIR ?? "C:/Users/your1/Desktop/윤정블로그/사진들";
export const POSTING_DIR = process.env.POSTING_DIR ?? "C:/Users/your1/Desktop/윤정블로그/포스팅용";
const OUT_DIR = path.join(process.cwd(), "assets", "thumbnail-sources");

export const FIELD_PHOTOS = {
  // 법무사 얼굴이 나오는 사진은 포스팅용 폴더 것만 쓴다(2027-01-01). 사진들 폴더에서는 사람이 없는 사진만 가져온다
  // ── 법원·지원
  "field-familycourt": { file: "가정법원_종합접수실_20260220_164910.jpg", desc: "부산가정법원 종합접수실", hide: [[0.08, 0.55, 0.142, 0.655], [0.118, 0.615, 0.202, 0.725]] },
  "field-dongbu-sign": { file: "동부지원_등기과표지_20260728_173708.jpg", desc: "부산지방법원 동부지원 등기과 안내 표지" },
  // ── 등기국
  "field-registry-6": { from: "posting", file: "외근_안윤정/부산지방등기국/외근_겨울_부산지방등기국.jpg", desc: "부산지방법원 등기국 표지석 앞의 안윤정 법무사", head: [0.5, 0.5, 0.6, 0.66] },
  "field-registry-7": { from: "posting", file: "외근_안윤정/부산지방등기국/외근_겨울_부산지방등기국 (10).jpg", desc: "부산지방법원 등기국 등기운영과 앞의 안윤정 법무사", head: [0.45, 0.45, 0.56, 0.6] },
  // ── 구청·군청
  // 예전 폴더(포스팅용)의 청사 사진 — 차 번호판과 얼굴을 가려 다시 가져온다
  "bldg-bukgu": { from: "posting", file: "구청/구청_북구청.jpg", desc: "부산 북구청 청사 전경", hide: [[0.744, 0.902, 0.811, 0.93], [0.578, 0.826, 0.611, 0.844], [0.522, 0.794, 0.538, 0.806], [0.968, 0.76, 0.997, 0.787]] },
  "lead-bldg-bukbusan": { from: "posting", file: "등기소/등기소_북부산 (2).jpg", desc: "북부산등기소 전경", hide: [[0.583, 0.786, 0.614, 0.801]] },
  "field-saha-tax": { from: "posting", file: "외근_안윤정/외근_수영구청.jpg", desc: "사하구청 세무 창구의 안윤정 법무사", head: [0.54, 0.49, 0.62, 0.6] },
  "lead-bldg-suyeong": { from: "posting", file: "구청/구청_수영구청.jpg", desc: "수영구청 청사 전경", brightness: 1.24 },
  // 선거 현수막의 후보 얼굴·이름을 가린다
  "bldg-seogu": { from: "posting", file: "구청/구청_서구청.jpg", desc: "부산 서구청 청사 전경", brightness: 1.06, hide: [[0.808, 0.688, 1, 0.768], [0.786, 0.783, 1, 0.851]] },
  "bldg-geumjeong-2": { file: "금정구청_청사_20260602_165934.jpg", desc: "금정구청 표지" },
};

/** 넓은 칸의 평균색만 남긴 조각을 둥근 모서리로 덮는다 */
async function hidePatch(sharp, src, W, H, shapeSpec) {
  const points = Array.isArray(shapeSpec[0]) ? shapeSpec : null;
  const [x0, y0, x1, y1] = points
    ? [Math.min(...points.map((p) => p[0])), Math.min(...points.map((p) => p[1])), Math.max(...points.map((p) => p[0])), Math.max(...points.map((p) => p[1]))]
    : shapeSpec;
  const left = Math.max(0, Math.round(x0 * W));
  const top = Math.max(0, Math.round(y0 * H));
  const width = Math.min(W, Math.round(x1 * W)) - left;
  const height = Math.min(H, Math.round(y1 * H)) - top;
  const cols = 6;
  const rows = Math.max(4, Math.round((cols * height) / width));
  const piece = sharp(src).extract({ left, top, width, height }).ensureAlpha();
  if (points) {
    // 서류 모양 밖의 색(옷·가방)이 섞이지 않게 안쪽 색만 평균 낸다
    const inside = points.map(([x, y]) => `${(x * W - left).toFixed(1)},${(y * H - top).toFixed(1)}`).join(" ");
    piece.composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><polygon points="${inside}" fill="#fff"/></svg>`), blend: "dest-in" }]);
  }
  const cells = await sharp(await piece.png().toBuffer()).resize(cols, rows, { fit: "fill", kernel: "mitchell" }).raw().toBuffer();
  const full = [];
  for (let i = 0; i < cells.length; i += 4) if (cells[i + 3] > 150) full.push([cells[i], cells[i + 1], cells[i + 2]]);
  const mean = [0, 1, 2].map((k) => Math.round(full.reduce((sum, c) => sum + c[k], 0) / Math.max(1, full.length)));
  for (let i = 0; i < cells.length; i += 4) {
    if (cells[i + 3] <= 150) for (let k = 0; k < 3; k++) cells[i + k] = mean[k];
    cells[i + 3] = 255;
  }
  const small = await sharp(cells, { raw: { width: cols, height: rows, channels: 4 } }).png().toBuffer();
  const soft = await sharp(small).resize(width, height, { fit: "fill", kernel: "cubic" }).ensureAlpha().png().toBuffer();
  const edge = Math.round(Math.min(width, height) * 0.05);
  const cover = points
    ? `<polygon points="${points.map(([x, y]) => `${(x * W - left).toFixed(1)},${(y * H - top).toFixed(1)}`).join(" ")}" fill="#fff"/>`
    : `<rect x="${edge}" y="${edge}" width="${width - edge * 2}" height="${height - edge * 2}" rx="${Math.round(Math.min(width, height) * 0.18)}" fill="#fff"/>`;
  const shape = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${cover}</svg>`))
    .blur(Math.max(0.5, edge / 2.5))
    .png()
    .toBuffer();
  return { input: await sharp(soft).composite([{ input: shape, blend: "dest-in" }]).png().toBuffer(), left, top };
}

export async function importFieldPhotos(keys = Object.keys(FIELD_PHOTOS)) {
  const sharp = createRequire(path.join(process.cwd(), "package.json"))("sharp");
  mkdirSync(OUT_DIR, { recursive: true });
  await Promise.all(
    keys.map(async (key) => {
      const spec = FIELD_PHOTOS[key];
      if (!spec) throw new Error(`없는 키: ${key}`);
      const src = path.join(spec.from === "posting" ? POSTING_DIR : FIELD_DIR, spec.file);
      if (!existsSync(src)) {
        console.error(`원본 없음: ${src}`);
        process.exitCode = 1;
        return;
      }
      const { data, info } = await sharp(src).rotate().toColorspace("srgb").png({ compressionLevel: 0 }).toBuffer({ resolveWithObject: true });
      const layers = await Promise.all((spec.hide ?? []).map((box) => hidePatch(sharp, data, info.width, info.height, box)));
      const covered = layers.length ? await sharp(data).composite(layers).png({ compressionLevel: 0 }).toBuffer() : data;
      await sharp(covered)
        .modulate({ brightness: spec.brightness ?? 1 })
        .resize(2800, 2800, { fit: "inside", withoutEnlargement: true, kernel: "lanczos3" })
        .jpeg({ quality: 88, mozjpeg: true })
        .toFile(path.join(OUT_DIR, `${key}.jpg`));
    }),
  );
  console.log(`가져온 사진 ${keys.length} → ${OUT_DIR}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const keys = process.argv.slice(2);
  await importFieldPhotos(keys.length ? keys : undefined);
}
