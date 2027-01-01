/**
 * 사진(assets/thumbnail-sources 키, 또는 /image 경로) → 사진 속 장소, 그리고 장소가 어긋난 페이지에 대신 놓을 사진(2027-01-01).
 * 판정 기준은 src/lib/geo/path-district.ts 한 곳에 있다(본문 사진·업무 카드와 같이 쓴다).
 */
import { DISTRICT_COURT, DISTRICT_REGISTRY, districtOfPath, isOtherCityPath, photoPlaceFits, workOfPath } from "../../src/lib/geo/path-district.ts";

const hall = (gu) => ({ kind: "hall", gu });
const court = (c) => ({ kind: "court", court: c });
const registry = (r) => ({ kind: "registry", registry: r });

/** 앞에서부터 처음 맞는 규칙 */
const PLACE = [
  [/ulsan|울산/, { kind: "city", city: "울산" }],
  [/yangsan|양산시|양산등기/, { kind: "city", city: "양산" }],
  [/jinju/, { kind: "city", city: "진주" }],
  [/familycourt/, { kind: "family" }],
  [/^field-dongbu-sign$/, registry("dongbu")],
  [/^(field|lead-bldg)-dongbu|^doc-inherit-cert$|썸네일-동부지원/, court("dongbu")],
  [/^(field-seobu-2|lead-seobu-1)$/, registry("seobu")],
  [/^(field|lead|lead-bldg)-seobu|썸네일-서부지원/, court("seobu")],
  [/^lead-nambusan/, registry("nambusan")],
  [/^lead-bldg-bukbusan/, registry("bukbusan")],
  [/^field-registry|^lead-bldg-registry|썸네일-(부산지방(법원)?등기국|등기소|등기운영과)|부산지방법원등기국/, registry("deunggiguk")],
  [/^field-court|^lead-court|^lead-bldg-court|썸네일-법원절차/, court("main")],
  [/haeundae|jaesong|재송|해운대구청/, hall("해운대구")],
  [/gijang/, hall("기장군")],
  [/suyeong|수영구청/, hall("수영구")],
  [/namgu|남구청/, hall("남구")],
  [/jingu|진구청/, hall("부산진구")],
  [/연제구청/, hall("연제구")],
  [/dongnae|동래구청/, hall("동래구")],
  [/geumjeong|금정구청/, hall("금정구")],
  [/junggu|중구청/, hall("중구")],
  [/yeongdo|영도구청/, hall("영도구")],
  [/seogu/, hall("서구")],
  [/saha|사하구청/, hall("사하구")],
  [/bukgu|북구청/, hall("북구")],
  [/gangseo|bjfez/, hall("강서구")],
];

const keyOf = (photo) => (photo.startsWith("@posting/") ? photo.slice(9, -4) : photo);

export function placeOf(photo) {
  const key = keyOf(photo);
  if (/^\/image\/(강의|활동|언론)/.test(key)) return null;
  return PLACE.find(([re]) => re.test(key))?.[1] ?? null;
}

/** 이 페이지에 놓아도 되는 사진인가. 경제자유구역 글의 경제자유구역청처럼 글이 그 기관을 다루면 맞는 사진으로 본다 */
export function fitsPage(path, photo) {
  // 세무 창구 사진은 가정법원·회생법원 일에 쓰지 않는다
  if (/field-saha-tax|field-yeongdo\.jpg/.test(photo) && ["family", "insolvency"].includes(workOfPath(path))) return false;
  const place = placeOf(photo);
  if (!place) return true;
  // 서류가 주인공인 사진 — 뒤로 동부지원 간판이 보여 다른 관할 구에만 쓰지 않는다
  if (/doc-inherit-cert/.test(photo) && !districtOfPath(path)) return true;
  if (/bjfez/.test(photo) && /경제자유구역|외국인투자|외투기업/.test(path)) return true;
  return photoPlaceFits(path, place);
}

/** 구·군별 청사 사진(동구·사상구는 찍은 사진이 없어 관할 등기소·법원으로 넘어간다) */
export const HALL_PHOTOS = {
  해운대구: ["field-haeundae-1", "field-haeundae-2"],
  기장군: ["bldg-gijang"],
  수영구: ["lead-bldg-suyeong"],
  남구: ["lead-bldg-namgu"],
  부산진구: ["field-jingu-2", "field-jingu-1"],
  연제구: [],
  동래구: ["bldg-dongnae"],
  금정구: ["bldg-geumjeong-2", "bldg-geumjeong"],
  동구: [],
  중구: ["field-junggu", "lead-junggu-1", "lead-junggu-3"],
  영도구: ["field-yeongdo", "lead-yeongdo-2"],
  서구: ["bldg-seogu"],
  사하구: ["field-saha-2", "field-saha-tax", "field-saha-1"],
  사상구: [],
  북구: ["bldg-bukgu"],
  강서구: ["lead-bjfez-1", "lead-bldg-gangseo"],
};
export const REGISTRY_PHOTOS = {
  deunggiguk: ["field-registry-6", "field-registry-7", "field-registry-2", "field-registry-4", "field-registry-5", "field-registry-1", "field-registry-3"],
  dongbu: ["field-dongbu-sign"],
  nambusan: ["lead-nambusan-1", "lead-nambusan-2", "lead-nambusan-3"],
  seobu: ["field-seobu-2"],
  bukbusan: ["lead-bldg-bukbusan"],
};
export const COURT_PHOTOS = {
  main: ["field-court-1", "field-court-3", "lead-bldg-court"],
  dongbu: ["field-dongbu-1", "field-dongbu-2"],
  seobu: ["field-seobu-1", "field-seobu-3", "lead-seobu-3"],
};

/**
 * 어긋난 사진 대신 쓸 후보(@posting 키). 비면 사무실 사진을 쓴다.
 * 가정법원·회생법원 일은 그 법원을, 나머지는 그 구 청사 → 관할 등기소 순으로 놓는다.
 */
export function localPhotos(path) {
  return candidates(path).filter((key) => key === "field-familycourt" || fitsPage(path, `@posting/${key}.jpg`) || HALL_KEYS.has(key));
}

const HALL_KEYS = new Set(Object.values(HALL_PHOTOS).flat().filter((key) => !/^(field-saha-tax|field-yeongdo)$/.test(key)));

function candidates(path) {
  if (isOtherCityPath(path)) return /울산/.test(path) ? ["bldg-ulsan-court"] : [];
  const gu = districtOfPath(path);
  const work = workOfPath(path);
  const halls = gu ? HALL_PHOTOS[gu] : [];
  if (work === "family") return ["field-familycourt", ...halls.filter((key) => !key.includes("bjfez")).slice(0, 2)];
  if (work === "insolvency") return [...COURT_PHOTOS.main, ...halls.slice(0, 1)];
  if (work === "corporate" || work === "ship") return [...halls, ...REGISTRY_PHOTOS.deunggiguk.slice(0, 2)];
  if (!gu) return REGISTRY_PHOTOS.deunggiguk;
  if (gu === "연제구") return [...COURT_PHOTOS.main, ...REGISTRY_PHOTOS.deunggiguk];
  return halls.length ? [...halls, ...REGISTRY_PHOTOS[DISTRICT_REGISTRY[gu]]] : [...REGISTRY_PHOTOS[DISTRICT_REGISTRY[gu]], ...COURT_PHOTOS[DISTRICT_COURT[gu]]];
}
