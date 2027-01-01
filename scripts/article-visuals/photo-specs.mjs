/**
 * 본문 중간 사진 원본·자르기 지정 — build-photos.mjs가 읽는다.
 * x0·x1: 원본 가로에서 쓸 범위(0~1), cy: 세로 중심(0~1). 결과는 16:9.
 * file이 "@field/<키>.jpg"면 assets/thumbnail-sources의 가린 사본을 쓴다(scripts/premium-thumbnails/field-photos.mjs).
 * 인물 사진은 사이트 문구 위치(src/lib/article-visuals/asset-catalog.ts의 overlaySafe)의 반대쪽에 사람이 오도록 잡았다.
 */
export const ARTICLE_PHOTO_SPECS = [
  // ── 등기국·등기과
  { id: "registry-bureau-steps", file: "외근_안윤정/외근_겨울_부산지방등기국 (3).jpg", x0: 0.25, x1: 1, cy: 0.52 },
  { id: "registry-bureau-lobby", file: "외근_안윤정/외근_여름_부산지방등기국 (2).jpg", x0: 0.1, x1: 1, cy: 0.55 },
  { id: "registry-counter", file: "등기소/등기소_부산지방 (2).jpg", x0: 0, x1: 1, cy: 0.45 },
  { id: "registry-seobu-fee", file: "외근_안윤정/외근_서부지원 (4).jpg", x0: 0, x1: 0.8, cy: 0.66 },
  { id: "registry-fee-banner", file: "등기소/등기소_부산지방.jpg", x0: 0, x1: 1, cy: 0.42 },
  // ── 법원
  { id: "court-main", file: "외근_안윤정/외근_부산지방법원.jpg", x0: 0.2, x1: 1, cy: 0.45 },
  { id: "court-deposit-desk", file: "외근_안윤정/외근_부산지방법원 (2).jpg", x0: 0, x1: 1, cy: 0.42 },
  { id: "court-execution-desk", file: "외근_안윤정/외근_부산지방법원 (4).jpg", x0: 0, x1: 1, cy: 0.4 },
  { id: "court-building", file: "법원/법원_부산지방 (3).jpg", x0: 0, x1: 1, cy: 0.45 },
  { id: "court-auction-room", file: "법원/법원_서부지원 (7).jpg", x0: 0, x1: 1, cy: 0.5 },
  { id: "court-seobu", file: "외근_안윤정/외근_서부지원.jpg", x0: 0, x1: 1, cy: 0.62 },
  { id: "court-dongbu", file: "외근_안윤정/외근_동부지원.jpg", x0: 0, x1: 0.85, cy: 0.55 },
  { id: "court-seobu-entrance", file: "법원/법원_서부지원 (10).jpg", x0: 0, x1: 1, cy: 0.55 },
  // ── 구청 세무 창구
  { id: "tax-acquisition-desk", file: "구청/구청_해운대구청 (3).jpg", x0: 0, x1: 1, cy: 0.35 },
  { id: "tax-registration-desk", file: "외근_안윤정/외근_수영구청.jpg", x0: 0, x1: 1, cy: 0.42 },
  // ── 구·군청, 관할 등기소·법원(2027-01-01) — 지역 페이지에 그 지역 사진이 나오게
  { id: "hall-haeundae", file: "@field/field-haeundae-1.jpg", x0: 0, x1: 1, cy: 0.55 },
  { id: "hall-gijang", file: "@field/bldg-gijang.jpg", x0: 0, x1: 1, cy: 0.6 },
  { id: "hall-suyeong", file: "@field/lead-bldg-suyeong.jpg", x0: 0, x1: 1, cy: 0.62 },
  { id: "hall-namgu", file: "@field/lead-bldg-namgu.jpg", x0: 0, x1: 1, cy: 0.45 },
  { id: "hall-jingu", file: "@field/field-jingu-2.jpg", x0: 0, x1: 1, cy: 0.55 },
  { id: "hall-dongnae", file: "@field/bldg-dongnae.jpg", x0: 0, x1: 1, cy: 0.5 },
  { id: "hall-geumjeong", file: "@field/bldg-geumjeong-2.jpg", x0: 0, x1: 1, cy: 0.52 },
  { id: "hall-junggu", file: "@field/lead-junggu-1.jpg", x0: 0, x1: 0.92, cy: 0.58 },
  { id: "hall-yeongdo", file: "@field/lead-yeongdo-2.jpg", x0: 0, x1: 1, cy: 0.52 },
  { id: "hall-seogu", file: "@field/bldg-seogu.jpg", x0: 0, x1: 0.785, cy: 0.52 },
  { id: "hall-saha", file: "@field/field-saha-2.jpg", x0: 0, x1: 1, cy: 0.6 },
  { id: "hall-bukgu", file: "@field/bldg-bukgu.jpg", x0: 0, x1: 1, cy: 0.55 },
  { id: "hall-gangseo", file: "@field/lead-bldg-gangseo.jpg", x0: 0, x1: 1, cy: 0.58 },
  { id: "registry-dongbu", file: "@field/field-dongbu-sign.jpg", x0: 0, x1: 1, cy: 0.4 },
  { id: "registry-nambusan", file: "@field/lead-nambusan-1.jpg", x0: 0, x1: 1, cy: 0.52 },
  { id: "registry-bukbusan", file: "@field/lead-bldg-bukbusan.jpg", x0: 0, x1: 1, cy: 0.56 },
  { id: "court-family", file: "@field/field-familycourt.jpg", x0: 0, x1: 1, cy: 0.42 },
  { id: "court-ulsan", file: "@field/bldg-ulsan-court.jpg", x0: 0, x1: 1, cy: 0.38 },
  // ── 상속 서류(개인정보 가림)
  { id: "inheritance-cert", file: "상속/등기필증_상속.jpg", x0: 0, x1: 1, cy: 0.45 },
  { id: "inheritance-cert-dongbu", file: "상속/등기필증_상속 (2).jpg", x0: 0, x1: 1, cy: 0.3 },
  { id: "inheritance-application", file: "상속/신청서_상속, 분할협의.jpg", x0: 0, x1: 1, cy: 0.5 },
  { id: "renunciation-filing", file: "상속/서류_상속포기.jpg", x0: 0, x1: 1, cy: 0.5 },
  { id: "renunciation-decision", file: "상속/심판문_상속포기.jpg", x0: 0, x1: 1, cy: 0.62 },
  // ── 부동산 서류(개인정보 가림)
  { id: "sale-cert", file: "등기필증/등기필증_매매 (3).jpg", x0: 0, x1: 1, cy: 0.4 },
  { id: "gift-cert", file: "증여/등기필증_증여.jpg", x0: 0, x1: 1, cy: 0.45 },
  { id: "gift-application", file: "증여/신청서_증여 (2).jpg", x0: 0, x1: 1, cy: 0.52 },
  { id: "mortgage-application", file: "근저당설정, 말소/신청서_근저당설정.jpg", x0: 0, x1: 1, cy: 0.45 },
  { id: "mortgage-release", file: "근저당설정, 말소/해지증서_근저당말소.jpg", x0: 0, x1: 1, cy: 0.3 },
  { id: "lease-order-form", file: "서류_임차권등기명령.jpg", x0: 0, x1: 1, cy: 0.4 },
  { id: "building-demolition", file: "서류_건물멸실.jpg", x0: 0, x1: 1, cy: 0.2 },
  { id: "ship-application", file: "선박/신청서_선박등기.jpg", x0: 0, x1: 1, cy: 0.42 },
  // ── 법인 서류(개인정보 가림)
  { id: "corp-establishment", file: "법인관련/신청서_법인설립.jpg", x0: 0, x1: 1, cy: 0.5 },
  { id: "corp-change", file: "법인관련/신청서_유상증자.jpg", x0: 0, x1: 1, cy: 0.5 },
  { id: "corp-head-office", file: "법인관련/신청서_본점이전.jpg", x0: 0, x1: 1, cy: 0.5 },
  // ── 법원 결정·신청 서류(개인정보 가림)
  { id: "rehab-filing", file: "서류_파산면책 (2).jpg", x0: 0, x1: 1, cy: 0.5 },
  { id: "execution-order", file: "서류_채권추심명령.jpg", x0: 0, x1: 1, cy: 0.5 },
  { id: "deposit-claim", file: "서류_공탁금출급회수청구.jpg", x0: 0, x1: 1, cy: 0.3 },
  { id: "rename-decision", file: "서류_개명.jpg", x0: 0, x1: 1, cy: 0.5 },
  { id: "special-agent-decision", file: "특별대리인심판/결정문_특별대리인심판.jpg", x0: 0, x1: 1, cy: 0.5 },
  // ── 사무소
  { id: "office-desk-autumn", file: "사무실_가을 (2).jpg", x0: 0, x1: 1, cy: 0.5 },
  { id: "office-review-autumn", file: "사무실_가을.jpg", x0: 0, x1: 0.7, cy: 0.55 },
  { id: "office-nameplate-winter", file: "사무실_겨울 (3).jpg", x0: 0, x1: 1, cy: 0.5 },
  { id: "office-seal-winter", file: "사무실_겨울 (4).jpg", x0: 0, x1: 1, cy: 0.5 },
  { id: "office-logo-summer", file: "사무소_안윤정/사무실_화면_여름 (4).jpg", x0: 0, x1: 1, cy: 0.55 },
  { id: "office-books", file: "서적.jpg", x0: 0, x1: 1, cy: 0.55 },
  { id: "mail-originals", file: "복대리/서류_복대리 (2).jpg", x0: 0, x1: 1, cy: 0.55 },
];
