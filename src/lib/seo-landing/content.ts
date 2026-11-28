import { getSeoEntityById } from "@/data/seo";
import { CONTENT_PROFILES } from "@/lib/hub/content-profiles";
import { resolvePageTheme } from "@/lib/hub/resolve";
import { lawyerProfileMeta } from "@/lib/lawyer-profile";
import { officeLocation } from "@/lib/office-location";
import type { PageFaqItem, PageSection } from "@/lib/pageData/types";
import { getLocalChampionOverlay } from "@/data/seo/local-champion-overlays";
import { getSeoLandingSlugOverlay } from "@/data/seo/region-service-overlays";
import type { SeoLandingSpec } from "./types";
import { withRegionLabel } from "@/lib/local-landing/region-label";
import { josa } from "@/lib/glossary/josa";

function hashSeed(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) {
    h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return h;
}

function pick<T>(items: T[], seed: string, offset = 0): T {
  const index = (hashSeed(`${seed}:${offset}`) % items.length + items.length) % items.length;
  return items[index]!;
}

/** 한 페이지에서 여러 문장을 고를 때 같은 문장이 두 번 나오지 않게 한다(avoid: 같은 페이지에서 이미 쓴 문장). */
function pickDistinct<T>(items: T[], seed: string, offsets: number[], avoid: readonly T[] = []): T[] {
  const used = new Set<T>(avoid);
  const out: T[] = [];
  for (const offset of offsets) {
    const start = (hashSeed(`${seed}:${offset}`) % items.length + items.length) % items.length;
    for (let step = 0; step < items.length; step += 1) {
      const item = items[(start + step) % items.length]!;
      if (!used.has(item)) {
        used.add(item);
        out.push(item);
        break;
      }
    }
  }
  return out;
}

function regionContext(regionId?: string): string {
  const region = regionId ? getSeoEntityById(regionId) : undefined;
  return region?.description ?? "부산은 관할 법원·등기소가 사건별로 달라 사전 정리가 중요한 지역입니다.";
}

const CORPORATE_SERVICE_IDS = new Set(["corporate-registration", "company-establishment", "director-change", "head-office-transfer"]);
/** 법인 업무 여부 — 상속·부동산용 문장(채무·협의·근저당·가족관계)이 법인 페이지에 섞이지 않게 한다(2026-11-25) */
function isCorporateService(serviceId?: string): boolean {
  return CORPORATE_SERVICE_IDS.has(serviceId ?? "");
}

function serviceContext(serviceId?: string): string {
  const service = serviceId ? getSeoEntityById(serviceId) : undefined;
  return service?.description ?? "사건 유형에 따라 필요 서류와 진행 순서가 달라집니다.";
}

function institutionContext(institutionId?: string): string {
  const inst = institutionId ? getSeoEntityById(institutionId) : undefined;
  return inst?.description ?? "관할 기관과 접수 창구를 먼저 확인하는 것이 좋습니다.";
}

function introForSpec(spec: SeoLandingSpec): string {
  const lawyer = lawyerProfileMeta.name;
  const office = officeLocation.areaLabel;
  const region = spec.regionLabel ?? "부산";
  const seed = spec.seed;

  switch (spec.type) {
    case "region-lawyer": {
      const openings = [
        `${region}에서 상속등기·부동산등기·법인등기·개인회생·파산을 검토할 때는 관할과 서류를 먼저 맞추는 것이 재방문을 줄입니다.`,
        `${region} 생활권에서 법무사 상담을 찾을 때, 먼저 확인할 것은 사무소 브랜드보다 사건 관할·기한·준비 서류입니다.`,
        `${region} 의뢰인이 자주 묻는 지점은 ‘어디 등기소인지’와 ‘지금 당장 놓치면 안 되는 기한’입니다.`,
      ];
      return `${pick(openings, seed, 0)} ${regionContext(spec.regionId)} ${office} 다옴법무사사무소 ${lawyer} 법무사는 ${region} 사건을 전화·카카오톡·방문(예약)으로 상담합니다.`;
    }
    case "region-service": {
      const openings = [
        isCorporateService(spec.serviceId)
          ? `${region} ${spec.serviceName} 문의는 본점 소재지·결의 날짜·바뀌는 등기사항에 따라 준비 순서가 달라집니다.`
          : `${region} ${spec.serviceName} 문의는 부동산 소재지·당사자·일정에 따라 준비 순서가 달라집니다.`,
        `${region}에서 ${josa(spec.serviceName ?? "해당 업무", "을/를")} 진행하실 때는 관할 등기소·법원부터 확인하고 준비서류를 정리해 드립니다.`,
        `${josa(spec.serviceName ?? "해당 업무", "을/를")} ${region} 기준으로 볼 때는 동일 절차라도 등기소·법원 창구가 사건별로 갈릴 수 있습니다.`,
      ];
      return `${pick(openings, seed, 0)} ${regionContext(spec.regionId)} ${serviceContext(spec.serviceId)} 상담 시 서류·일정·비용 범위를 항목별로 안내합니다.`;
    }
    case "service-intent": {
      const intentBlock = intentFocusBlock(spec);
      const openings = [
        intentBlock ??
          `${spec.serviceName} ${spec.intentSuffix} 질문은 사건 복잡도에 따라 답이 달라지는 경우가 많습니다.`,
        `${spec.intentSuffix}만으로 답을 정하기보다, ${spec.serviceName}의 사실관계·기한·관할을 먼저 확인해 드립니다.`,
      ];
      return `${pick(openings, seed, 0)} ${serviceContext(spec.serviceId)} 다옴법무사사무소는 부산 전역 사건을 다루며 ${spec.intentSuffix} 관련 범위를 항목별로 정리합니다.`;
    }
    case "institution-lawyer": {
      const openings = [
        `${spec.institutionName} 인근에서 법무사를 찾을 때는 거리보다 사건 종류(등기·회생·가사)에 맞는 서류 준비가 우선입니다.`,
        `${spec.institutionName} 관련 접수를 앞두고 있다면 창구·수수료·위임 서류부터 점검하는 것이 좋습니다.`,
        `${spec.institutionName} 근처 사무소를 찾더라도, 실제 관할과 접수 방식이 맞는지가 핵심입니다.`,
      ];
      return `${pick(openings, seed, 0)} ${institutionContext(spec.institutionId)} 방문 전 신청서·위임장·인감증명서를 정리해 두면 접수가 수월합니다.`;
    }
    case "institution-service":
      return `${spec.institutionShortName}와(과) 관련된 ${spec.serviceName} 사건은 관할과 제출 서류를 먼저 맞추는 것이 중요합니다. ${institutionContext(spec.institutionId)} ${serviceContext(spec.serviceId)}`;
    case "special":
      return `${spec.title} 관련 문의는 업무 이름만으로 절차가 결정되지 않는 경우가 많습니다. ${serviceContext(spec.serviceId)} ${regionContext(spec.regionId)} 다옴법무사사무소는 상황을 듣고 다음 단계부터 정리합니다.`;
    default:
      return `${spec.title} 관련 상담을 안내합니다.`;
  }
}

/** 지역명 strip 후에도 남는 고유 각도 — 유사도 완화용 */
function uniqueAngleBlock(spec: SeoLandingSpec): string {
  const service = spec.serviceName ?? "등기·송무";
  const intent = spec.intentSuffix ?? "";
  if (spec.serviceId === "inheritance-renunciation") {
    const angles = [
      `${service}에서는 3개월 기한·가족관계·처분 이력을 먼저 맞춥니다.`,
      `${service} 접수 전에는 배우자·자녀 구성을 확인해 포기 효과를 가릅니다.`,
      `${service}는 가정법원 신고이며 부동산 등기 접수와 창구가 다릅니다.`,
      `${service} 비용은 법원 실비와 보수를 구분해 안내합니다.`,
      intent
        ? `${service} ${intent} 문의는 견적 숫자보다 기한·신청인 구성·추가 업무를 먼저 확정합니다.`
        : `${service} 일정은 서류가 다 갖춰지는 날과 가정법원에 접수할 수 있는 날을 나눠 알려 드립니다.`,
      `${service}에서 미성년·해외 거주가 있으면 특별대리·위임·인증이 추가됩니다.`,
      `${service} 상담 메모에는 사망일·상속인·알고 있는 채무만 적어도 대략적인 방향을 잡을 수 있습니다.`,
    ];
    return pickDistinct(angles, spec.seed, [30, 31]).join(" ");
  }
  const angles = [
    `${service}에서는 신청인·의무자·권리자 표기를 서류마다 맞추는 것이 보정 예방에 중요합니다.`,
    `${service} 접수 전에는 원인서류(계약·협의·결의)와 등기원인 문구가 일치하는지 먼저 봅니다.`,
    `${service}에서 근저당·전세권·가압류가 있으면 말소·승계 순서를 본등기와 함께 설계합니다.`,
    `${service} 비용은 세금·수수료와 법무사 보수를 나눠 항목별로 알려 드립니다.`,
    intent
      ? `${service} ${intent} 문의는 견적 숫자보다 포함 범위(보정·말소·추가 상속인)를 먼저 확정합니다.`
      : `${service} 일정은 서류가 다 갖춰지는 날과 관할 등기소에 접수할 수 있는 날을 나눠 알려 드립니다.`,
    `${service} 원격 진행 가능 여부는 전자등기·위임·본인확인 필요 여부에 따라 달라집니다.`,
    `${service}에서 공동명의·미성년·해외 거주가 있으면 동의·특별대리·인증 서류가 추가됩니다.`,
    `${service} 상담 때 주소·날짜·당사자 관계만 알려 주셔도 준비할 서류 목록을 먼저 드립니다.`,
  ];
  return pickDistinct(angles, spec.seed, [30, 31]).join(" ");
}

/** serviceId별 고정 포인트 — 동일 업무×다른 지역 유사도 완화 */
function serviceFocusLines(serviceId?: string): string[] {
  const map: Record<string, string[]> = {
    "real-estate-registration": [
      "매매·증여·교환 원인에 따라 계약서·검인·취득세 순서가 달라집니다.",
      "잔금일·인도일·대출 실행일을 미리 함께 맞춰 두어야 접수 누락이 줄어듭니다.",
      "공동명의·미성년 매수인은 동의·특별대리 서류를 별도 점검합니다.",
    ],
    "ownership-transfer": [
      "소유권이전은 등기원인과 매도·매수 당사자 표기가 핵심입니다.",
      "근저당 승계·말소 여부를 이전 접수와 같은 일정에 둘지 먼저 정합니다.",
      "검인·취득세 완납 증빙이 빠지면 접수가 멈출 수 있습니다.",
    ],
    "inheritance-registration": [
      "상속등기 전에 단순승인·한정승인·포기 여부를 먼저 가립니다.",
      "상속인 전원 협의와 상속인 범위 확인이 서류 목록을 결정합니다.",
      "취득세·등록면허세는 등기 접수와 별도 일정으로 관리합니다.",
    ],
    "inheritance-renunciation": [
      "상속포기는 가정법원 신고이며 3개월 기한이 핵심입니다.",
      "배우자·자녀 구성에 따라 포기 효과가 달라지므로 가족관계를 먼저 맞춥니다.",
      "부동산 등기 일정과 포기 신고를 혼동하지 않도록 분리해 설명합니다.",
    ],
    "qualified-acceptance": [
      "한정승인은 재산 목록·채무 목록 작성이 중심입니다.",
      "안심상속 조회 후 승인 방식을 정하는 흐름을 권합니다.",
      "한정승인 후 상속등기·변제 순서는 사건별로 다시 설계합니다.",
    ],
    "corporate-registration": [
      "법인등기는 본점 주소·상호·목적·임원 구성이 등기부와 일치해야 합니다.",
      "설립·임원변경·본점이전·목적변경은 결의·공증 요건이 다릅니다.",
      "과태료가 걱정되는 변경은 결의일부터 기한을 거꾸로 계산해 일정을 잡습니다.",
    ],
    "company-establishment": [
      "설립은 상호·목적·자본금·임원·본점 확정이 선행됩니다.",
      "정관·인감·잔고증명 등 준비 순서에 따라 접수일이 달라집니다.",
      "사업자등록·인허가와 등기 완료 시점을 맞춰 안내합니다.",
    ],
    "director-change": [
      "임원변경은 결의일·취임승낙·인감이 맞아야 보정이 줄어듭니다.",
      "사임·취임·중임이 섞이면 등기 원인을 분리해 작성합니다.",
      "등기 지연 시 과태료 가능성을 일정과 함께 안내합니다.",
    ],
    "personal-rehabilitation": [
      "개인회생은 소득·채무·재산 목록의 정합성이 신청서 품질을 좌우합니다.",
      "금지명령·개시결정 전후 해야 할 일을 단계별로 나눕니다.",
      "변제계획안 보정 기한을 놓치지 않도록 일정표를 둡니다.",
    ],
    bankruptcy: [
      "개인파산·면책은 재산·면책불허가 사유 점검이 선행됩니다.",
      "회생과 파산 중 어떤 경로가 맞는지 사실관계로 가릅니다.",
      "신청 전 처분·이체 이력이 있으면 별도 설명이 필요할 수 있습니다.",
    ],
  };
  return (
    map[serviceId ?? ""] ?? [
      "관할·당사자·원인서류·기한을 먼저 맞추는 것이 공통 포인트입니다.",
      "수임료와 관공서 비용을 구분해 안내합니다.",
      "원격·방문 가능 여부는 본인확인·전자접수 요건에 따라 달라집니다.",
    ]
  );
}

function exclusiveClusterBody(spec: SeoLandingSpec, avoid: readonly string[] = []): string {
  return exclusiveClusterSentences(spec, avoid).join(" ");
}

function exclusiveClusterSentences(spec: SeoLandingSpec, avoid: readonly string[] = []): string[] {
  if (spec.serviceId === "inheritance-renunciation") {
    const clusters = [
      "상속포기는 가정법원 신고입니다. 3개월 기한은 사망일과 인지일을 구분해 달력에 적습니다.",
      "배우자·자녀가 공동상속인인데 자녀만 전부 포기하면 배우자가 단독상속인이 되는 경우가 있습니다. 곧바로 부모·형제에게 넘어간다고 보지 않습니다.",
      "이미 예금·재산을 썼다면 단순승인 여부를 먼저 확인합니다. 처분 시기와 용도를 메모해 상담합니다.",
      "미성년 상속인이 있으면 특별대리를 검토합니다. 해외 거주 상속인은 위임·인증 일정이 기한과 겹치는지 봅니다.",
      "상속포기 비용은 취득세·등기신청수수료 구조가 아닙니다. 법원 실비와 신청인 구성이 중심입니다.",
      "관할은 피상속인 최후 주소지 등을 기준으로 확인합니다. 부동산 등기소 접수와 섞지 않습니다.",
      "기한·가족관계·신청 흐름의 자세한 설명은 부산 상속포기 안내에 정리돼 있습니다.",
      "나만 포기하면 끝나는지가 핵심 질문입니다. 남은 상속인 효과를 신고 전에 맞춰야 합니다.",
      "한정승인과 달리 상속 자체를 받지 않습니다. 남겨 둘 재산이 있으면 선택을 다시 가릅니다.",
      "신고서·가족관계 서류·위임 자료를 준비한 뒤 관할 가정법원에 신고합니다.",
      "기한이 지났고 뒤늦게 채무를 알게 된 경우에는 특별한정승인 검토 여지가 있을 수 있습니다.",
      "사시는 구·동과 피상속인 마지막 주소지가 다르면 관할을 피상속인 주소지 기준으로 다시 확인합니다.",
    ];
    return pickDistinct(clusters, spec.seed, [1, 4, 7], avoid);
  }
  if (spec.serviceId === "qualified-acceptance") {
    const clusters = [
      "한정승인은 재산 목록·채무 목록 작성이 중심입니다. 상속재산 한도로만 채무를 부담합니다.",
      "안심상속 조회 후 승인 방식을 정하는 흐름을 권합니다. 상속개시를 안 날부터 3개월 기한을 별도로 표시합니다.",
      "미성년·해외 상속인이 있으면 특별대리·위임 일정을 기한과 맞춰 잡습니다.",
      "한정승인 후 상속등기·변제 순서는 사건별로 다시 설계합니다. 등기 비용과 신고 실비를 섞지 않습니다.",
      "기한이 지났다면 특별한정승인 가능성을 먼저 확인합니다.",
      "재산·채무 목록 작성과 신고 후 공고 절차는 부산 한정승인 안내에 자세히 정리돼 있습니다.",
    ];
    return pickDistinct(clusters, spec.seed, [0, 2, 4], avoid);
  }
  const clusters = clusterPoolFor(spec.serviceId);
  return pickDistinct(clusters, spec.seed, [1, 4, 7], avoid);
}

function clusterPoolFor(serviceId?: string): string[] {
  const realEstate = [
    "잔금·인도·대출 실행 일정을 한 줄에 두고 등기 접수를 맞춥니다. 중도금 연체가 있으면 계약 특약을 먼저 확인합니다.",
    "등기원인 문구와 취득세 납부 증빙이 일치하는지 접수 직전에 재확인합니다. 공동매수면 지분 표기를 맞춥니다.",
    "말소할 근저당·전세권 목록을 본등기 신청서와 같은 묶음으로 준비합니다. 채권자 협의 필요 여부를 표시합니다.",
    "전자등기 가능 사건과 방문이 필요한 사건을 분리해 일정을 잡습니다. 보정 대응 창구를 미리 적어 둡니다.",
    "이미 가압류·가처분이 있으면 등기 가능 시점부터 다시 확인합니다. 단순 매매 일정과 섞지 않습니다.",
    "재개발·재건축·산업단지처럼 특수한 권리관계는 일반 매매 체크리스트와 항목을 나눕니다.",
  ];
  const corporate = [
    "법인 결의서·취임승낙서·인감 원본을 대조하고, 변경일부터 2주 등기 기한을 계산합니다.",
    "등기부와 정관의 상호·목적·본점·임원 기재가 일치하는지 먼저 봅니다.",
    "임기 만료일이 지난 임원이 있으면 중임·퇴임 등기가 함께 필요한지 확인합니다.",
    "본점이전은 관할 등기소가 바뀌는지에 따라 신청 방식이 달라집니다.",
    "의사록 공증이 필요한 결의인지 확인하고 접수 일정을 거꾸로 잡습니다.",
    "등록면허세·지방교육세·등기신청수수료와 법무사 보수를 나눈 견적을 상담 후 안내합니다.",
  ];
  const inheritance = [
    "상속 승인 방식(단순승인·한정승인·포기)을 등기 일정과 분리해 먼저 가립니다.",
    "피상속인의 상세 가족관계 서류로 상속인 전원을 먼저 확정합니다.",
    "협의분할이면 상속인 전원의 인감 날인과 인감증명서가 필요합니다.",
    "취득세는 상속개시일이 속한 달의 말일부터 6개월 안에 신고·납부해야 하므로 날짜를 먼저 계산합니다.",
    "미성년 상속인과 친권자가 함께 상속인이면 특별대리인 선임을 검토합니다.",
    "해외 거주 상속인이 있으면 국적에 따라 서명인증·공증 방식을 먼저 정합니다.",
  ];
  const insolvency = [
    "회생·파산 경로에서는 소득·재산·채무 목록이 서로 맞는지가 신청서 품질의 기준입니다.",
    "최근 재산 처분·이체 이력이 있으면 신청 전에 설명 자료를 준비합니다.",
    "채권자 목록은 금융기관 조회 자료와 대조해 누락을 줄입니다.",
    "법원이 정한 보정 기한을 달력에 표시하고 자료를 미리 모읍니다.",
    "급여소득인지 영업소득인지에 따라 소득 증빙 서류가 달라집니다.",
    "인가·면책 여부는 법원이 판단하므로, 그 과정을 꼼꼼히 준비하도록 돕겠습니다.",
  ];
  const general = [
    "관할·당사자·원인서류·날짜를 먼저 맞추는 것이 공통 출발점입니다.",
    "미성년·해외·연락두절 당사자가 있으면 위임·특별대리 검토 여부를 체크합니다.",
    "여러 부동산·여러 계좌가 얽히면 목록 번호를 매겨 누락을 줄입니다.",
    "법무사 보수와 세금·수수료·법원 비용을 나눈 견적을 상담 후 안내합니다.",
    "전자 접수 가능 사건과 방문이 필요한 사건을 분리해 일정을 잡습니다.",
    "완료 후 등기필정보·접수증 전달 방식을 미리 정합니다.",
  ];
  const map: Record<string, string[]> = {
    "real-estate-registration": realEstate,
    "ownership-transfer": realEstate,
    "gift-registration": realEstate,
    "mortgage-cancellation": realEstate,
    "jeonse-registration": realEstate,
    "corporate-registration": corporate,
    "company-establishment": corporate,
    "director-change": corporate,
    "head-office-transfer": corporate,
    "inheritance-registration": inheritance,
    "personal-rehabilitation": insolvency,
    bankruptcy: insolvency,
  };
  return map[serviceId ?? ""] ?? general;
}

function seededLocalChecklist(spec: SeoLandingSpec, extra = false): string[] {
  const pool = [
    "잔금일·결의일·사망일처럼 기한과 이어진 날짜부터 알려 주시면 일정이 빨리 잡힙니다.",
    "등기부등본이 없어도 주소만 알려 주시면 관할 등기소와 필요한 서류부터 알려 드립니다.",
    "공동명의자·미성년자·해외 거주자가 있으면 동의·위임 서류가 더 필요해 미리 따로 챙겨 드립니다.",
    "근저당·전세권·가압류가 남아 있으면 말소 일정을 등기 일정과 함께 맞춥니다.",
    "전자신청으로 끝낼 수 있는지, 방문이 필요한지를 처음에 알려 드립니다.",
    "견적은 법무사 보수와 세금·수수료를 항목별로 나눠 드립니다.",
    "등기소에서 보정 요청이 오면 더 필요한 서류를 바로 알려 드립니다.",
    "발급에 시간이 걸리는 서류(가족관계 서류 등)는 먼저 챙기시도록 알려 드립니다.",
    "전화·카카오톡 중 편한 연락 방법과 서류 보내실 방법을 처음에 정해 둡니다.",
    "인감증명서는 용도와 발급일(유효기간)을 함께 확인합니다.",
    "부동산이나 계좌가 여러 개면 목록으로 정리해 빠뜨리는 것이 없게 합니다.",
    "진행 중인 대출·매매가 있으면 연동 순서를 문의 시 알려 주세요.",
    "관공서 수수료를 언제 어떻게 내는지도 함께 안내합니다.",
    "사시는 생활권과 실제 사건 주소가 다르면 관할을 사건 주소 기준으로 다시 확인합니다.",
    "등기가 끝나면 등기필정보와 완료 서류를 어떻게 받으실지(우편·방문 등) 미리 정합니다.",
  ];
  const main = pickDistinct(pool, spec.seed, [60, 61, 62, 63, 64]);
  // extra: 같은 페이지의 다른 섹션용 — 위 5개와 겹치지 않는 3개
  return extra ? pickDistinct(pool, spec.seed, [70, 71, 72], main) : main;
}

function penaltyFacts(serviceId: string | undefined): string[] {
  const corporateChange = [
    "등기사항이 바뀌면 변경 사유가 생긴 날부터 2주 안에 변경등기를 해야 합니다.",
    "기간을 넘기면 대표자 개인에게 과태료가 부과될 수 있습니다(상법 제635조).",
  ];
  const contractTransfer = [
    "매매·증여 등 계약을 원인으로 한 소유권이전등기는 잔금 지급일(증여는 계약 효력 발생일)부터 60일 안에 신청해야 합니다.",
    "기간을 넘기면 과태료가 부과될 수 있습니다(부동산등기 특별조치법).",
  ];
  const renunciation = [
    "상속포기·한정승인에는 과태료 규정이 없습니다.",
    "상속을 안 날부터 3개월이 지나면 단순승인한 것으로 봅니다. 채무 초과를 뒤늦게 알았다면 특별한정승인을 검토합니다.",
  ];
  const insolvency = [
    "개인회생·파산 신청에는 과태료 규정이 없습니다.",
    "법원이 정한 보정 기한을 넘기면 신청이 기각될 수 있어 기한 관리가 중요합니다.",
  ];
  const map: Record<string, string[]> = {
    "corporate-registration": corporateChange,
    "director-change": corporateChange,
    "head-office-transfer": corporateChange,
    "company-establishment": [
      "주식회사는 설립 조사 종료일 또는 창립총회 종결일부터 2주 안에 설립등기를 해야 합니다(상법 제317조).",
      "설립 후 생긴 변경사항도 2주 안에 등기하지 않으면 과태료가 부과될 수 있습니다(상법 제635조).",
    ],
    "ownership-transfer": contractTransfer,
    "gift-registration": contractTransfer,
    "real-estate-registration": [
      "과태료 여부는 등기 원인에 따라 다릅니다.",
      "매매·증여 등 계약 원인 소유권이전등기는 60일 신청의무와 과태료가 있고, 상속등기에는 과태료 규정이 없습니다.",
    ],
    "inheritance-registration": [
      "상속등기에는 법정 신청기한과 과태료가 없습니다.",
      "취득세는 상속개시일이 속한 달의 말일부터 6개월(외국에 주소를 둔 상속인이 있으면 9개월) 안에 신고·납부해야 하고, 늦으면 가산세가 붙습니다.",
    ],
    "inheritance-renunciation": renunciation,
    "qualified-acceptance": renunciation,
    "mortgage-cancellation": [
      "근저당말소등기에는 신청기한·과태료 규정이 없습니다.",
      "말소 전까지는 등기부에 근저당이 남아 매매·대출에 지장이 있을 수 있습니다.",
    ],
    "jeonse-registration": [
      "전세권설정등기에는 신청기한·과태료 규정이 없습니다.",
      "전세권은 등기를 마쳐야 효력이 생기므로 잔금·입주 일정에 맞춰 신청합니다.",
    ],
    "lease-registration-order": [
      "임차권등기명령에는 과태료 규정이 없습니다.",
      "임차권등기가 등기부에 기입된 것을 확인한 뒤 이사해야 대항력·우선변제권이 유지됩니다.",
    ],
    "personal-rehabilitation": insolvency,
    bankruptcy: insolvency,
  };
  return (
    map[serviceId ?? ""] ?? [
      "과태료 여부는 등기 원인과 근거 법령에 따라 다릅니다.",
      "계약을 원인으로 한 소유권이전등기라면 60일 신청의무가 적용될 수 있어 등기 원인부터 확인합니다.",
    ]
  );
}

/** intentSuffix별 고유 초점 — 필요서류 vs 준비서류, 비용 vs 보수표 등 */
function intentFocusBlock(spec: SeoLandingSpec): string | null {
  const intent = spec.intentSuffix;
  if (!intent) return null;
  const service = spec.serviceName ?? "해당 업무";
  const banks: Record<string, string[]> = {
    필요서류: [
      `${service} ‘필요서류’ 안내는 접수에 반드시 붙는 핵심 서류(신분·인감·원인서류·관할 확인용 주소) 중심으로 정리합니다.`,
      "서류가 없어도 상담은 가능하지만, 접수 단계로 가려면 신분·인감·원인서류부터 채우는 편이 빠릅니다.",
      "여기서는 ‘무엇을 준비해야 접수가 되는지’에 초점을 둡니다. 일정·비용은 별도 안내를 참고하세요.",
    ],
    준비서류: [
      `${service} ‘준비서류’ 안내는 상담 전에 모아 두면 좋은 참고 자료(등기부·계약서 사본·가족관계·잔고 등) 중심입니다.`,
      "필수 접수 서류와 달리, 준비서류는 사건 파악용으로 먼저 모아 두면 체크리스트가 짧아집니다.",
      "여기서는 ‘상담 전 미리 챙기면 좋은 것’에 초점을 둡니다. 접수에 꼭 필요한 목록은 상담 후 사건에 맞춰 다시 정리합니다.",
    ],
    비용: [
      `${service} 비용 안내는 수임료·세금·수수료를 항목별로 나누어 설명하는 데 초점을 둡니다.`,
      "확정 견적은 서류 확인 후 드리며, 여기서는 구성 항목과 금액이 달라지는 조건을 정리합니다.",
      "보수표·협회 기준만 보고 단정하지 않도록, 실제 포함 범위(보정·말소·추가 당사자)를 함께 봅니다.",
    ],
    보수표: [
      `${service} 보수표 안내는 협회·일반 보수 체계를 참고 기준으로 설명합니다.`,
      "실제 수임은 사건 난이도에 따라 조정될 수 있어, 보수표=최종 견적이 아닙니다.",
      "세금·수수료는 보수표에 포함되지 않는 별도 항목이라, 보수 기준과 나눠서 설명합니다.",
    ],
    기한: [
      `${service}에서 지켜야 할 기한은 다음과 같습니다.`,
      ...deadlineFacts(spec.serviceId),
    ],
    기간: [
      `${service} 소요 기간은 서류 수집·접수·보정·완료까지 구간별로 나눠 봅니다.`,
      "사건마다 달라 일정을 미리 약속하지는 않지만, 오래 걸리는 구간을 미리 알려 드립니다.",
      ...deadlineFacts(spec.serviceId).slice(0, 1),
    ],
    과태료: [
      `${service}에 과태료가 실제로 있는지와, 대신 지켜야 할 기한을 구분해 정리합니다.`,
      ...penaltyFacts(spec.serviceId),
    ],
  };
  const lines = banks[intent];
  if (!lines) {
    return `${service} ${intent} 문의는 확인할 범위를 먼저 좁혀 안내합니다. 확정 견적과 일정은 서류를 확인한 뒤 말씀드립니다.`;
  }
  return lines.join(" ");
}

function deadlineFacts(serviceId: string | undefined): string[] {
  const corporate = [
    "등기사항이 바뀌면 변경 사유가 생긴 날부터 2주 안에 본점 소재지에서 변경등기를 해야 합니다.",
    "임기 만료 후 같은 임원을 다시 선임해도 중임등기가 필요합니다.",
  ];
  const contract = [
    "계약을 원인으로 한 소유권이전등기는 잔금 지급일(증여는 계약 효력 발생일)부터 60일 안에 신청해야 합니다.",
    "취득세 신고·납부 기한은 취득 원인에 따라 다르므로 등기 접수 전에 함께 확인합니다.",
  ];
  const renunciation = [
    "상속포기·한정승인은 상속개시가 있음을 안 날부터 3개월 안에 가정법원에 신고해야 합니다.",
    "3개월이 지나면 단순승인으로 볼 수 있어, 채무 초과를 뒤늦게 알았다면 특별한정승인 가능성을 확인합니다.",
  ];
  const map: Record<string, string[]> = {
    "inheritance-registration": [
      "상속등기 자체에는 일반적인 신청기한이나 지연 과태료가 없습니다.",
      "상속 취득세는 상속개시일이 속한 달의 말일부터 6개월(외국에 주소를 둔 상속인이 있으면 9개월) 안에 신고·납부해야 하고, 늦으면 가산세가 붙습니다.",
      "채무 때문에 상속포기·한정승인을 검토한다면 상속개시를 안 날부터 3개월 기한이 먼저입니다.",
    ],
    "inheritance-renunciation": renunciation,
    "qualified-acceptance": renunciation,
    "corporate-registration": corporate,
    "director-change": corporate,
    "head-office-transfer": corporate,
    "company-establishment": [
      "주식회사 설립등기는 설립 절차가 끝난 날부터 2주 안에 해야 합니다.",
      "설립 후 생긴 변경사항도 2주 안에 변경등기를 해야 합니다.",
    ],
    "ownership-transfer": contract,
    "gift-registration": contract,
    "real-estate-registration": [
      "기한은 등기 원인에 따라 다릅니다. 매매·증여 등 계약 원인 소유권이전등기는 60일 신청의무가 있고, 상속등기에는 일반적인 신청기한이 없습니다.",
    ],
    "personal-rehabilitation": [
      "개인회생은 법원이 정한 보정 기한을 지키는 것이 중요합니다. 기한을 넘기면 신청이 기각될 수 있습니다.",
    ],
    bankruptcy: [
      "개인파산·면책은 법원이 정한 보정 기한을 지키는 것이 중요합니다.",
    ],
  };
  return (
    map[serviceId ?? ""] ?? [
      "기한은 업무와 근거 법령에 따라 다르므로, 날짜가 있는 절차부터 확인합니다.",
    ]
  );
}

/**
 * 업무 주제에 맞는 상위 안내 링크.
 * 예전에는 개인회생·법인·등기 페이지까지 모두 "부산 상속 법무사"로 링크해, 주제와 무관한 같은 문구의 링크가
 * 200여 페이지에서 /부산상속법무사로 몰렸다(2026-11-15 점검). 상속 분야 대량 링크는 순위 하락과 겹쳤으므로
 * 상속 페이지는 상속 안내로, 나머지는 각자 분야 안내로 잇는다. 등기 안내 링크는 기존과 같다.
 */
function topicHubLinks(spec: SeoLandingSpec): NonNullable<PageSection["links"]> {
  const topic = `${spec.serviceName ?? ""} ${spec.serviceId ?? ""} ${spec.slug}`;
  if (/상속|포기|한정|유언|후견|inherit|renunciation|qualified/.test(topic)) {
    return [
      { href: "/부산상속법무사", label: "상속 절차 중 먼저 할 일 고르기" },
      { href: "/부산상속등기", label: "부산 상속등기 절차" },
      { href: "/services", label: "업무안내" },
    ];
  }
  if (/회생|파산|면책|rehabilitation|bankruptcy/.test(topic)) {
    return [
      { href: "/부산개인회생", label: "부산 개인회생 절차" },
      { href: "/개인회생파산", label: "회생·파산 비교" },
      { href: "/services", label: "업무안내" },
    ];
  }
  if (/법인|임원|본점|설립|정관|증자|해산|청산|corporate|company|director/.test(topic)) {
    return [
      { href: "/부산법인등기", label: "부산 법인등기 안내" },
      { href: "/부산등기법무사", label: "부산 등기 법무사" },
      { href: "/services", label: "업무안내" },
    ];
  }
  return [
    { href: "/부산등기법무사", label: "부산 등기 법무사" },
    { href: "/부산부동산등기", label: "부산 부동산등기" },
    { href: "/services", label: "업무안내" },
  ];
}

function parentHubSection(spec: SeoLandingSpec): PageSection | null {
  const region = spec.regionLabel ?? "부산";
  if (spec.type === "region-lawyer" && region !== "부산") {
    return {
      title: `${region}에서 이어 볼 안내`,
      body: `${region} 생활권 안내를 본 뒤에는 부산 전역에서 법무사를 고를 때 확인할 기준과 업무별 안내를 함께 보시면 필요한 절차를 고르기 쉽습니다.`,
      links: [
        { href: "/", label: "부산 법무사" },
        { href: "/부산법무사", label: "다옴법무사사무소 업무 안내" },
        { href: "/부산법무사상담", label: "부산 법무사 상담" },
      ],
    };
  }
  if (spec.type === "region-service" && spec.serviceId === "inheritance-renunciation") {
    return {
      title: "상속포기 절차와 비용 더 보기",
      body: "3개월 기한·가족관계·신청 흐름은 부산 상속포기 안내에, 법원 비용과 보수 구분은 상속포기 법무사 비용 안내에 정리돼 있습니다.",
      links: [
        { href: "/부산상속포기", label: "부산 상속포기 신청 안내" },
        { href: "/상속포기비용", label: "상속포기 법무사 비용 구성" },
        { href: "/부산한정승인", label: "한정승인과 비교" },
      ],
    };
  }
  if (spec.type === "region-service" && spec.serviceName) {
    const serviceLinks: PageSection["links"] = spec.serviceName.includes("상속")
      ? [
          { href: "/부산상속법무사", label: "상속 절차 중 먼저 할 일 고르기" },
          { href: "/부산상속등기", label: "부산 상속등기 절차" },
          { href: "/부산법무사상담", label: "상담 안내" },
        ]
      : [...topicHubLinks(spec).filter((link) => link.href !== "/services"), { href: "/부산법무사상담", label: "상담 안내" }];
    return {
      title: "관련 안내 더 보기",
      body: `${region} ${spec.serviceName} 절차를 확인한 뒤 다른 업무와 비교가 필요하면 아래 안내를 참고하세요.`,
      links: serviceLinks.slice(0, 4),
    };
  }
  if (spec.type === "service-intent") {
    return {
      title: "함께 보면 좋은 안내",
      body: `${spec.serviceName} 절차 전체와 다른 업무와의 차이는 아래 안내에서 확인할 수 있습니다. 필요하면 상담으로 이어가면 됩니다.`,
      links: topicHubLinks(spec),
    };
  }
  return null;
}

function buildSections(spec: SeoLandingSpec): PageSection[] {
  const region = spec.regionLabel ?? "부산";
  const service = spec.serviceName ?? "등기·송무";
  const intent = spec.intentSuffix ?? "";
  const theme = resolvePageTheme({
    slug: spec.slug,
    path: spec.path,
    category: spec.category,
    serviceSlug: spec.serviceSiteSlug,
    regionKey: spec.regionKey,
    seoLandingType: spec.type,
    intentSuffix: spec.intentSuffix,
  });
  const profile = CONTENT_PROFILES[theme];

  const costVariants =
    spec.serviceId === "inheritance-renunciation"
      ? [
          `${service} 비용은 가정법원 실비, 법무사 보수, 증명서·우편, 신청인 수, 미성년·해외·특별대리 여부에 따라 달라집니다. 부동산 취득세 견적 구조와는 다릅니다.`,
          `확정 금액은 상담 후 견적합니다. ${intent === "비용" || intent === "보수표" ? "수임과 실비를 구분해 안내합니다." : "비용만 궁금하면 상속포기 비용 안내를 먼저 보시면 됩니다."}`,
          `${region} ${service} 견적은 신청인 구성·기한 임박·추가 업무를 항목별로 나눕니다.`,
          `비용을 보기 전에 신청 가능성·3개월 기한·가족관계부터 확인하면 견적 항목이 분명해집니다. 절차는 부산 상속포기 안내에서 먼저 보실 수 있습니다.`,
        ]
      : [
          `${service} 비용은 사건 난이도·부동산 가액·상속인 수·채무 규모에 따라 달라집니다. 법무사 수임료와 등기신청 수수료·세금을 구분해 설명하며, 상담 후 항목별 견적을 드립니다.`,
          `협회 보수 기준을 참고하되, 실제 수임료는 서류 상태와 추가 업무(말소·보정·해외 상속인 등)에 따라 조정됩니다. ${intent === "비용" || intent === "보수표" ? "견적은 투명하게 안내합니다." : "비용 문의는 상담 시 구체화됩니다."}`,
          `${region} ${service} 견적은 묶음 금액이 아니라 법무사 보수·세금·수수료·추가 보정 비용을 항목별로 나눠 드립니다.`,
          `급행·당일 접수·다수 부동산·공동명의가 겹치면 비용 구성이 달라질 수 있습니다. 상담 시 알려 주시면 범위를 먼저 좁힙니다.`,
        ];

  const documentVariants = [
    `흔히 필요한 서류는 신분증·인감증명서·등기부등본·가족관계증명서 등이며, ${service} 원인에 따라 매매계약서·협의분할서·재산목록이 추가될 수 있습니다.`,
    `${region} 사건에서 해외 거주 상속인·공동명의·저당권이 있으면 위임장·동의서·말소 서류가 추가됩니다. 상담 때 필요한 서류를 목록으로 정리해 드립니다.`,
    `서류는 ‘지금 있는 것’과 ‘추가로 발급할 것’을 구분해 안내합니다. ${service}에서 자주 빠지는 항목은 인감증명서 용도·유효기간·공동명의 동의입니다.`,
    `${region} 관할 확인용으로 부동산 주소·법인 본점 주소만 있어도 기본 목록을 만들 수 있습니다. 나머지는 상담 후 보완합니다.`,
  ];

  const localVariants = [
    `${josa(region, "은/는")} 관할 등기소와 법원이 다를 수 있어 부동산·법인 소재지 기준 확인이 우선입니다.`,
    `${lawyerProfileMeta.name} 법무사는 ${officeLocation.areaLabel}에 있는 다옴법무사사무소에서 ${region === "부산" ? "부산 전역" : `${josa(region, "을/를")} 포함한 부산 전역`} 사건을 상담하고, 접수할 법원·등기소는 사건 주소 기준으로 따로 확인합니다. 급한 기한이 있으면 우선순위부터 정리합니다.`,
    `${region}에 사시더라도 실제 접수 관할은 부동산 소재지·본점 주소 기준으로 다시 확인합니다. 생활권과 관할이 같지 않을 수 있습니다.`,
    `${region} 사건은 잔금일·인도일·법인 결의일처럼 날짜가 정해진 일정이 겹치는 경우가 있어, 날짜부터 정리하면 놓치는 것이 줄어듭니다.`,
  ];

  const localBody = pick(localVariants, spec.seed, 5);

  const angleVariants = [
    isCorporateService(spec.serviceId)
      ? `${region} ${service}에서 자주 헷갈리는 지점은 ‘결의를 언제 누가 했는지’와 ‘2주 등기 기한이 이미 지났는지’입니다.`
      : `${region} ${service}에서 자주 헷갈리는 지점은 ‘누가 신청인인지’와 ‘지금 당장 막히는 권리(근저당·가압류)가 있는지’입니다.`,
    `업무 이름보다 지금 상황을 먼저 듣고 절차를 정합니다. ${region} 사건이라도 상속·매매·증여·법인 변경은 출발 서류가 다릅니다.`,
    `상담 전에는 주소·당사자·희망 일정만 알려 주셔도 ${service} 대략적인 방향을 잡을 수 있습니다.`,
  ];

  const focusItems = serviceFocusLines(spec.serviceId);
  const intentBody = intentFocusBlock(spec);

  const sections: PageSection[] = [
    {
      title: profile.sectionTitles[0] ?? `${region} ${service} 안내`,
      body: `${exclusiveClusterBody(spec)} ${pick(angleVariants, spec.seed, 6)} ${profile.focusNote}`,
    },
    {
      title: `${service}에서 자주 놓치는 점`,
      body: uniqueAngleBlock(spec),
      items: [...focusItems, ...seededLocalChecklist(spec)].slice(0, 8),
    },
    ...(intentBody
      ? [
          {
            title: `${service} ${intent} 초점에서 볼 것`,
            body: intentBody,
          } satisfies PageSection,
        ]
      : []),
    {
      // 이 섹션 본문은 항상 비용 안내(costVariants)이므로 프로필 제목이 비용 주제일 때만 쓴다.
      title:
        profile.sectionTitles[1] && /비용|보수|견적|실비/.test(profile.sectionTitles[1])
          ? profile.sectionTitles[1]
          : intent === "기한" || intent === "기간"
            ? "기한과 비용 참고"
            : intent === "과태료"
              ? "과태료와 비용 참고"
              : "비용 참고",
      body: pick(costVariants, spec.seed, 3),
      items:
        spec.serviceId === "inheritance-renunciation" && (intent === "기한" || intent === "기간")
          ? [
              "상속포기는 상속개시가 있음을 안 날부터 3개월 안에 가정법원에 신고해야 합니다.",
              "사망일과 사망 사실을 안 날을 구분해 달력에 표시합니다.",
              "기한이 지났다면 특별한정승인 검토 여지가 있는지 사실관계부터 확인합니다.",
            ]
          : intent === "기한" || intent === "기간"
          ? deadlineFacts(spec.serviceId)
          : intent === "과태료"
            ? penaltyFacts(spec.serviceId)
            : seededLocalChecklist(spec, true),
    },
    {
      title: "준비 서류",
      body: `${pick(documentVariants, spec.seed, 4)} ${exclusiveClusterBody({ ...spec, seed: `${spec.seed}:docs` }, exclusiveClusterSentences(spec))}`,
    },
    {
      // 본문(localVariants)은 관할 또는 일정 이야기이므로, 고른 본문이 관할을 다룰 때만 관할 주제의 프로필 제목을 쓴다.
      title:
        !/관할|법원·등기소/.test(localBody)
          ? `${region} 사건 일정 참고`
          : profile.sectionTitles[2] && /관할|생활권|지역|이동/.test(profile.sectionTitles[2])
            ? profile.sectionTitles[2]
            : `${region} 지역 특성`,
      body: localBody,
    },
  ];

  const parent = parentHubSection(spec);
  if (parent) sections.push(parent);

  if (spec.institutionName) {
    sections.push({
      title: `${spec.institutionName} 관련 실무 포인트`,
      body: `${institutionContext(spec.institutionId)} 접수 전 사건번호·창구·수수료 납부 방법을 확인하고, 위임장·인감증명서 누락을 방지합니다.`,
    });
  }

  if (spec.isHub) {
    sections.push(
      {
        title: "다옴법무사사무소 상담 안내",
        body: `해운대구 센텀에 위치한 다옴법무사사무소는 ${josa(region, "을/를")} 포함해 부산 전역 상속·등기·회생 사건을 다룹니다. 전화·카카오톡·네이버 톡톡으로 간단히 상황을 남기시면, 필요한 준비부터 차분히 정리해 드립니다.`,
        items: [
          "상속등기·상속포기·한정승인",
          "부동산등기·소유권이전등기",
          "법인등기·설립·임원변경",
          "개인회생·개인파산",
        ],
      },
      {
        title: "의뢰인께 드리는 말씀",
        body: `막막할수록 지금 무엇부터 해야 하는지부터 정리하는 것이 우선이라고 생각합니다. ${josa(lawyerProfileMeta.fullTitle, "은/는")} ${lawyerProfileMeta.practiceAreas.slice(0, 4).join("·")} 등을 다루며, ${region} 사건에서도 절차·비용·기한을 알기 쉽게 설명드립니다.`,
      },
    );
  }

  return sections;
}

function intentFaq(spec: SeoLandingSpec): PageFaqItem {
  const service = spec.serviceName ?? "해당 업무";
  const intent = spec.intentSuffix ?? "";
  if (intent === "비용" || intent === "보수표" || intent === "수임료" || intent === "수수료") {
    return {
      question: `${service} 비용에는 무엇이 포함되나요?`,
      answer:
        "법무사 보수와 세금·등기신청수수료·법원 비용 같은 실비는 성격이 다른 항목입니다. 사건에 실제로 발생하는 항목만 나눠 안내하고, 확정 금액은 서류 확인 후 말씀드립니다.",
    };
  }
  if (intent === "필요서류" || intent === "준비서류" || intent === "서류") {
    return {
      question: `${service} 서류를 모두 갖춰야 상담할 수 있나요?`,
      answer:
        "아닙니다. 주소와 당사자 관계만으로도 기본 서류 목록을 만들 수 있고, 발급에 시간이 걸리는 서류부터 표시해 드립니다.",
    };
  }
  if (intent === "과태료") {
    return {
      question: `${service}에도 과태료가 있나요?`,
      answer: penaltyFacts(spec.serviceId).join(" "),
    };
  }
  if (intent === "기한" || intent === "기간") {
    return {
      question: `${josa(service, "은/는")} 언제까지 해야 하나요?`,
      answer: deadlineFacts(spec.serviceId).join(" "),
    };
  }
  return {
    question: `${service} ${intent} 상담 전에 무엇을 알려 드리면 되나요?`,
    answer:
      "부동산·본점 주소, 당사자 관계, 날짜가 있는 일정만 알려 주셔도 확인할 범위를 먼저 좁혀 안내합니다.",
  };
}

function consultationChecklist(serviceId?: string): string[] {
  const map: Record<string, string[]> = {
    "inheritance-registration": [
      "사망일과 상속인 구성",
      "부동산 주소와 등기부",
      "법정상속분대로 할지 협의분할할지",
      "해외·미성년 상속인이 있는지",
      "취득세 신고 기한까지 남은 기간",
    ],
    "inheritance-renunciation": [
      "사망일과 사망 사실을 안 날",
      "상속인 구성(배우자·자녀·다음 순위)",
      "이미 예금 인출·재산 처분을 했는지",
      "미성년·해외 상속인이 있는지",
    ],
    "qualified-acceptance": [
      "사망일과 사망 사실을 안 날",
      "파악된 재산과 채무 목록",
      "재산 처분 이력",
      "신고 후 상속등기가 필요한지",
    ],
    "corporate-registration": [
      "최신 법인 등기부와 정관",
      "변경 사유가 생긴 날",
      "임원 임기 만료일",
      "의사록 공증 필요 여부",
    ],
    "director-change": [
      "등기부상 임원 취임일과 임기",
      "취임·사임·중임 날짜",
      "취임승낙서·인감증명서 준비 여부",
      "2주 기한이 지났는지",
    ],
    "company-establishment": [
      "상호·사업목적·본점 주소",
      "자본금과 주주·임원 구성",
      "발기설립인지 모집설립인지",
      "설립 희망일",
    ],
    "ownership-transfer": [
      "계약일·잔금일",
      "매도인 등기필증 보유 여부",
      "근저당 말소·대출 실행 여부",
      "매수인 수와 지분",
    ],
    "personal-rehabilitation": [
      "월 소득과 소득 형태",
      "채권자 수와 채무 총액",
      "보유 재산",
      "최근 재산 처분·이체 이력",
    ],
    bankruptcy: [
      "소득과 생계비",
      "채무 총액과 발생 경위",
      "보유 재산과 면제재산",
      "최근 재산 처분 이력",
    ],
  };
  return (
    map[serviceId ?? ""] ?? [
      "부동산·본점 주소",
      "당사자 관계",
      "날짜가 있는 일정(잔금일·결의일·사망일)",
      "근저당·가압류 등 권리관계",
      "준비된 서류",
    ]
  );
}

function buildFaqs(spec: SeoLandingSpec): PageFaqItem[] {
  const region = spec.regionLabel ?? "부산";
  const service = spec.serviceName ?? "법무사 업무";
  const seed = spec.seed;
  const titled = withRegionLabel(region, spec.title);
  const inRegion = spec.title.startsWith(region)
    ? spec.title
    : `${region}에서 ${spec.title}`;

  const whereQ = [
    {
      question: `${inRegion} 상담은 어디서 받나요?`,
      answer: `다옴법무사사무소는 ${officeLocation.fullAddress}에 있으며, ${region} 사건도 전화·카카오톡·방문(예약)으로 상담합니다.`,
    },
    {
      question: `${josa(titled, "은/는")} 방문이 필수인가요?`,
      answer: `가능한 사건은 서류 전달로 원격 진행합니다. 보정·열람·당사자 확인이 있으면 방문을 안내할 수 있습니다. 사무소는 ${officeLocation.areaLabel}입니다.`,
    },
  ];

  const costQ = [
    {
      question: `${service} 비용은 어떻게 안내되나요?`,
      answer:
        "사건 복잡도에 따라 달라집니다. 서류를 확인한 뒤 법무사 수임료와 등기·법원 비용을 구분해 설명드립니다.",
    },
    {
      question: `${withRegionLabel(region, service)} 견적은 바로 나오나요?`,
      answer:
        "주소·당사자·권리관계만 알려 주셔도 대략적인 범위는 먼저 말씀드릴 수 있고, 확정 견적은 서류를 본 뒤 항목별로 드립니다.",
    },
  ];

  const faqs: PageFaqItem[] = [
    pick(whereQ, seed, 10),
    pick(costQ, seed, 11),
  ];

  if (spec.intentSuffix) {
    faqs.push(intentFaq(spec));
  } else {
    const remoteFaqs = [
      {
        question: "방문 없이도 진행할 수 있나요?",
        answer:
          "가능한 사건은 서류를 우편·전자·카카오톡으로 받아 원격으로 진행합니다. 초기 상황 설명을 위해 상담을 권하는 경우도 있습니다.",
      },
      {
        question: `${region} 사건도 해운대·센텀에서 맡길 수 있나요?`,
        answer:
          "가능합니다. 관할은 부동산 소재지·법인 본점 기준으로 확인하고, 접수 방식(전자·방문)을 맞춰 진행합니다.",
      },
    ];
    faqs.push(pick(remoteFaqs, seed, 12));
  }

  faqs.push({
    question: `${region}에서 상담 전 무엇을 준비하면 좋나요?`,
    answer: pick(
      [
        "부동산·본점 주소, 당사자 관계, 희망 일정, 알고 있는 근저당·채무만 있어도 대략적인 방향을 잡을 수 있습니다.",
        "등기부등본이 있으면 함께 보내 주세요. 없어도 주소와 사건 유형만으로 서류 목록을 정리해 드립니다.",
        "잔금일·상속 개시일·법인 결의일처럼 날짜가 있으면 우선 알려 주세요. 기한 관리에 도움이 됩니다.",
      ],
      seed,
      13,
    ),
  });

  return faqs;
}

export function buildSeoLandingContent(spec: SeoLandingSpec) {
  if (spec.slug === "등기소근처법무사") {
    return {
      intro:
        "등기소 근처 법무사를 찾는 경우에는 사무소가 등기소와 가까운지보다, 해당 부동산·법인의 관할 등기소와 전자등기 가능 여부를 먼저 확인하는 것이 실무에 맞습니다.",
      introParagraphs: [
        "부산에서 특정 등기소 위치가 아니라 실제 등기업무를 맡길 법무사를 찾고 있다면 부산 등기 법무사 종합 안내에서 업무별 절차를 확인할 수 있습니다.",
        "방문이 필요한 보정·열람이 있는 사건도 있고, 전자등기로 접수하는 사건도 있습니다. 등기소 앞 사무소 여부만으로 진행 가능 여부가 결정되지는 않습니다.",
        "다옴법무사사무소는 해운대·센텀에 있으며, 부동산 소재지와 법인 본점을 기준으로 관할 등기소를 확인한 뒤 접수 방법을 안내합니다.",
      ],
      sections: [
        {
          title: "등기업무를 맡길 법무사를 찾는다면",
          body: "부산에서 특정 등기소 위치가 아니라 실제 등기업무를 맡길 법무사를 찾고 있다면 부산 등기 법무사 종합 안내에서 업무별 절차를 확인할 수 있습니다.",
          links: [
            { href: "/부산등기법무사", label: "부산 등기 법무사 안내" },
          ],
        },
        {
          title: "등기소와 가까워야 하나요",
          body: "모든 등기가 등기소 방문으로 끝나지는 않습니다. 전자등기가 가능한 사건은 관할만 맞으면 방문 없이 접수할 수 있고, 보정·열람·당사자 확인이 있으면 방문이 필요할 수 있습니다. 위치보다 관할·서류·접수 방식이 먼저입니다.",
        },
        {
          title: "부산의 주요 등기소",
          body: "부동산은 소재지, 법인은 본점 소재지를 기준으로 관할이 나뉩니다. 부산지방법원 등기국, 동부지원 등기과, 남부산등기소, 서부지원 등기과, 북부산등기소 등 실제 관할은 주소로 확인합니다. 중부산등기소·부산진등기소는 2021년 등기국으로 통합되었습니다.",
          links: [
            { href: "/부산지방법원등기국", label: "부산지방법원 등기국" },
            { href: "/남부산등기소법무사", label: "남부산등기소" },
            { href: "/북부산등기소법무사", label: "북부산등기소" },
            { href: "/부산진등기소법무사", label: "부산진등기소" },
          ],
        },
        {
          title: "근처 법무사를 고를 때 확인할 사항",
          body: "등기소와의 거리 외에 전자등기 가능 여부, 관할 확인, 보정 대응, 법무사 직접 상담 여부를 보면 이후 접수가 수월합니다. 부동산·상속·법인 등 업무 종류와 서류는 등기업무 안내에서 이어집니다.",
          links: [
            { href: "/부산등기법무사", label: "부산 등기 법무사 안내" },
          ],
        },
      ],
      faqs: [
        {
          question: "등기소 앞 법무사여야 등기를 맡길 수 있나요?",
          answer:
            "그렇지 않습니다. 관할 등기소와 접수 방식(방문·전자등기)이 맞으면 진행할 수 있습니다.",
        },
        {
          question: "부산 등기 법무사 안내와 이 페이지의 차이는?",
          answer:
            "이 페이지는 등기소 위치·관할·접근성을 안내합니다. 소유권이전·상속·법인 등 업무 종류와 서류는 부산 등기 법무사 페이지에서 확인하시면 됩니다.",
        },
        {
          question: "관할은 어떻게 확인하나요?",
          answer:
            "부동산은 소재지, 법인은 본점 주소가 기준입니다. 주소를 알려 주시면 해당하는 등기소를 확인합니다.",
        },
      ],
      consultationExample: {
        title: "등기소 관할 확인 상담",
        body: "해운대 부동산 등기를 등기소 근처 사무소에 맡기려는 경우, 관할 등기소가 어디인지부터 확인하고 전자등기 가능 여부를 안내합니다.",
      },
      procedures: [
        "부동산 주소 또는 법인 본점으로 관할 등기소 확인",
        "방문 접수와 전자등기 중 가능한 방식 확인",
        "보정·열람처럼 방문이 필요한 단계가 있는지 구분",
        "필요한 등기 종류는 업무 안내 페이지에서 이어서 확인",
      ],
      documents: [
        "부동산 주소 또는 법인 본점 주소",
        "등기부등본(있으면)",
        "방문이 필요한 보정·열람 여부",
      ],
      consultationPoints: [
        "찾고 있는 것이 등기소 위치인지, 등기업무 자체인지",
        "부동산 소재지 또는 법인 본점",
        "전자등기 가능 여부",
      ],
      minContentLength: 900,
    };
  }

  if (
    spec.slug === "부산지방법원지급명령" ||
    spec.slug === "부산지방법원동부지원지급명령"
  ) {
    const court =
      spec.slug === "부산지방법원동부지원지급명령"
        ? "부산지방법원 동부지원"
        : "부산지방법원";
    return {
      intro: `${court} 지급명령은 금전 채권을 비교적 간이한 절차로 청구할 때 검토하는 민사신청입니다. 관할·당사자·청구 원인·증거 자료를 먼저 맞춰야 보정·각하 위험을 줄일 수 있습니다.`,
      introParagraphs: [
        "미수금·대여금·용역비처럼 다툼이 비교적 단순한 금전 청구에서 지급명령을 검토하는 경우가 많습니다. 상대방이 이의를 제기하면 소송으로 이행될 수 있어, 처음부터 ‘이의 가능성’을 함께 봅니다.",
        "법무사는 신청서·첨부서류 작성과 접수 준비를 돕습니다. 소송 대리·강제집행의 모든 단계를 대신하지는 않으며, 법률 판단이 더 필요하면 변호사 상담을 권합니다.",
        "결과는 개별 사정에 따라 달라질 수 있고, 무조건적인 회수를 보장하지 않습니다. 검토일 2026-07-30.",
      ],
      sections: [
        {
          title: "지급명령을 검토하는 경우",
          body: "계약서·거래명세·입금 내역 등 증거가 있고, 상대방·청구액이 특정되며, 관할이 맞을 때 검토합니다. 복잡한 손해배상·감정적 분쟁만으로는 적합하지 않을 수 있습니다.",
        },
        {
          title: `${court} 관할·접수 포인트`,
          body: `${institutionContext(spec.institutionId)} 상대방 주소지·사무소 소재 등에 따라 관할이 달라질 수 있어, 접수 전 관할을 확인합니다. 인지·송달료 등 비용은 청구액에 따라 달라집니다.`,
          items: [
            "인지액: 같은 금액으로 소장을 낼 때 인지액의 10분의 1(민사소송 등 인지법 제7조 제2항)",
            "송달료: 1회 5,640원 × 당사자 수 × 6회분 예납(2026년 7월 1일부터)",
            "예시(이해를 위한 예시): 청구금액 1,000만원, 당사자 2명이면 인지액 5,000원 + 송달료 67,680원",
          ],
          links: [
            { href: "/tools/payment-order-fee-check", label: "지급명령 인지대·송달료 계산기" },
          ],
        },
        {
          title: "준비 서류와 자주 하는 실수",
          body: "청구 취지·원인, 당사자 특정, 계약·이행 증빙이 핵심입니다. 주소 오류, 청구액 산정 오류, 이미 시효가 문제될 수 있는 채권을 점검하지 않는 실수가 잦습니다.",
        },
        // 2026-10-15 '대여금·물품대금·공사대금·용역대금·임대료·계약금·보증금 지급명령' 검색 의도 — 본원 페이지에만 둔다(동부지원 페이지와 문장 중복 방지)
        ...(spec.slug === "부산지방법원지급명령"
          ? [
              {
                title: "받을 돈의 종류별로 먼저 모을 자료",
                body: "지급명령 신청서의 청구원인은 돈을 받아야 하는 이유를 증거와 함께 적는 부분입니다. 채권 종류마다 핵심 증거가 달라, 아래 자료부터 모으면 보정을 줄일 수 있습니다.",
                items: [
                  "대여금: 차용증, 송금 내역, 갚기로 한 날짜를 보여 주는 문자·녹취",
                  "물품대금: 거래명세서·세금계산서, 납품 확인, 거래 원장",
                  "공사대금: 공사계약서·견적서, 기성·준공 확인 자료, 추가 공사 합의 내용",
                  "용역대금: 용역계약서, 결과물 납품·검수 기록, 청구서",
                  "임대료: 임대차계약서, 미납 월 정리표, 독촉 내역",
                  "계약금 반환: 계약서와 해제·해지 사유를 보여 주는 자료, 지급 내역",
                  "임대차보증금 반환: 임대차계약서, 집을 비운 날과 열쇠 반환 기록, 보증금 이체 내역",
                ],
                links: [
                  { href: "/부산채권압류추심명령", label: "확정 뒤에도 안 갚으면: 채권압류·추심명령" },
                  { href: "/부산답변서작성", label: "반대로 소장을 받았다면: 답변서 작성" },
                ],
              },
            ]
          : []),
        {
          title: "이의 이후·회수 단계",
          body: "채무자가 이의하면 통상의 소송 절차로 이어질 수 있습니다. 확정 후에도 임의 변제가 없으면 강제집행 등 별도 절차를 검토해야 하며, 범위는 사안별로 안내합니다.",
        },
      ],
      faqs: [
        {
          question: "지급명령과 소송의 차이는?",
          answer:
            "지급명령은 상대방 출석 없이 진행될 수 있는 간이 절차이고, 이의가 있으면 소송으로 넘어갈 수 있습니다.",
        },
        {
          question: "내용증명만으로 충분한가요?",
          answer:
            "독촉 기록을 남기는 데는 도움이 되지만, 집행력 있는 채무명의를 얻는 절차와는 다릅니다.",
        },
        {
          question: "상담 전 무엇을 준비하나요?",
          answer:
            "계약서·거래내역·미수 금액·상대방 주소·독촉 이력을 알려 주시면 관할과 청구 구성을 먼저 정리할 수 있습니다.",
        },
      ],
      consultationExample: {
        title: `${court} 지급명령 상담 예시`,
        body: "용역비를 받지 못했다면 계약서와 입금 내역으로 관할·청구액·이의 가능성을 먼저 확인한 뒤 신청 서류를 준비합니다.",
      },
      procedures: [
        "채권·당사자·관할·시효 가능성 확인",
        "청구취지·원인·증거 정리",
        "신청서·첨부서류 작성 후 접수",
        "송달·확정 여부 확인, 이의 시 후속 안내",
      ],
      documents: [
        "계약서·거래명세·세금계산서 등",
        "입금·미수 내역",
        "상대방 주소·사업자 정보",
        "위임장(수임 시)",
      ],
      consultationPoints: [
        "미수금 규모와 증거",
        "상대방 주소·관할",
        "이의 가능성",
        "시효·상계 주장 여부",
        "확정 후 집행 검토",
      ],
      minContentLength: 2200,
    };
  }

  const slugOverlay = getSeoLandingSlugOverlay(spec.slug);
  if (slugOverlay) {
    const parent = parentHubSection(spec);
    return {
      intro: slugOverlay.introParagraphs[0] ?? introForSpec(spec),
      introParagraphs: slugOverlay.introParagraphs,
      sections: parent
        ? [...slugOverlay.sections, parent]
        : slugOverlay.sections,
      faqs: slugOverlay.faqs,
      consultationExample: slugOverlay.consultationExample,
      procedures: slugOverlay.procedures,
      documents: slugOverlay.documents,
      consultationPoints: slugOverlay.consultationPoints,
      minContentLength: slugOverlay.minContentLength ?? 2200,
    };
  }

  const localOverlay = getLocalChampionOverlay(spec.regionId, spec.slug);
  if (localOverlay && spec.type === "region-lawyer") {
    return {
      intro: localOverlay.introParagraphs[0] ?? introForSpec(spec),
      introParagraphs: localOverlay.introParagraphs,
      sections: localOverlay.sections,
      faqs: localOverlay.faqs ?? buildFaqs(spec),
      consultationExample: {
        title: `${withRegionLabel(spec.regionLabel ?? "부산", spec.title)} 상담 예시`,
        body: `${spec.regionLabel ?? "부산"} 생활권에서 등기·상속·법인 문의가 있었습니다. 소재지와 등기 원인을 먼저 확인한 뒤, 관할·서류·기한을 항목별로 안내했습니다. 잔금·대출이 겹치면 연동 순서도 함께 정리했습니다.`,
      },
      procedures: [
        "관할 등기소·법원 확인",
        "등기 원인·당사자·권리관계 정리",
        "필요 서류·기한 안내",
        "접수·보정·완료까지 단계별 진행",
      ],
      documents: [
        "등기부등본(최신)",
        "신분증·인감증명서",
        "매매·임대차·증여 계약서(해당 시)",
        "가족관계·상속 관련 서류(해당 시)",
      ],
      consultationPoints: [
        "부동산·본점 주소",
        "잔금일·상속 개시일·법인 변경일",
        "근저당·전세권·가압류 유무",
        "준비된 서류",
      ],
      minContentLength: 2400,
    };
  }

  const intro = introForSpec(spec);
  return {
    intro,
    // 도입문(intro)에 이미 들어간 지역·업무 설명은 문단 목록에서 다시 출력하지 않는다.
    introParagraphs: [
      regionContext(spec.regionId),
      serviceContext(spec.serviceId),
      spec.institutionId
        ? institutionContext(spec.institutionId)
        : pick(
            [
              `${spec.regionLabel ?? "부산"} 사건도 관할 등기소·법원과 기한을 먼저 확인한 뒤 필요한 서류를 안내합니다.`,
              `${spec.regionLabel ?? "부산"}에서 들어온 문의는 생활권과 실제 접수 관할을 구분해 안내합니다.`,
              `${spec.title} 문의도 확인된 사실부터 범위를 나눠 안내합니다.`,
            ],
            spec.seed,
            20,
          ),
    ].filter((paragraph) => !intro.includes(paragraph)),
    sections: buildSections(spec),
    faqs: buildFaqs(spec),
    consultationExample: {
      title: `${withRegionLabel(spec.regionLabel ?? "부산", spec.title)} 상담 예시`,
      body: pick(
        [
          `${spec.title.startsWith(spec.regionLabel ?? "부산") ? spec.title : `${spec.regionLabel ?? "부산"}에서 ${spec.title}`} 문의라면 먼저 당사자·재산·관할을 확인하고, 급한 기한이 있으면 우선순위를 정합니다. 준비 서류 목록과 예상 일정·비용 항목을 단계별로 안내한 뒤 서류가 모이면 접수로 이어집니다.`,
          `${spec.regionLabel ?? "부산"}에 사시는 분이 ${josa(spec.title, "을/를")} 문의하시면, 주소와 당사자만 들어도 관할을 먼저 알려 드리고 필요한 서류와 일정상 주의할 점을 차례로 안내합니다.`,
          `${spec.title} 문의에서 잔금·상속 개시·법인 변경일이 겹친다면, 날짜가 있는 절차부터 정리하고 나머지 서류를 함께 준비하도록 안내합니다.`,
        ],
        spec.seed,
        21,
      ),
    },
    procedures: [
      `${spec.regionLabel ?? "부산"} 사건의 관할(법원·등기소)과 기한을 확인합니다.`,
      pick(
        [
          "필요 서류·협의 사항을 정리하고 신청서·위임장을 검토합니다.",
          "당사자·권리관계·근저당 유무를 확인한 뒤 접수 체크리스트를 만듭니다.",
          "전자신청으로 할지 등기소에 직접 접수할지 먼저 정합니다.",
        ],
        spec.seed,
        22,
      ),
      "접수 후 보정 요청이나 진행 상황을 그때그때 알려 드리고, 완료 뒤 할 일까지 안내합니다.",
    ],
    documents: isCorporateService(spec.serviceId)
      ? [
          "법인 등기사항증명서와 정관",
          "주주총회·이사회 의사록, 취임승낙서 등 결의 서류",
          "법인인감과 대표자·임원의 인감증명서·주민등록초본",
        ]
      : [
          "신분증·인감증명서(사건에 따라 주민등록등본 등)",
          "등기부등본·계약서·협의서 등 사건 관련 핵심 서류",
          "가족관계증명서·재산 목록(상속·가사 해당 시)",
        ],
    consultationPoints: consultationChecklist(spec.serviceId),
    minContentLength: spec.isHub ? 2500 : 1500,
  };
}
