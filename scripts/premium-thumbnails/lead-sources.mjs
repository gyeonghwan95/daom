/**
 * 본문 첫 사진(글자 없는 넓은 사진) 고르기 — og:image·카드용 썸네일(hero-sources.mjs)과 따로 둔다.
 *
 * - 제목은 바로 아래 H1이 글자로 보여 주므로 사진에는 글자를 굽지 않는다. 그래서 얼굴이 크게 나온 사무실 사진도 쓸 수 있다.
 * - 고르는 순서: 페이지가 원래 쓰던 고유 사진(강의·현장) → 지역 → 업무 → 사무실 사진 묶음. 같은 묶음 안에서는 주소로 고르게 나눈다.
 * - faces: 머리(머리카락 포함) 박스 — 넓게 잘라도 머리가 잘리지 않게 세로 위치를 정하는 데 쓴다.
 */
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";
import { isRankFrozen } from "../../src/data/seo/rank-frozen-paths.ts";
import { FACES } from "./faces.mjs";
import { HERO_FACES, POSTING_DIR, heroPhoto, pickHeroPhoto, postingDisk } from "./hero-sources.mjs";
import { photoDesc } from "./photo-desc.mjs";
import { fitsPage, localPhotos } from "./photo-places.mjs";

const F = (dir, file, desc, ...box) => ({ file: `${dir}${file}`, desc, box: box.length ? box : undefined });
const OUT = (file, desc, ...box) => F("외근_안윤정/외근_", file, desc, ...box);
const DESK = (file, desc, ...box) => F("사무소_안윤정/사무실_", file, desc, ...box);

export const LEAD_SOURCES = {
  // ── 외근
  "lead-bjfez-1": OUT("겨울_경제구역청.jpg", "부산진해경제자유구역청 앞의 안윤정 법무사", 0.46, 0.6, 0.53, 0.72),
  "lead-bjfez-2": OUT("겨울_경제구역청 (2).jpg", "부산진해경제자유구역청 홍보관 앞의 안윤정 법무사", 0.43, 0.53, 0.5, 0.64),
  "lead-nambusan-1": OUT("남부산등기소.jpg", "남부산등기소 앞의 안윤정 법무사", 0.47, 0.53, 0.57, 0.66),
  "lead-nambusan-2": OUT("남부산등기소 (2).jpg", "남부산등기소 민원실의 안윤정 법무사", 0.46, 0.65, 0.54, 0.73),
  "lead-nambusan-3": OUT("남부산등기소 (3).jpg", "남부산등기소 입구의 안윤정 법무사", 0.42, 0.53, 0.55, 0.7),
  "lead-court-exec": OUT("부산지방법원 (5).jpg", "부산지방법원 민사집행과로 들어가는 안윤정 법무사", 0.45, 0.46, 0.56, 0.64),
  "lead-seobu-1": OUT("서부지원 (1).jpg", "부산지방법원 서부지원 등기과를 찾은 안윤정 법무사", 0.46, 0.42, 0.58, 0.58),
  "lead-seobu-2": OUT("서부지원 (2).jpg", "부산지방법원 서부지원에서 서류를 작성하는 안윤정 법무사", 0.5, 0.35, 0.7, 0.62),
  "lead-seobu-3": OUT("서부지원 (3).jpg", "부산지방법원 서부지원 앞의 안윤정 법무사", 0.47, 0.52, 0.57, 0.65),
  "lead-seobu-5": OUT("서부지원 (5).jpg", "부산지방법원 서부지원 민원 창구의 안윤정 법무사", 0.36, 0.5, 0.52, 0.66),
  "lead-junggu-1": OUT("여름_중구청.jpg", "부산 중구청 앞의 안윤정 법무사", 0.47, 0.5, 0.57, 0.65),
  "lead-junggu-3": OUT("여름_중구청 (3).jpg", "부산 중구청 민원실의 안윤정 법무사", 0.38, 0.53, 0.46, 0.63),
  "lead-yeongdo-2": OUT("영도구청 (2).jpg", "영도구청 앞의 안윤정 법무사", 0.44, 0.5, 0.53, 0.63),
  "lead-jaesong-1": OUT("재송2동행정복지센터.jpg", "재송2동 행정복지센터 앞의 안윤정 법무사", 0.5, 0.5, 0.57, 0.63),
  "lead-jaesong-3": OUT("재송2동행정복지센터 (3).jpg", "재송2동 행정복지센터 앞의 안윤정 법무사", 0.47, 0.58, 0.56, 0.7),
  // ── 사무실
  "lead-desk-summer-3": DESK("서류검토_여름 (3).jpg", "책장 앞 책상에서 서류를 검토하는 안윤정 법무사", 0.47, 0.36, 0.6, 0.6),
  "lead-desk-summer-5": DESK("서류검토_여름 (5).jpg", "위촉장이 걸린 사무실에서 서류를 보는 안윤정 법무사", 0.41, 0.42, 0.56, 0.66),
  "lead-desk-summer-6": DESK("서류검토_여름 (6).jpg", "사무실에서 자료를 확인하는 안윤정 법무사", 0.42, 0.34, 0.58, 0.58),
  "lead-desk-summer-7": DESK("서류검토_여름 (7).jpg", "창가 책상에서 서류를 검토하는 안윤정 법무사", 0.4, 0.25, 0.54, 0.52),
  "lead-screen-winter-1": DESK("화면_겨울.jpg", "다옴법무사사무소 로고 아래에서 업무를 보는 안윤정 법무사", 0.36, 0.4, 0.5, 0.64),
  "lead-screen-winter-3": DESK("화면_겨울 (3).jpg", "책상에서 업무를 보는 안윤정 법무사", 0.4, 0.4, 0.55, 0.62),
  "lead-screen-summer-1": DESK("화면_여름.jpg", "책상에서 자료를 확인하는 안윤정 법무사", 0.45, 0.28, 0.64, 0.58),
  "lead-screen-summer-2": DESK("화면_여름 (2).jpg", "모니터를 보며 업무 중인 안윤정 법무사", 0.49, 0.38, 0.62, 0.62),
  "lead-screen-summer-5": DESK("화면_여름 (5).jpg", "다옴법무사사무소에서 업무 중인 안윤정 법무사", 0.5, 0.38, 0.6, 0.55),
  "lead-autumn-1": F("", "사무실_가을.jpg", "창가 책상에서 서류를 살펴보는 안윤정 법무사", 0.38, 0.32, 0.55, 0.56),
  "lead-autumn-2": F("", "사무실_가을 (2).jpg", "모니터 앞에서 자료를 입력하는 안윤정 법무사", 0.73, 0.32, 0.9, 0.62),
  "lead-autumn-3": F("", "사무실_가을 (3).jpg", "책상에서 서류 내용을 확인하는 안윤정 법무사", 0.52, 0.28, 0.68, 0.56),
  "lead-autumn-5": F("", "사무실_가을 (5).jpg", "사무실 책상에 앉은 안윤정 법무사", 0.42, 0.35, 0.56, 0.57),
  "lead-winter-2": F("", "사무실_겨울 (2).jpg", "사무실에서 서류에 메모하는 안윤정 법무사", 0.25, 0.35, 0.42, 0.62),
  "lead-winter-3": F("", "사무실_겨울 (3).jpg", "법무사 명패가 놓인 책상에서 업무 중인 안윤정 법무사", 0.45, 0.35, 0.57, 0.54),
  "lead-winter-4": F("", "사무실_겨울 (4).jpg", "서류와 인감을 정리하는 안윤정 법무사", 0.52, 0.27, 0.68, 0.56),
  "lead-summer-6": F("", "사무실_여름 (6).jpg", "모니터를 보며 서류를 준비하는 안윤정 법무사", 0.74, 0.45, 0.9, 0.72),
  "lead-books": F("", "서적.jpg", "다옴법무사사무소 책상 위의 실무 서적"),
  // ── 청사
  "lead-bldg-gangseo": F("구청/", "구청_강서구청.jpg", "부산 강서구청 청사 전경"),
  "lead-bldg-namgu": F("구청/", "구청_남구청.jpg", "부산 남구청 입구"),
  "lead-bldg-suyeong": F("구청/", "구청_수영구청.jpg", "수영구청 청사 전경"),
  "lead-bldg-registry-4": F("등기소/", "등기소_부산지방 (4).jpg", "부산지방법원 등기국 전경"),
  "lead-bldg-registry-5": F("등기소/", "등기소_부산지방 (5).jpg", "부산지방법원 등기국 청사"),
  "lead-bldg-bukbusan": F("등기소/", "등기소_북부산 (2).jpg", "북부산등기소 전경"), // 번호판을 가린 사본(field-photos.mjs)
  "lead-bldg-dongbu": F("법원/", "법원_동부지원.jpg", "부산지방법원 동부지원 청사"),
  "lead-bldg-court": F("법원/", "법원_부산지방 (4).jpg", "부산지방법원 청사 전경"),
  "lead-bldg-seobu": F("법원/", "법원_서부지원 (2).jpg", "부산지방법원 서부지원 청사"),
};

/** 사무실 사진 묶음 — 고유 사진이 없는 페이지에 고르게 나눈다 */
const OFFICE = Object.keys(LEAD_SOURCES)
  .filter((k) => /^lead-(desk|screen|autumn|winter|summer)-/.test(k))
  .map(heroPhoto)
  .concat(["office-review-tweed", "office-review-beige", "office-review-winter", "office-desk-nameplate", "office-desk-logo"].map(heroPhoto));

/** 지역 규칙(hero-sources REGION)이 고른 사진에 같은 곳의 다른 사진을 더한다 */
const SAME_PLACE = [
  [/^field-seobu-/, ["lead-seobu-1", "lead-seobu-2", "lead-seobu-3", "lead-seobu-5"]],
  [/^field-junggu$/, ["field-junggu", "lead-junggu-1", "lead-junggu-3"]],
  [/^field-yeongdo$/, ["field-yeongdo", "lead-yeongdo-2"]],
  [/^field-jaesong$/, ["field-jaesong", "lead-jaesong-1", "lead-jaesong-3"]],
];

/** 청사 사진 한 장을 여러 쪽이 함께 쓰던 곳에 같은 곳의 다른 사진을 더한다(2027-01-01). 순위 잠금 쪽은 쓰던 사진 그대로 */
const MORE_PLACE = [
  [/^bldg-geumjeong$/, ["bldg-geumjeong-2", "bldg-geumjeong"]],
  [/^field-registry-[1-5]$/, ["field-registry-1", "field-registry-2", "field-registry-3", "field-registry-4", "field-registry-5", "field-registry-6", "field-registry-7"]],
];

/** 앞에서부터 처음 맞는 규칙. 부산 다른 구 사진이 나오던 곳(남구·강서구·북부산)을 그 지역 사진으로 */
const LEAD_REGION = [
  [/(^|\/)(부산)?남구(?!미)|대연동|용호동|문현|남부산/, ["lead-nambusan-1", "lead-nambusan-2", "lead-nambusan-3", "lead-bldg-namgu"]],
  [/북부산등기소/, ["lead-bldg-bukbusan"]],
  [/북부산|북구|화명|덕천|구포|만덕/, ["lead-bldg-bukbusan", "bldg-bukgu", "lead-seobu-1"]],
  [/강서구|명지|녹산|에코델타/, ["lead-bldg-gangseo", "lead-bjfez-1", "lead-seobu-3", "lead-seobu-5"]],
  [/경제자유구역|외국인투자|외투기업/, ["lead-bjfez-1", "lead-bjfez-2"]],
  [/^\/glossary/, ["lead-books", ...OFFICE.map((p) => p.slice(9, -4))]],
];

const OTHER_CITY = /울산|대구|창원|김해|경남/;

function hash(s) {
  let h = 7;
  for (const ch of s) h = (h * 33 + ch.codePointAt(0)) >>> 0;
  // 끝 글자만 다른 주소가 한쪽으로 몰리지 않게 한 번 더 섞는다
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d) >>> 0;
  return (h ^ (h >>> 12)) >>> 0;
}
const at = (list, s) => list[hash(s) % list.length];

/** 여러 페이지가 함께 쓰던 사무실·로고 앞 사진(고유 사진이 아니다) */
const isGenericOffice = (photo) =>
  !photo ||
  /^@posting\/office-/.test(photo) ||
  /^\/image\/(썸네일[-_](정면|사무실|서류확인|아래|계약임원)|사무소[-_]|홈-신뢰안내|상담-)/.test(photo);

/** 강의 안내 쪽의 첫 사진 — 섭외 담당자가 보는 쪽이라 사무실 사진 대신 실제 강의 현장을 쓴다(2027-01-02). 순위 잠금 쪽은 쓰던 사진 그대로 */
const LECTURE_LEAD = {
  "/세미나강연초청": "강의-만덕고261218-2.jpg",
  "/시민아카데미강사": "강의-시민도서관3주차.jpg",
  "/퇴직예정자교육강사": "강의-시민도서관1주차.jpg",
  "/고객초청세미나강사": "강의-교육청261229-2.jpg",
  "/온라인특강강사": "강의-비스퀘어260929.jpg",
  "/상속특강": "강의-시민도서관2주차.jpg",
  "/부산부동산특강": "강의-부산중앙고261130-1.jpg",
  "/부산고등학교부동산특강": "강의-만덕고261218-1.jpg",
  "/경남특강강사": "강의-창원청년비전센터.jpg",
  "/경북특강강사": "강의-남산고261222-1.jpg",
  "/대구특강강사": "강의-부산중앙고261130-1.jpg",
  "/울산김해양산거제특강강사": "강의-양산제일고.jpg",
  "/부산노인법률교육": "강의-시민도서관4주차.jpg",
  "/부산소상공인법률교육": "강의-비스퀘어260929.jpg",
  "/부산임대차교육": "강의-청년채움공간261002.jpg",
  "/부산중학교특강": "강의-남산고261222-1.jpg",
  "/부산청소년법률교육": "강의-실수로범죄가되는순간들.jpg",
};

/** 고른 사진 속 장소가 그 페이지의 지역·관할·업무와 어긋나면 맞는 곳의 사진으로 바꾼다 */
export function pickLeadPhoto(url, original) {
  const p = decodeURIComponent(url);
  if (LECTURE_LEAD[p] && !isRankFrozen(p)) return `/image/${LECTURE_LEAD[p]}`;
  const picked = pickByRule(url, original);
  if (fitsPage(p, picked)) {
    if (isRankFrozen(p) || !picked.startsWith("@posting/")) return picked;
    const more = MORE_PLACE.find(([re]) => re.test(picked.slice(9, -4)))?.[1];
    return more ? heroPhoto(at(more, p)) : picked;
  }
  const local = localPhotos(p);
  return local.length ? heroPhoto(at(local, p)) : at(OFFICE, p);
}

/** 페이지 주소와 그 페이지의 원래 사진(문구 썸네일이 쓰던 원본)으로 첫 사진을 고른다 */
function pickByRule(url, original) {
  const p = decodeURIComponent(url);
  // 강의 이력처럼 그날 찍은 사진이 있으면 그것을 쓴다
  if (/^\/image\/(강의|활동|현장|언론)/.test(original)) return original;
  if (!OTHER_CITY.test(p)) {
    for (const [re, keys] of LEAD_REGION) if (re.test(p)) return heroPhoto(at(keys, p));
  }
  const picked = pickHeroPhoto(url, original);
  const key = picked.startsWith("@posting/") ? picked.slice(9, -4) : "";
  for (const [re, keys] of SAME_PLACE) if (re.test(key)) return heroPhoto(at([key, ...keys.filter((k) => k !== key)], p));
  return isGenericOffice(picked) ? at(OFFICE, p) : picked;
}

export function leadDesc(photo) {
  const key = photo.startsWith("@posting/") ? photo.slice(9, -4) : "";
  return LEAD_SOURCES[key]?.desc ?? photoDesc(photo);
}

/** 파일 이름 — @posting은 그대로, /image 원본은 파일명에서 */
export function leadId(photo) {
  if (photo.startsWith("@posting/")) return photo.slice(9, -4);
  return photo
    .replace(/^\/image\//, "")
    .replace(/\.\w+$/, "")
    .replace(/[()]/g, "")
    .replace(/[\s/]+/g, "-");
}

function headBox(photo) {
  const key = photo.startsWith("@posting/") ? photo.slice(9, -4) : "";
  if (LEAD_SOURCES[key]) return LEAD_SOURCES[key].box;
  const list = HERO_FACES[photo] ?? FACES[photo] ?? [];
  return (list.find((f) => f.primary) ?? list[0])?.box;
}

export const LEAD_W = 1600;
export const LEAD_H = 1067;
/** PC에서 가장 넓은 틀(5:2)이 3:2 사진에서 보여 주는 세로 비율 */
const WIDE_SHOWN = 0.6;

/** 원본 → 3:2 한 장. 돌려주는 y는 넓은 틀에서 쓸 object-position 세로(%) */
export async function writeLead(photo, file) {
  const sharp = createRequire(path.join(process.cwd(), "package.json"))("sharp");
  const key = photo.startsWith("@posting/") ? photo.slice(9, -4) : "";
  const disk = key ? postingDisk(photo) : path.join(process.cwd(), "public", photo);
  if (LEAD_SOURCES[key] && !existsSync(disk)) {
    // 저장소에는 줄인 사본만 둔다(hero-sources --import 와 같은 크기)
    await sharp(path.join(POSTING_DIR, LEAD_SOURCES[key].file))
      .rotate()
      .resize(2400, 2400, { fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 88, mozjpeg: true })
      .toFile(disk);
  }
  if (!existsSync(disk)) throw new Error(`사진 없음: ${disk}`);
  const meta = await sharp(disk).metadata();
  const turned = (meta.orientation ?? 1) >= 5;
  const W = turned ? meta.height : meta.width;
  const H = turned ? meta.width : meta.height;
  const box = headBox(photo);
  const cw = Math.min(W, Math.round(H * 1.5));
  const ch = Math.min(H, Math.round(cw / 1.5));
  const cx = box ? ((box[0] + box[2]) / 2) * W : W / 2;
  const cy = box ? ((box[1] + box[3]) / 2) * H : H / 2;
  const left = Math.round(Math.min(W - cw, Math.max(0, cx - cw / 2)));
  // 얼굴이 위에서 42% 높이, 머리 위로는 적어도 6% 여유
  // FOCUS에 위쪽 자를 자리를 적은 사진은 사람이 있어도 그 자리를 쓴다(간판이 잘리지 않게)
  const wanted = box && FOCUS[photo]?.[0] !== undefined ? FOCUS[photo][0] * H : box ? Math.min(cy - ch * 0.42, box[1] * H - ch * 0.06) : FOCUS[photo]?.[0] !== undefined ? FOCUS[photo][0] * H : cy - ch / 2;
  const top = Math.round(Math.min(H - ch, Math.max(0, wanted)));
  await sharp(disk)
    .rotate()
    .extract({ left, top, width: cw, height: ch })
    .resize(LEAD_W, LEAD_H, { fit: "cover", withoutEnlargement: false })
    .sharpen({ sigma: 0.5 })
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(file);
  let y = FOCUS[photo]?.[1] ?? 50;
  if (box && FOCUS[photo]?.[1] === undefined) {
    const headTop = (box[1] * H - top) / ch;
    const mid = (cy - top) / ch;
    const from = Math.min(1 - WIDE_SHOWN, Math.max(0, Math.min(mid - WIDE_SHOWN * 0.44, headTop - 0.04)));
    y = Math.round((from / (1 - WIDE_SHOWN)) * 100);
  }
  return { y, source: cw };
}

/** 서류·청사는 보여 줄 곳을 손으로 정한다: [위에서 자를 위치(원본 높이 비율, 없으면 가운데), 넓은 틀에서 보일 세로 위치(%)] */
const FOCUS = {
  "@posting/doc-inherit-cert.jpg": [0.03, 0],
  "@posting/doc-inherit-app.jpg": [0.02, 100],
  "@posting/doc-mortgage.jpg": [0.12, 50],
  "@posting/doc-corp-establish.jpg": [0.05, 10],
  "@posting/doc-corp-officer.jpg": [0.1, 10],
  "@posting/doc-ship.jpg": [0.2, 10],
  "@posting/doc-lease.jpg": [0.08, 20],
  "@posting/doc-gift.jpg": [0.1, 10],
  "@posting/doc-demolish.jpg": [0.05, 0],
  "@posting/field-dongbu-1.jpg": [0],
  "@posting/field-dongbu-sign.jpg": [0, 0],
  "@posting/field-familycourt.jpg": [0.05, 25],
  "@posting/bldg-geumjeong-2.jpg": [0.02, 20],
  "@posting/bldg-yangsan-city.jpg": [undefined, 100],
  "/image/썸네일-연제구청.jpg": [undefined, 15],
  "/image/썸네일-등기운영과.jpg": [undefined, 15],
};

/** 쓰지 않게 된 사진은 지운다 */
export function cleanLead(dir, keep) {
  mkdirSync(dir, { recursive: true });
  for (const f of readdirSync(dir)) if (!keep.has(f)) rmSync(path.join(dir, f));
}
