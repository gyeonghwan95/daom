import {
  caseRegionPath,
  getChildrenOfDistrict,
  getDistrictMeta,
  getRelatedRegions,
  type CaseRegionEntry,
  type CaseRegionTrait,
  type DistrictKey,
} from "./index";
import { DISTRICT_METAS } from "./districts";
import { officeLocation } from "@/lib/office-location";
import { buildMetaDescription, buildMetaTitle } from "@/lib/pageData/seo";
import { createPageData } from "@/lib/pageData/template-helpers";
import type { PageData } from "@/lib/pageData/types";
import { hubPathForRegionKey } from "@/lib/geo/busan-district-hubs";
import { buildJurisdictionGuideForRegionKey, getRegistryOfficeForRegionKey } from "@/lib/geo/busan-registry";
import { allBusanRailStations } from "@/data/geo/busan-rail-stations";
import { josa } from "@/lib/korean/josa";
import { getDongFacts } from "@/lib/geo/busan-dong-facts";
import { getLandmarkFacts } from "@/lib/geo/busan-landmark-facts";

const SERVICE_LINKS = [
  { href: "/부산상속등기", label: "부산 상속등기" },
  { href: "/부산부동산등기", label: "부산 부동산등기" },
  { href: "/부산법인등기", label: "부산 법인등기" },
  { href: "/부산개인회생", label: "부산 개인회생" },
  { href: "/부산소유권이전등기", label: "소유권이전등기" },
  { href: "/부산임원변경등기", label: "임원변경등기" },
  { href: "/부산신축건물보존등기", label: "신축건물 보존등기" },
  { href: "/contact", label: "상담 문의" },
];

function hashSlug(slug: string): number {
  let h = 0;
  for (let i = 0; i < slug.length; i += 1) {
    h = (h * 31 + slug.charCodeAt(i)) >>> 0;
  }
  return h;
}

function pick<T>(items: T[], seed: number, offset = 0): T {
  return items[(seed + offset) % items.length];
}

function inquiriesFor(traits: CaseRegionTrait[], seed: number): string[] {
  const pool: Record<CaseRegionTrait, string[]> = {
    coastal: [
      "해안·관광 상권과 맞닿은 상가·주택 소유권이전",
      "계절 상권 점포의 권리관계 확인 후 등기",
      "해안 주거 단지의 상속·공동명의 정리",
    ],
    port: [
      "항만·물류 배후 사업장·창고 부동산등기",
      "물류 법인 본점·지점 변경등기",
      "항만 인근 토지·건축물 권리 확인",
    ],
    residential: [
      "아파트·다세대 소유권이전등기",
      "공동상속인 협의 후 상속등기",
      "근저당 설정·말소와 잔금일 일정 조율",
    ],
    commercial: [
      "상가·점포 매매에 따른 이전등기",
      "상가건물 구분소유권 관련 등기",
      "개인사업자·법인의 사업장 주소 변경등기",
    ],
    industrial: [
      "공장·창고 부동산 취득·이전등기",
      "산업단지 입주 기업 법인설립·변경등기",
      "담보 설정과 맞물린 사업장 등기 일정",
    ],
    newtown: [
      "신축·분양 주택의 소유권보존·이전등기",
      "신도시 입주 일정에 맞춘 잔금일 등기",
      "단지 내 상가·근린생활시설 등기",
    ],
    tourism: [
      "숙박·상가 등 관광 상권 부동산등기",
      "소규모 점포 권리와 소유권 정리",
      "관광지 인근 주택 매매등기",
    ],
    university: [
      "대학가 원룸·다가구 매매·상속등기",
      "임대사업 관련 소유권·담보등기",
      "교직원·학생 가족의 상속·이전 상담",
    ],
    finance: [
      "오피스·업무용 부동산 이전등기",
      "법인 임원변경·본점이전등기",
      "금융 일정과 맞춘 근저당 설정·말소",
    ],
    court: [
      "소송·조정 일정과 맞춘 등기·서류 준비",
      "회생·파산 절차와 병행되는 재산·등기 확인",
      "가정·상속 사건과 연결된 부동산등기",
    ],
    registry: [
      "등기소 접수·보정 일정 확인",
      "관할 등기소에 따른 신청 방식 점검",
      "완료서류·등기필정보 수령 일정 조율",
    ],
    station: [
      "역세권 아파트·오피스텔 이전등기",
      "역 인근 상가 매매등기",
      "교통 거점 생활권의 상속등기",
    ],
    market: [
      "시장·점포 권리와 건물등기 정리",
      "상가 임대차와 맞물린 소유권 확인",
      "전통시장 인근 주택 상속·매매등기",
    ],
    oldtown: [
      "원도심 단독·다가구 상속등기",
      "오래된 등기부 정리·표시변경 검토",
      "소규모 필지·상가의 권리관계 확인",
    ],
  };

  const collected: string[] = [];
  for (const trait of traits) {
    collected.push(...(pool[trait] ?? []));
  }
  if (collected.length < 4) {
    collected.push(
      "상속등기·상속포기·한정승인 상담",
      "부동산 매매·증여 이전등기",
      "법인설립·임원변경등기",
      "개인회생·파산 관련 상담",
    );
  }
  const unique = [...new Set(collected)];
  return [0, 1, 2, 3].map((i) => pick(unique, seed, i));
}

const TRAIT_ANGLE: Record<CaseRegionTrait, string> = {
  coastal: "해안 주거·상가 등기 흐름",
  port: "항만·물류 사업장 등기",
  residential: "아파트·주택 상속·이전",
  commercial: "상가·오피스 매매등기",
  industrial: "공장·창고 사업장 등기",
  newtown: "신축·분양 입주 등기",
  tourism: "관광 상권 부동산등기",
  university: "대학가 원룸·다가구 등기",
  finance: "오피스·법인 변경등기",
  court: "법원 일정과 맞춘 등기",
  registry: "등기소 접수·보정 흐름",
  station: "역세권 주거·상가 등기",
  market: "시장·점포 권리 정리",
  oldtown: "원도심 단독·다가구 상속",
};

function vignetteForTrait(
  trait: CaseRegionTrait,
  place: string,
): { title: string; body: string } {
  const bodies: Record<CaseRegionTrait, { title: string; body: string }> = {
    coastal: {
      title: `${place} 해안 주거·상가 권리 정리`,
      body: `${place}처럼 해안 상권과 주거가 맞닿은 곳에서는 숙박·상가 용도와 주택 등기를 구분해 봅니다. 등기부 표시와 건축물대장을 대조한 뒤 상속·매매 순서를 안내하는 흐름입니다.`,
    },
    port: {
      title: `${place} 항만 배후 사업장 등기`,
      body: `${place} 항만·물류 배후에서는 창고·사업장 부동산과 법인 본점 주소가 어긋나기 쉽습니다. 토지·건물 명의와 상업등기 관할을 나눠 확인합니다.`,
    },
    residential: {
      title: `${place} 주택 상속·이전 일정`,
      body: `${place} 아파트·다세대 상속은 협의분할·임대 승계·잔금일을 함께 맞춥니다. 등기부와 가족관계 서류를 점검한 뒤 신청 순서를 안내하는 흐름입니다.`,
    },
    commercial: {
      title: `${place} 상가 소유권·권리금 구분`,
      body: `${place} 상가 매매에서는 권리금 약정과 건물 소유권이전을 별개로 봅니다. 근저당·임대차 승계와 잔금 후 접수 순서를 정리합니다.`,
    },
    industrial: {
      title: `${place} 공장·창고 명의 대조`,
      body: `${place} 공장·창고는 토지와 건물 명의가 다른 경우가 많습니다. 산업단지 입주 조건과 담보 설정을 등기부와 맞춰 보는 흐름입니다.`,
    },
    newtown: {
      title: `${place} 신축·분양 입주 등기`,
      body: `${place} 신축·분양은 사용승인·보존등기·입주 잔금 순서가 겹칩니다. 분양계약과 건축물대장 상태를 점검합니다.`,
    },
    tourism: {
      title: `${place} 관광 상권 숙박·점포 등기`,
      body: `${place} 관광 상권은 숙박·소매 용도와 주택 등기가 섞이기 쉽습니다. 건축물 용도와 매매 원인을 대조하는 흐름입니다.`,
    },
    university: {
      title: `${place} 대학가 원룸·다가구 등기`,
      body: `${place} 대학가 원룸·다가구는 임대사업·보증금 승계가 매매와 겹칩니다. 전세권·임차권등기 유무를 먼저 확인합니다.`,
    },
    finance: {
      title: `${place} 오피스·법인 변경등기`,
      body: `${place} 업무지구 오피스는 임원변경·본점이전이 부동산 이전과 같은 달에 이어질 수 있습니다. 정관·결의와 등기 기한을 맞추는 흐름입니다.`,
    },
    court: {
      title: `${place} 법원 일정과 맞춘 등기`,
      body: `${place} 법원·회생 일정과 부동산등기가 겹치면 재산 목록과 접수 순서를 먼저 나눕니다. 인가·면책은 성급하게 판단하지 않고 서류부터 확인합니다.`,
    },
    registry: {
      title: `${place} 등기소 접수·보정 흐름`,
      body: `${place} 소재라도 접수 창구는 주소·신청 유형으로 달라집니다. 관할 등기소와 보정 일정을 소재지 기준으로 확인하는 흐름입니다.`,
    },
    station: {
      title: `${place} 역세권 잔금일 등기`,
      body: `${place} 역세권 아파트·오피스텔은 대출 실행과 근저당 말소가 잔금일에 몰립니다. 은행 일정과 등기 접수를 맞춥니다.`,
    },
    market: {
      title: `${place} 시장 점포 권리 정리`,
      body: `${place} 시장·점포는 건물등기와 영업 권리가 따로입니다. 임대차·권리금과 소유권이전을 구분해 준비하는 흐름입니다.`,
    },
    oldtown: {
      title: `${place} 원도심 구축 주택 상속`,
      body: `${place} 원도심 단독·다가구는 오래된 등기부 표시와 지번이 어긋나기 쉽습니다. 표시변경·상속인 범위를 먼저 확인합니다.`,
    },
  };
  return bodies[trait];
}

function caseVignettes(
  entry: CaseRegionEntry,
): { title: string; body: string }[] {
  const place = entry.displayName;
  const traits = entry.traits.length
    ? entry.traits
    : (["residential"] as CaseRegionTrait[]);
  const first = vignetteForTrait(traits[0], place);
  const secondTrait = traits[1] && traits[1] !== traits[0] ? traits[1] : null;
  const second = secondTrait
    ? vignetteForTrait(secondTrait, place)
    : {
        title: `${place} 상담 전 서류 점검`,
        body: `${place} 소재 사건의 등기부·가족관계·계약 일정을 먼저 확인합니다. ${TRAIT_ANGLE[traits[0]]} 각도에서 다음 순서를 안내합니다.`,
      };
  return [first, second];
}

function checkBeforeConsult(seed: number): string[] {
  const items = [
    "최근 등기부등본(열람)으로 소유자·담보권 상태를 확인해 두세요.",
    "상속이면 피상속인·상속인 관계와 사망일을 정리해 주세요.",
    "매매·잔금이면 계약일·잔금일·대출 실행 여부를 알려 주세요.",
    "법인이면 본점 소재지·변경 사유·의결 진행 여부를 확인해 주세요.",
    "관할 등기소·법원은 사건 유형과 부동산 소재지로 정해지므로 먼저 확인합니다.",
    "초기 상담에는 주민등록번호·등기필정보 등 민감 원본을 보내지 마세요.",
  ];
  return [0, 1, 2, 3].map((i) => pick(items, seed, i));
}

function faqFor(entry: CaseRegionEntry, seed: number) {
  const place = entry.displayName;
  const faqs = [
    {
      question: `${place}에서도 상담·진행이 가능한가요?`,
      answer: `가능합니다. 다옴법무사사무소는 ${officeLocation.shortAddress}에 있으며, ${place} 일대 의뢰인을 전화·카카오톡·방문·비대면으로 상담합니다. 관할과 일정은 사건별로 확인합니다.`,
    },
    {
      question: `${place} 사건은 반드시 방문해야 하나요?`,
      answer:
        "초기 상담은 전화·카카오톡으로도 가능합니다. 원본 제출·인감·전자증명 등 방식에 따라 방문이 필요할 수 있으며, 비대면으로 가능한 범위는 사건별로 안내합니다.",
    },
    {
      question: "사례와 비슷하면 결과도 같나요?",
      answer:
        "아니요. 결과는 사실관계·서류·관할·기한에 따라 달라집니다. 비슷해 보이는 사례라도 실제 서류를 함께 보고 말씀드립니다.",
    },
    {
      question: `${place} 관할 등기소는 어디인가요?`,
      answer: `${buildJurisdictionGuideForRegionKey(entry.parentDistrictKey ?? "").jurisdictionNote} ${place} 소재라도 물건·신청 유형에 따라 접수 창구가 달라질 수 있어, 주소와 등기부를 확인한 뒤 안내합니다.`,
    },
    {
      question: "견적은 바로 나오나요?",
      answer:
        "부동산 가액·상속인 수·권리관계·법인 규모·희망 일정에 따라 달라집니다. 개요를 확인한 뒤 항목별 범위를 안내합니다.",
    },
    {
      question: `${place}에서는 어떤 일을 많이 맡기시나요?`,
      answer: `${place}에서 자주 맡기시는 업무 사례와 상담 순서를 위에 정리했습니다. 구·군 전체 안내와 업무별 안내도 함께 보시면 좋습니다.`,
    },
  ];
  return [0, 1, 2, 3, 4].map((i) => pick(faqs, seed, i));
}

function serviceLinksFor(traits: CaseRegionTrait[], seed: number) {
  const preferred = [...SERVICE_LINKS];
  if (traits.includes("industrial") || traits.includes("finance")) {
    preferred.unshift(
      { href: "/부산법인설립등기", label: "법인설립등기" },
      { href: "/부산기업법률자문", label: "기업 법률실무" },
    );
  }
  if (traits.includes("newtown")) {
    preferred.unshift({
      href: "/부산신축건물보존등기",
      label: "신축건물 보존등기",
    });
  }
  if (traits.includes("court")) {
    preferred.unshift({ href: "/부산개인회생", label: "개인회생" });
  }
  const unique = [...new Map(preferred.map((l) => [l.href, l])).values()];
  return [0, 1, 2, 3, 4, 5].map((i) => pick(unique, seed, i));
}

/** 사무소가 직접 찍은 관할 등기소 사진(블로그 원본을 4:3로 재가공, 2026-11-28) */
const REGISTRY_PHOTOS: Record<string, { src: string; label: string }> = {
  deunggiguk: { src: "/image/관할-부산지방법원-등기국.jpg", label: "부산지방법원 등기국" },
  dongbu: { src: "/image/관할-동부지원-등기과.jpg", label: "부산지방법원 동부지원 등기과" },
  nambusan: { src: "/image/관할-남부산등기소.jpg", label: "남부산등기소" },
  seobu: { src: "/image/관할-서부지원-등기과.jpg", label: "부산지방법원 서부지원 등기과" },
  bukbusan: { src: "/image/관할-북부산등기소.jpg", label: "북부산등기소" },
};
/** 취득세를 신고하는 구청·군청 사진(사진이 없는 동구·서구·북구·사상구는 넣지 않는다) */
const GU_OFFICE_PHOTOS: Record<string, { src: string; label: string }> = {
  gangseo: { src: "/image/구청-강서구청.jpg", label: "강서구청" },
  geumjeong: { src: "/image/구청-금정구청.jpg", label: "금정구청" },
  gijang: { src: "/image/구청-기장군청.jpg", label: "기장군청" },
  nam: { src: "/image/구청-남구청.jpg", label: "남구청" },
  dongnae: { src: "/image/구청-동래구청.jpg", label: "동래구청" },
  saha: { src: "/image/구청-사하구청.jpg", label: "사하구청" },
  suyeong: { src: "/image/구청-수영구청.jpg", label: "수영구청" },
  yeonje: { src: "/image/구청-연제구청.jpg", label: "연제구청" },
  yeongdo: { src: "/image/구청-영도구청-세무과.jpg", label: "영도구청 세무과" },
  jung: { src: "/image/구청-중구청.jpg", label: "중구청" },
  busanjin: { src: "/image/구청-부산진구청.jpg", label: "부산진구청" },
  haeundae: { src: "/image/구청-해운대구청.jpg", label: "해운대구청" },
};

export function buildCaseRegionPageData(entry: CaseRegionEntry): PageData {
  const seed = hashSlug(entry.slug);
  const place = entry.displayName;
  const inquiries = inquiriesFor(entry.traits, seed);
  const vignettes = caseVignettes(entry);
  const checks = checkBeforeConsult(seed);
  const faqs = faqFor(entry, seed);
  const related = getRelatedRegions(entry, 6);
  const services = serviceLinksFor(entry.traits, seed);
  const hub = hubPathForRegionKey(entry.parentDistrictKey ?? "");
  const traitAngle =
    TRAIT_ANGLE[entry.traits[0] ?? "residential"] ?? "상속·등기 상담 흐름";

  const districtName = entry.parentDistrictKey
    ? getDistrictMeta(entry.parentDistrictKey as DistrictKey)?.name
    : null;

  const isBusanCityCase = entry.slug === "부산법무사";
  const isSubArea = entry.kind === "dong" || entry.kind === "living";
  const intro = isBusanCityCase
    ? "이 페이지는 부산 전역을 한 생활권으로 묶은 참고 안내입니다. 특정 사건 기록이나 처리 건수가 아니며, 사무소 소개는 홈페이지, 업무 총람은 부산 법무사 업무 안내에서 확인하시면 됩니다."
    : isSubArea && districtName
      ? `${place}에서 법무사 업무 사례와 상담 절차를 찾으시는 분을 위한 안내입니다. ${josa(place, "은/는")} 부산 ${districtName}에 속하며, ${districtName} 전체에서 자주 맡기시는 업무는 ${districtName} 안내에 따로 정리했습니다.`
      : `${place}에서 법무사 업무 사례와 상담 절차를 찾으시는 분을 위한 안내입니다. ${entry.context}`;

  const p1 = `${place} 일대에서는 ${inquiries[0]}, ${inquiries[1]} 문의가 이어집니다. 다옴법무사사무소 안윤정 법무사는 부산 해운대·센텀에서 ${place} 의뢰인의 상속등기·부동산등기·법인등기·개인회생 상담을 진행합니다. 서류와 일정을 먼저 확인한 뒤, 가능한 범위와 진행 순서를 구체적으로 안내합니다.`;

  const p2 = `${districtName ? `${districtName} 안에서 ` : ""}${place} 생활권은 주거·상권·업무 성격이 겹치는 경우가 많습니다. 같은 동이라도 물건 종류와 권리관계에 따라 관할·준비서류·접수 방식이 다르므로, 주소와 등기부 상태부터 확인합니다.`;

  const p3 = `방문이 어려우면 전화·카카오톡으로 개요를 보내 주셔도 됩니다. 초기 상담에는 주민등록번호·등기필정보·인감증명서 등 민감 원본을 보내지 마세요. 필요한 자료와 전달 방법은 별도로 안내합니다. 사무소 위치는 ${officeLocation.fullAddress}입니다.`;

  // (2026-11-28) 1,500자를 맞추려 붙이던 채움 문단(p4)을 없앴다 — 내용 없는 반복 문장이 지역 페이지끼리 유사도를 키웠다.

  // 동·생활권 기본 정보 — 구별 관할 등기소, 부산 전역 공통 관할, 그 동에 있는 역(확인된 데이터만)
  const registryOffice = getRegistryOfficeForRegionKey(entry.parentDistrictKey ?? "");
  const stationsHere = isSubArea
    ? allBusanRailStations.filter((st) => st.dong === entry.name).map((st) => `${st.name.replace(/역$/, "")}역(${st.lines.join("·")})`)
    : [];
  const basicInfo: string[] = isSubArea && districtName
    ? [
        `소속: 부산광역시 ${districtName}`,
        ...(registryOffice
          ? [`부동산등기(매매·증여·상속·근저당) 관할: ${registryOffice.name} — ${registryOffice.address}`]
          : []),
        "법인 설립·변경(상업등기): 부산지방법원 등기국 — 부산광역시 연제구 법원로 8 (부산 전역 공통)",
        "개인회생·파산: 부산회생법원 (부산 전역 공통)",
        "상속포기·한정승인: 돌아가신 분의 마지막 주소지를 관할하는 가정법원",
        ...(stationsHere.length ? [`${place}에 있는 역: ${stationsHere.join(", ")}`] : []),
      ]
    : [];

  // 동네 정보(위키백과 구조화 정보에서 주소·숫자·이름만 추린 사실 데이터, 2026-11-28 확인) — 없는 항목은 비워 둔다
  const facts = isSubArea && districtName ? getDongFacts(districtName, entry.name) : null;
  const factItems: string[] = [];
  if (facts) {
    const admins = facts.managingAdminDongs;
    const adminNames = admins.map((a) => a.name);
    if (facts.legalDongOnly && adminNames.length) {
      factItems.push(`행정 구분: ${josa(entry.name, "은/는")} 법정동이며, 주민등록·증명서 업무는 ${adminNames.join("·")} 행정복지센터가 맡습니다. 등기부에는 법정동(${entry.name}) 지번으로 적힙니다.`);
    } else if (admins.length > 1) {
      factItems.push(`행정 구분: 법정동 ${josa(entry.name, "은/는")} 행정동 ${adminNames.join("·")}으로 나뉩니다. 등기부에는 법정동(${entry.name}) 지번으로 적힙니다.`);
    } else if (admins[0]?.legalDongs.length > 1) {
      const others = admins[0].legalDongs.filter((d) => d !== entry.name);
      factItems.push(`행정 구분: 행정동 ${josa(entry.name, "이/가")} ${others.join("·")} 등 법정동을 함께 맡습니다. 등기부에는 각 법정동 지번으로 적힙니다.`);
    }
    for (const a of admins.filter((x) => x.center)) {
      factItems.push(`${a.name} 행정복지센터: ${a.center}${a.population ? ` (인구 약 ${a.population.toLocaleString("ko-KR")}명${a.populationAsOf ? `, ${a.populationAsOf} 기준` : ""})` : ""}`);
    }
    if (facts.apartments.length) factItems.push(`주요 아파트 단지: ${facts.apartments.slice(0, 6).join(", ")}`);
    if (facts.transport.length) factItems.push(`교통: ${facts.transport.slice(0, 3).join(" · ")}`);
    if (facts.facilities.length) factItems.push(`주요 시설: ${facts.facilities.slice(0, 4).join(", ")}`);
    if (facts.schools?.length) factItems.push(`학교: ${facts.schools.slice(0, 4).join(", ")}`);
  }
  const landmark = !facts ? getLandmarkFacts(entry.slug) : null;
  const aptSentence =
    facts && facts.apartments.length >= 2
      ? ` ${facts.apartments[0].replace(/\s*\(.*\)$/, "")}·${facts.apartments[1].replace(/\s*\(.*\)$/, "")} 같은 ${place} 아파트의 상속·매매등기도 등기부와 계약서(또는 가족관계 서류)를 먼저 보고 순서를 잡습니다.`
      : "";

  const registryPhoto = registryOffice ? REGISTRY_PHOTOS[registryOffice.id] : undefined;
  const guPhoto = GU_OFFICE_PHOTOS[entry.parentDistrictKey ?? ""];
  const officePhotos =
    isSubArea && districtName
      ? [
          ...(registryPhoto
            ? [{
                src: registryPhoto.src,
                alt: `${place} 부동산등기를 접수하는 ${registryPhoto.label}`,
                caption: `${place} 부동산등기를 접수하는 ${registryPhoto.label}. 다옴법무사사무소가 직접 다니며 접수하는 곳입니다.`,
              }]
            : []),
          ...(guPhoto
            ? [{
                src: guPhoto.src,
                alt: `${place} 부동산 취득세를 신고하는 ${guPhoto.label}`,
                caption: `${place} 부동산 취득세는 ${guPhoto.label} 세무과에 신고합니다. 등기 신청 전에 신고·납부를 마칩니다.`,
              }]
            : []),
        ]
      : [];

  const childNote =
    entry.kind === "district" && entry.parentDistrictKey
      ? getChildrenOfDistrict(entry.parentDistrictKey as DistrictKey)
          .slice(0, 8)
          .map((c) => c.name)
          .join(", ")
      : "";

  return createPageData({
    slug: entry.slug,
    path: caseRegionPath(entry.slug),
    category: "case",
    title: `${place} 업무 사례`,
    metaTitle: buildMetaTitle(`${place} 업무 사례 | ${traitAngle}`),
    metaDescription: buildMetaDescription(
      isSubArea && districtName
        ? `${place} 업무 사례 안내. ${traitAngle}. ${place} 부동산등기 관할은 ${registryOffice?.name ?? "소재지 등기소"}이며, 다옴법무사사무소 안윤정 법무사가 해운대·센텀에서 상담합니다.`
        : `${place} 업무 사례 안내. ${traitAngle}. 다옴법무사사무소 안윤정 법무사. ${entry.context.slice(0, 60)}`,
    ),
    h1: `${place} 업무 사례 | ${traitAngle}`,
    intro,
    breadcrumbs: [
      { label: "홈", href: "/" },
      { label: "업무 사례", href: "/업무사례" },
      { label: "지역별 안내", href: "/업무사례/지역별" },
      ...(districtName && entry.kind !== "district"
        ? [
            {
              label: `${districtName}`,
              href: caseRegionPath(
                getDistrictMeta(entry.parentDistrictKey as DistrictKey)!.slug,
              ),
            },
          ]
        : []),
      { label: `${place} 안내` },
    ],
    introParagraphs: isBusanCityCase
      ? [
          intro,
          "다옴법무사사무소 홈페이지는 부산 법무사 안윤정 법무사 소개와 상담 창구입니다. 의뢰인 보호를 위해 실제 수임 목록은 공개하지 않습니다.",
          p1,
        ]
      : [intro, `${p1}${aptSentence}`, p2],
    proceduresTitle: "상담 진행 순서",
    documentsTitle: "첫 상담에 알려주실 정보",
    procedures: [
      "업무 종류·소재지·일정 확인",
      "등기부·관할·서류 상태 확인",
      "진행 방식·견적 범위 안내",
      "신청부터 완료까지 진행 상황 안내",
    ],
    documents: [
      "업무 종류와 희망 일정",
      "부동산·법인 소재지(대략)",
      "상속인·당사자 관계(해당 시)",
      "최근 등기부 열람 정보(가능 시)",
    ],
    consultationPoints: checks,
    faqs,
    includeFaqSchema: true,
    consultationExample: {
      title: vignettes[0].title,
      body: vignettes[0].body,
    },
    sections: [
      ...(isBusanCityCase
        ? [
            {
              title: "이 페이지와 홈페이지·업무 안내의 차이",
              body: "부산 법무사 사무소를 찾는 검색은 홈페이지가 대표 안내이고, 맡는 업무 목록은 업무 안내에서 이어집니다. 아래는 생활권 특성을 반영한 참고 유형입니다.",
              links: [
                { href: "/", label: "다옴법무사사무소 홈페이지" },
                { href: "/부산법무사", label: "맡는 업무 총람" },
                { href: "/부산법무사상담", label: "상담 준비 안내" },
              ],
            },
          ]
        : []),
      {
        title: `${place}에서 자주 문의되는 업무`,
        body: `${place} 생활권 특성을 반영한 상담 유형입니다. 실제 가능 여부는 서류와 관할을 확인한 뒤 안내합니다.`,
        items: inquiries,
      },
      // 대표 상황(vignettes[0])은 위 상담 예시에 이미 나온다 — 나머지만 보여 준다.
      // 상담 전 확인 목록은 상단 물어보세요 상자(consultationPoints)와 같아 다시 쓰지 않는다(2026-11-28).
      ...(vignettes.length > 1
        ? [
            {
              title: "자주 받는 문의 유형",
              body: "이 지역에서 자주 받는 문의와 먼저 확인하는 점입니다. 내 경우의 진행 순서는 서류를 보고 상담에서 안내해 드립니다.",
              items: vignettes.slice(1).map((v) => `${v.title}: ${v.body}`),
            },
          ]
        : []),
      ...(factItems.length && facts
        ? [
            {
              title: `${place} 동네 정보`,
              body: "주민등록·인감 같은 서류를 떼는 곳과 생활권을 정리했습니다. 인구·주소는 바뀔 수 있으니 방문 전 행정복지센터에 확인하세요.",
              items: factItems,
              links: [{ href: facts.source.url, label: `자료: 위키백과 ‘${facts.source.title}’ (${facts.source.checked} 확인)` }],
            },
          ]
        : []),
      ...(landmark
        ? [
            {
              title: `${place} 알아두기`,
              body: /산업단지|산단|특구|사업지구|스마트밸리|물류도시|센텀2지구/.test(entry.name)
                ? "산업단지 위치·규모와 입주 업종입니다. 공장·창고 등기와 법인 본점·지점 등기는 실제 지번과 본점 주소로 관할을 확인합니다."
                : "위치와 운영 정보를 정리했습니다. 이 주변 부동산·법인 등기도 실제 주소(지번)를 기준으로 관할을 확인합니다.",
              items: landmark.items,
              links: [{ href: landmark.source.url, label: `자료: ${/wikipedia.org/.test(landmark.source.url) ? `위키백과 ‘${landmark.source.title}’` : landmark.source.title} (${landmark.source.checked} 확인)` }],
            },
          ]
        : []),
      ...(basicInfo.length
        ? [
            {
              title: `${place} 기본 정보`,
              ...(officePhotos.length ? { images: officePhotos } : {}),
              body: "등기·신청을 어디에 하는지는 사건 종류와 부동산·법인 소재지로 정해집니다. 정확한 접수처는 등기부와 주소를 보고 다시 확인합니다.",
              items: basicInfo,
            },
          ]
        : []),
      {
        title: "방문·비대면 진행 안내",
        body: p3,
      },
      ...(childNote
        ? [
            {
              title: `${place}에서 이어지는 세부 지역`,
              body: `${place} 종합 안내에서 아래 동·생활권 안내로 이동할 수 있습니다.`,
              items: childNote.split(", "),
            },
          ]
        : []),
      {
        title: "관련 지역",
        body: "가까운 구·군·생활권 안내입니다.",
        links: related.map((r) => ({
          href: caseRegionPath(r.slug),
          label: `${r.displayName} 안내`,
        })),
      },
      {
        title: "관련 업무",
        body: "상속·부동산·법인·회생 등 업무별 안내입니다.",
        links: services,
      },
    ],
    primaryKeywords: [
      `${place} 업무 사례`,
      `${place} 상담 사례`,
      `${place} 상속등기`,
      `${place} 부동산등기`,
      ...entry.keywords.slice(0, 3),
    ],
    internalLinks: [
      ...(isBusanCityCase
        ? [
            { href: "/", label: "다옴법무사사무소 홈페이지" },
            { href: "/부산법무사", label: "맡는 업무 총람" },
          ]
        : []),
      { href: "/업무사례/지역별", label: "지역별 안내" },
      { href: "/업무사례", label: "전체 업무 사례" },
      ...(hub ? [hub] : []),
      ...related.slice(0, 4).map((r) => ({
        href: caseRegionPath(r.slug),
        label: `${r.displayName} 안내`,
      })),
      ...services.slice(0, 2),
    ],
    ctaTitle: `${place} 업무 상담이 필요하신가요?`,
    ctaText: `${place} 소재 업무라도 관할·서류·일정에 따라 진행 방식이 달라집니다. 상황을 알려주시면 다음 확인 항목부터 안내합니다.`,
  });
}

export function buildCaseRegionsHubPageData(): PageData {
  return createPageData({
    slug: "업무사례",
    path: "/업무사례",
    category: "case",
    title: "업무 사례",
    metaTitle: buildMetaTitle("업무 사례｜지역·업무별 상속·등기·회생 안내"),
    metaDescription: buildMetaDescription(
      "상속·부동산등기·법인등기·회생 업무 사례를 전체·지역별·업무별로 찾아보세요. 구·군·동·생활권 안내와 연결해 비슷한 상담 상황을 확인하실 수 있습니다.",
    ),
    h1: "업무 사례를 지역과 업무로 찾아보세요",
    intro:
      "실제 상담 흐름을 참고할 수 있는 업무 사례와, 부산 구·군·동·생활권별 안내를 한곳에서 연결합니다.",
    breadcrumbs: [
      { label: "홈", href: "/" },
      { label: "업무 사례" },
    ],
    introParagraphs: [
      "전체 사례 탐색기에서 카테고리·상황별 사례를 확인하고, 지역별 안내에서 구·군·동·생활권을 검색할 수 있습니다.",
      "사례를 읽은 뒤 비슷한 상황이면 상담 신청에서 지금 상황만 남겨 주셔도 됩니다.",
    ],
    faqs: [
      {
        question: "지역 페이지와 사례 탐색기는 무엇이 다른가요?",
        answer:
          "사례 탐색기는 실제 정리된 업무 사례를 카테고리로 찾습니다. 지역별 안내는 부산 구·군·동·생활권별 관할과 자주 있는 업무를 정리한 상담 안내입니다.",
      },
    ],
    includeFaqSchema: false,
    consultationExample: {
      title: "상담 전 확인",
      body: "업무 종류와 소재지, 희망 일정만 알려주셔도 다음 단계를 안내할 수 있습니다.",
    },
    sections: [
      {
        title: "바로가기",
        body: "목적에 맞는 경로를 선택해 주세요.",
        links: [
          { href: "/업무사례", label: "전체 업무 사례" },
          { href: "/업무사례/지역별", label: "지역별 안내" },
          { href: "/업무사례/업무별", label: "업무별 안내" },
        ],
      },
    ],
    primaryKeywords: ["부산 법무사 사례", "업무 사례", "지역별 법무사"],
    internalLinks: [
      { href: "/업무사례", label: "전체 업무 사례" },
      { href: "/업무사례/지역별", label: "지역별 안내" },
      { href: "/업무사례/업무별", label: "업무별 안내" },
      { href: "/services", label: "업무안내" },
    ],
    ctaTitle: "상담으로 확인해 보세요",
    ctaText:
      "사례·지역 안내와 비슷해도 세부 사항에 따라 절차가 달라질 수 있습니다.",
  });
}

export function buildCaseRegionsByAreaPageData(): PageData {
  return createPageData({
    slug: "업무사례-지역별",
    path: "/업무사례/지역별",
    category: "case",
    title: "지역별 업무 사례",
    metaTitle: buildMetaTitle("지역별 업무 사례｜부산 구·군·동·생활권 법무사 안내"),
    metaDescription: buildMetaDescription(
      "부산 16개 구·군과 동·생활권·산업단지·법원 인근 법무사 업무 사례 안내. 검색과 구·군 탭으로 지역을 찾아보세요.",
    ),
    h1: "부산 지역별 법무사 업무 사례 찾기",
    intro:
      "구·군을 고르거나 동·생활권 이름을 검색해 해당 지역 안내로 이동하세요. 상단 메뉴에는 지역명을 모두 나열하지 않습니다.",
    breadcrumbs: [
      { label: "홈", href: "/" },
      { label: "업무 사례", href: "/업무사례" },
      { label: "지역별 안내" },
    ],
    introParagraphs: [
      "해운대구·연제구·강서구 등 구·군 종합 안내에서 동·생활권으로 내려가고, 동 페이지에서는 다시 구·군으로 연결됩니다.",
    ],
    faqs: [
      {
        question: "우리 동이 목록에 없으면요?",
        answer:
          "검색창에 동·생활권·역·산업단지 이름을 입력해 보세요. 없으면 상위 구·군 안내를 먼저 확인하거나 상담으로 문의해 주세요.",
      },
    ],
    includeFaqSchema: true,
    consultationExample: {
      title: "지역 검색 팁",
      body: "‘반여동’, ‘센텀’, ‘서면’, ‘동부지원’처럼 생활권·기관명으로도 찾을 수 있습니다.",
    },
    sections: [
      {
        title: "부산 구·군",
        body: "16개 구·군 종합 안내로 이동합니다.",
        links: DISTRICT_METAS.map((d) => ({
          href: caseRegionPath(d.slug),
          label: d.name,
        })),
      },
    ],
    primaryKeywords: [
      "부산 지역별 법무사",
      "해운대구 법무사 사례",
      "부산 동 법무사",
    ],
    internalLinks: [
      { href: "/업무사례", label: "업무 사례 홈" },
      { href: "/업무사례", label: "전체 업무 사례" },
      { href: "/", label: "부산 법무사" },
      { href: "/contact", label: "상담 문의" },
    ],
    ctaTitle: "지역을 찾기 어려우신가요?",
    ctaText: "소재지와 업무 종류만 알려주시면 맞는 안내부터 연결해 드립니다.",
  });
}

export function buildCaseRegionsByServicePageData(): PageData {
  return createPageData({
    slug: "업무사례-업무별",
    path: "/업무사례/업무별",
    category: "case",
    title: "업무별 업무 사례",
    metaTitle: buildMetaTitle("업무별 업무 사례｜상속·부동산·법인·회생"),
    metaDescription: buildMetaDescription(
      "상속등기·부동산등기·법인등기·개인회생 등 업무별로 부산 법무사 사례와 안내를 연결합니다.",
    ),
    h1: "업무별로 사례와 안내를 찾아보세요",
    intro:
      "관심 업무를 고르면 관련 사례 탐색기와 대표 업무 페이지로 이동합니다.",
    breadcrumbs: [
      { label: "홈", href: "/" },
      { label: "업무 사례", href: "/업무사례" },
      { label: "업무별 안내" },
    ],
    introParagraphs: [
      "전체 사례는 사례 탐색기에서 카테고리·상황·지역 필터로 확인할 수 있습니다.",
    ],
    faqs: [
      {
        question: "업무별 메뉴와 지역별 메뉴를 같이 봐도 되나요?",
        answer:
          "네. 업무를 정한 뒤 지역 안내에서 관할·생활권을 확인하시면 상담 준비가 수월합니다.",
      },
    ],
    includeFaqSchema: true,
    consultationExample: {
      title: "업무 선택",
      body: "상속·부동산·법인·회생 중 해당하는 유형을 먼저 고르세요.",
    },
    sections: [
      {
        title: "업무 유형",
        body: "대표 업무와 사례 탐색기로 연결됩니다.",
        links: [
          { href: "/업무사례", label: "전체 사례 탐색기" },
          { href: "/부산상속등기", label: "상속등기" },
          { href: "/부산부동산등기", label: "부동산등기" },
          { href: "/부산법인등기", label: "법인등기" },
          { href: "/부산개인회생", label: "개인회생" },
          { href: "/부산소유권이전등기", label: "소유권이전등기" },
          { href: "/부산임원변경등기", label: "임원변경등기" },
          { href: "/services", label: "업무안내 전체" },
        ],
      },
    ],
    primaryKeywords: [
      "부산 법무사 업무별 사례",
      "상속등기 사례",
      "부동산등기 사례",
    ],
    internalLinks: [
      { href: "/업무사례", label: "전체 업무 사례" },
      { href: "/업무사례/지역별", label: "지역별 안내" },
      { href: "/services", label: "업무안내" },
      { href: "/contact", label: "상담 문의" },
    ],
    ctaTitle: "업무 상담이 필요하신가요?",
    ctaText: "업무 종류와 상황을 알려주시면 다음 단계를 안내합니다.",
  });
}
