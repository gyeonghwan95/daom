import {
  DISTRICT_COURT,
  DISTRICT_REGISTRY,
  districtOfPath,
  isOtherCityPath,
  photoPlaceFits,
  workOfPath,
  type BusanCourt,
  type BusanDistrict,
  type BusanRegistry,
} from "../geo/path-district";
import type { ArticleImageAsset } from "./types";

/**
 * 본문 사진 속 기관이 페이지의 구·관할·업무와 어긋날 때 대신 놓을 사진(2027-01-01).
 * 예전에는 주제별 사진 묶음만 돌려 써서, 강서구 글에 동부지원이나 북구 부동산 글에 등기국이 나왔다.
 * 맞는 사진이 이미 놓인 페이지는 그대로 둔다.
 */
const HALL: Partial<Record<BusanDistrict, string>> = {
  해운대구: "hall-haeundae",
  기장군: "hall-gijang",
  수영구: "hall-suyeong",
  남구: "hall-namgu",
  부산진구: "hall-jingu",
  동래구: "hall-dongnae",
  금정구: "hall-geumjeong",
  중구: "hall-junggu",
  영도구: "hall-yeongdo",
  서구: "hall-seogu",
  사하구: "hall-saha",
  북구: "hall-bukgu",
  강서구: "hall-gangseo",
};
const TAX_DESK: Partial<Record<BusanDistrict, string>> = {
  해운대구: "tax-acquisition-desk",
  사하구: "tax-registration-desk",
};
const REGISTRY: Record<BusanRegistry, string[]> = {
  deunggiguk: ["registry-bureau-steps", "registry-counter", "registry-bureau-lobby"],
  dongbu: ["registry-dongbu"],
  nambusan: ["registry-nambusan"],
  seobu: ["registry-seobu-fee"],
  bukbusan: ["registry-bukbusan"],
};
const COURT: Record<BusanCourt, string[]> = {
  main: ["court-main", "court-building"],
  dongbu: ["court-dongbu"],
  seobu: ["court-seobu", "court-seobu-entrance"],
};
const OFFICE = ["office-review-autumn", "office-desk-autumn", "office-nameplate-winter", "office-seal-winter"];

export function photoFitsPage(path: string, asset: ArticleImageAsset): boolean {
  return !asset.photoPlace || photoPlaceFits(path, asset.photoPlace);
}

/** 어긋난 사진(misfit) 대신 놓을 후보를 앞에서부터 */
export function localPhotoIds(path: string, topicKey: string, misfit: ArticleImageAsset): string[] {
  if (isOtherCityPath(path)) return [...(/울산/.test(path) ? ["court-ulsan"] : []), ...OFFICE];
  const work = workOfPath(path);
  if (work === "family") return ["court-family", "renunciation-decision", ...OFFICE];
  if (work === "insolvency") return ["court-building", "rehab-filing", "court-main", ...OFFICE];

  const gu = districtOfPath(path);
  const registry = REGISTRY[gu && work !== "corporate" && work !== "ship" ? DISTRICT_REGISTRY[gu] : "deunggiguk"];
  if (!gu) return [...registry, ...OFFICE];
  const hall = HALL[gu] ? [HALL[gu]] : [];
  const court = COURT[DISTRICT_COURT[gu]];
  if (topicKey === "region") return [...hall, ...registry, ...court, ...OFFICE];
  if (misfit.photoPlace?.kind === "court") return [...court, ...hall, ...registry, ...OFFICE];
  if (misfit.photoPlace?.kind === "hall") return [...(TAX_DESK[gu] ? [TAX_DESK[gu]] : []), ...hall, ...registry, ...OFFICE];
  return [...registry, ...hall, ...OFFICE];
}
