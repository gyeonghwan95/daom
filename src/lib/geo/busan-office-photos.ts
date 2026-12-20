import type { BusanRegistryOfficeId } from "@/lib/geo/busan-registry";

/** 사무소가 직접 찍은 관할 등기소 사진(블로그 원본을 4:3 1200×900으로 재가공, GPS 정보 제거 — 2026-11-28) */
export const REGISTRY_PHOTOS: Record<BusanRegistryOfficeId, { src: string; label: string }> = {
  deunggiguk: { src: "/image/관할-부산지방법원-등기국.jpg", label: "부산지방법원 등기국" },
  dongbu: { src: "/image/관할-동부지원-등기과.jpg", label: "부산지방법원 동부지원 등기과" },
  nambusan: { src: "/image/관할-남부산등기소.jpg", label: "남부산등기소" },
  seobu: { src: "/image/관할-서부지원-등기과.jpg", label: "부산지방법원 서부지원 등기과" },
  bukbusan: { src: "/image/관할-북부산등기소.jpg", label: "북부산등기소" },
};

/**
 * 취득세를 신고하는 구청·군청 사진 — districtProfiles.regionKey 기준.
 * 사진이 없는 동구·서구·북구·사상구는 넣지 않는다(행인·번호판·현수막이 찍힌 사진은 쓰지 않음).
 */
export const GU_OFFICE_PHOTOS: Record<string, { src: string; label: string; district: string }> = {
  gangseo: { src: "/image/구청-강서구청.jpg", label: "강서구청", district: "강서구" },
  geumjeong: { src: "/image/구청-금정구청.jpg", label: "금정구청", district: "금정구" },
  gijang: { src: "/image/구청-기장군청.jpg", label: "기장군청", district: "기장군" },
  nam: { src: "/image/구청-남구청.jpg", label: "남구청", district: "남구" },
  dongnae: { src: "/image/구청-동래구청.jpg", label: "동래구청", district: "동래구" },
  saha: { src: "/image/구청-사하구청.jpg", label: "사하구청", district: "사하구" },
  suyeong: { src: "/image/구청-수영구청.jpg", label: "수영구청", district: "수영구" },
  yeonje: { src: "/image/구청-연제구청.jpg", label: "연제구청", district: "연제구" },
  yeongdo: { src: "/image/구청-영도구청-세무과.jpg", label: "영도구청 세무과", district: "영도구" },
  jung: { src: "/image/구청-중구청.jpg", label: "중구청", district: "중구" },
  busanjin: { src: "/image/구청-부산진구청.jpg", label: "부산진구청", district: "부산진구" },
  haeundae: { src: "/image/구청-해운대구청.jpg", label: "해운대구청", district: "해운대구" },
};
