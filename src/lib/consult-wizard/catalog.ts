/** 단계형 상담 — 상황·서류·경로 프리셋 (PII 없음) */

export type ConsultSituationId =
  | "family-passed"
  | "inheritance-registration"
  | "inheritance-renunciation"
  | "guardianship"
  | "overseas-inheritance"
  | "sibling-conflict"
  | "will-probate"
  | "will-notary"
  | "real-estate-trade"
  | "gift"
  | "auction-winning"
  | "jeonse-deposit"
  | "company-setup"
  | "corporate"
  | "rehab-bankruptcy"
  | "debt-collection"
  | "estate-gift"
  | "absentee"
  | "family-register"
  | "ownership-transfer"
  | "divorce-transfer"
  | "mortgage"
  | "building-registry"
  | "co-ownership"
  | "registry-fix"
  | "redevelopment"
  | "lease-right"
  | "eviction"
  | "auction-bid"
  | "ship"
  | "corporate-close"
  | "enforcement"
  | "provisional"
  | "account-seized"
  | "deposit-office"
  | "lawsuit-papers"
  | "complaint"
  | "lecture"
  | "partner"
  | "unknown-work"
  | "other";

export type ConsultDocId = string;

export type ContactPreference = "phone" | "sms" | "email" | "any";
/** 전화 연락은 평일 09:00–18:00만 가능하므로 저녁 선택지는 두지 않는다(2026-11-12). */
export type ContactTimePreference = "morning" | "afternoon" | "any";

export type ConsultDocGroup =
  | "inheritance"
  | "guardianship"
  | "overseas"
  | "will"
  | "real-estate"
  | "gift"
  | "auction"
  | "corporate"
  | "rehab"
  | "jeonse"
  | "debt"
  | "mortgage"
  | "building"
  | "court"
  | "family"
  | "general";

export type ConsultSituation = {
  id: ConsultSituationId;
  label: string;
  docGroup: ConsultDocGroup;
  /** 상담 창에서만 보인다 — 간편 상담 페이지 본문의 선택판(ConsultSituationPicker)에는 넣지 않는다 */
  panelOnly?: true;
};

export const CONSULT_SITUATIONS: ConsultSituation[] = [
  {
    id: "family-passed",
    label: "부모님·가족이 돌아가셨어요",
    docGroup: "inheritance",
  },
  {
    id: "inheritance-registration",
    label: "상속등기를 해야 해요",
    docGroup: "inheritance",
  },
  {
    id: "inheritance-renunciation",
    label: "상속포기·한정승인이 필요해요",
    docGroup: "inheritance",
  },
  {
    id: "guardianship",
    label: "성년후견·후견이 필요해요",
    docGroup: "guardianship",
  },
  {
    id: "overseas-inheritance",
    label: "해외에 사는 상속인이 있어요",
    docGroup: "overseas",
  },
  {
    id: "sibling-conflict",
    label: "형제가 서류를 안 맞춰요",
    docGroup: "inheritance",
  },
  {
    id: "will-probate",
    label: "유언장을 발견했어요",
    docGroup: "will",
  },
  {
    id: "will-notary",
    label: "유언 공증을 알아봐요",
    docGroup: "will",
  },
  {
    id: "real-estate-trade",
    label: "부동산을 매매하려고 해요",
    docGroup: "real-estate",
  },
  {
    id: "gift",
    label: "부동산을 증여하려고 해요",
    docGroup: "gift",
  },
  {
    id: "auction-winning",
    label: "경매에 낙찰받아 등기가 필요해요",
    docGroup: "auction",
  },
  {
    id: "jeonse-deposit",
    label: "전세금을 돌려받지 못하고 있어요",
    docGroup: "jeonse",
  },
  {
    id: "company-setup",
    label: "법인을 처음 설립해요",
    docGroup: "corporate",
  },
  {
    id: "corporate",
    label: "법인을 변경해야 해요",
    docGroup: "corporate",
  },
  {
    id: "rehab-bankruptcy",
    label: "개인회생·파산을 알아보고 있어요",
    docGroup: "rehab",
  },
  {
    id: "debt-collection",
    label: "돈을 받지 못했어요",
    docGroup: "debt",
  },
  { id: "estate-gift", label: "유언·유증으로 받은 재산을 등기해야 해요", docGroup: "will", panelOnly: true },
  { id: "absentee", label: "연락이 끊긴 가족의 재산을 정리해야 해요", docGroup: "family", panelOnly: true },
  { id: "family-register", label: "이름·성·가족관계등록부를 바꾸거나 고쳐야 해요", docGroup: "family", panelOnly: true },
  { id: "ownership-transfer", label: "부동산 명의(소유권)를 옮겨야 해요", docGroup: "real-estate", panelOnly: true },
  { id: "divorce-transfer", label: "이혼 재산분할로 명의를 옮겨야 해요", docGroup: "real-estate", panelOnly: true },
  { id: "mortgage", label: "근저당을 말소하거나 설정해야 해요", docGroup: "mortgage", panelOnly: true },
  { id: "building-registry", label: "건물을 새로 등기하거나 대장과 맞춰야 해요", docGroup: "building", panelOnly: true },
  { id: "co-ownership", label: "공동명의·지분을 정리하려고 해요", docGroup: "real-estate", panelOnly: true },
  { id: "registry-fix", label: "등기부에 남은 권리나 잘못된 내용을 정리해야 해요", docGroup: "real-estate", panelOnly: true },
  { id: "redevelopment", label: "재개발·재건축·분양 등기를 해야 해요", docGroup: "real-estate", panelOnly: true },
  { id: "lease-right", label: "전세권·확정일자로 보증금을 지키고 싶어요", docGroup: "jeonse", panelOnly: true },
  { id: "eviction", label: "세입자·점유자가 나가지 않아요", docGroup: "court", panelOnly: true },
  { id: "auction-bid", label: "경매 입찰 전에 등기부를 확인하고 싶어요", docGroup: "general", panelOnly: true },
  { id: "ship", label: "선박 등기를 해야 해요", docGroup: "general", panelOnly: true },
  { id: "corporate-close", label: "법인을 해산·청산하려고 해요", docGroup: "corporate", panelOnly: true },
  { id: "enforcement", label: "판결은 받았는데 돈을 못 받고 있어요", docGroup: "debt", panelOnly: true },
  { id: "provisional", label: "상대방 재산을 먼저 묶어 두고 싶어요 (가압류·가처분)", docGroup: "debt", panelOnly: true },
  { id: "account-seized", label: "통장·월급이 압류됐어요", docGroup: "rehab", panelOnly: true },
  { id: "deposit-office", label: "공탁을 하거나 공탁금을 찾아야 해요", docGroup: "court", panelOnly: true },
  { id: "lawsuit-papers", label: "소장·답변서 같은 법원 서류가 필요해요", docGroup: "court", panelOnly: true },
  { id: "complaint", label: "고소장을 작성하려고 해요", docGroup: "court", panelOnly: true },
  { id: "lecture", label: "강의·특강을 의뢰하려고 해요", docGroup: "general", panelOnly: true },
  { id: "partner", label: "등기 업무를 협업·복대리로 맡기려고 해요", docGroup: "general", panelOnly: true },
  {
    id: "unknown-work",
    label: "등기·법률 문제가 있는데 업무명을 모르겠어요",
    docGroup: "general",
  },
  {
    id: "other",
    label: "기타 상황",
    docGroup: "general",
  },
];

export const CONSULT_SITUATION_GROUPS: {
  title: string;
  ids: ConsultSituationId[];
}[] = [
  {
    title: "가족·상속",
    ids: [
      "family-passed",
      "inheritance-registration",
      "inheritance-renunciation",
      "guardianship",
      "overseas-inheritance",
      "sibling-conflict",
      "will-probate",
      "estate-gift",
      "absentee",
      "family-register",
    ],
  },
  {
    title: "부동산",
    ids: [
      "real-estate-trade",
      "gift",
      "ownership-transfer",
      "divorce-transfer",
      "mortgage",
      "building-registry",
      "co-ownership",
      "registry-fix",
      "redevelopment",
      "auction-winning",
      "auction-bid",
      "ship",
    ],
  },
  {
    title: "전세·임대차",
    ids: ["jeonse-deposit", "lease-right", "eviction"],
  },
  {
    title: "회사",
    ids: ["company-setup", "corporate", "corporate-close"],
  },
  {
    title: "돈·채무·법원 서류",
    ids: [
      "debt-collection",
      "enforcement",
      "provisional",
      "rehab-bankruptcy",
      "account-seized",
      "deposit-office",
      "lawsuit-papers",
      "complaint",
    ],
  },
  {
    title: "그 외",
    ids: ["will-notary", "lecture", "partner", "unknown-work", "other"],
  },
];

export type ConsultDocOption = {
  id: ConsultDocId;
  label: string;
};

const DOC_NONE: ConsultDocOption = {
  id: "none-ready",
  label: "아직 준비된 자료가 없어도 상담할 수 있어요",
};

export const CONSULT_DOCS_BY_GROUP: Record<
  ConsultDocGroup,
  ConsultDocOption[]
> = {
  inheritance: [
    { id: "family-relation", label: "가족관계증명서" },
    { id: "basic-cert", label: "기본증명서" },
    { id: "jejeok", label: "제적등본" },
    { id: "registry", label: "등기사항증명서(등기부)" },
    { id: "estate-list", label: "상속재산 자료" },
    DOC_NONE,
  ],
  guardianship: [
    { id: "family-relation", label: "가족관계증명서" },
    { id: "medical-opinion", label: "의사 소견서" },
    { id: "registry", label: "등기사항증명서(등기부)" },
    DOC_NONE,
  ],
  overseas: [
    { id: "family-relation", label: "가족관계증명서" },
    { id: "poa-apostille", label: "위임장·공증·아포스티유" },
    { id: "registry", label: "등기사항증명서(등기부)" },
    DOC_NONE,
  ],
  will: [
    { id: "will-photo", label: "유언장 사진" },
    { id: "family-relation", label: "가족관계증명서" },
    { id: "registry", label: "등기사항증명서(등기부)" },
    DOC_NONE,
  ],
  "real-estate": [
    { id: "sale-contract", label: "매매 계약서" },
    { id: "title-deed", label: "등기권리증" },
    { id: "id-docs", label: "주민등록·신분증 관련 서류" },
    { id: "acquisition-tax", label: "취득세 관련 자료" },
    { id: "registry", label: "등기사항증명서(등기부)" },
    DOC_NONE,
  ],
  gift: [
    { id: "gift-contract", label: "증여 계약서" },
    { id: "family-relation", label: "가족관계증명서" },
    { id: "registry", label: "등기사항증명서(등기부)" },
    DOC_NONE,
  ],
  auction: [
    { id: "auction-decision", label: "매각허가결정문" },
    { id: "payment-proof", label: "대금 납부 관련 자료" },
    { id: "registry", label: "등기사항증명서(등기부)" },
    DOC_NONE,
  ],
  corporate: [
    { id: "corp-registry", label: "법인등기사항증명서" },
    { id: "articles", label: "정관" },
    { id: "shareholders", label: "주주명부" },
    { id: "minutes", label: "의사록" },
    DOC_NONE,
  ],
  rehab: [
    { id: "debt-list", label: "채무내역" },
    { id: "income", label: "소득자료" },
    { id: "assets", label: "재산자료" },
    { id: "accounts", label: "계좌내역" },
    DOC_NONE,
  ],
  jeonse: [
    { id: "lease-contract", label: "임대차계약서" },
    { id: "deposit-proof", label: "보증금·입금 증빙" },
    { id: "registry", label: "등기사항증명서(등기부)" },
    { id: "content-proof", label: "내용증명·독촉 자료" },
    DOC_NONE,
  ],
  debt: [
    { id: "claim-docs", label: "채권·계약·영수증" },
    { id: "content-proof", label: "내용증명·독촉 자료" },
    { id: "judgment", label: "판결·지급명령 관련 자료" },
    DOC_NONE,
  ],
  mortgage: [
    { id: "release-docs", label: "은행에서 받은 말소서류(해지증서·위임장)" },
    { id: "title-deed", label: "등기권리증" },
    { id: "registry", label: "등기사항증명서(등기부)" },
    DOC_NONE,
  ],
  building: [
    { id: "building-ledger", label: "건축물대장" },
    { id: "use-approval", label: "사용승인서·도면" },
    { id: "registry", label: "등기사항증명서(등기부)" },
    DOC_NONE,
  ],
  court: [
    { id: "received-papers", label: "받은 소장·결정문·통지서" },
    { id: "evidence", label: "계약서·대화·입금 내역" },
    { id: "registry", label: "등기사항증명서(등기부)" },
    DOC_NONE,
  ],
  family: [
    { id: "family-relation", label: "가족관계증명서" },
    { id: "basic-cert", label: "기본증명서" },
    { id: "any-docs", label: "관련 서류 일부" },
    DOC_NONE,
  ],
  general: [
    { id: "any-docs", label: "관련 서류 일부" },
    { id: "photos", label: "사진·캡처 자료" },
    DOC_NONE,
  ],
};

export const CONTACT_PREF_OPTIONS: { id: ContactPreference; label: string }[] = [
  { id: "phone", label: "전화" },
  { id: "sms", label: "문자" },
  { id: "email", label: "이메일" },
  { id: "any", label: "상관없음" },
];

export const CONTACT_TIME_OPTIONS: {
  id: ContactTimePreference;
  label: string;
}[] = [
  { id: "morning", label: "오전" },
  { id: "afternoon", label: "오후" },
  { id: "any", label: "상관없음" },
];

function decodePath(pathname: string): string {
  try {
    return decodeURIComponent(pathname || "");
  } catch {
    return pathname || "";
  }
}

/**
 * 글 주제 → 상담 창에 미리 골라 둘 상황. 위에서부터 처음 맞는 줄 하나만 쓴다 —
 * 겹치는 낱말("공탁"·"보증금", "가압류말소"·"가압류")은 더 좁은 쪽을 위에 둔다.
 * 전 페이지 점검은 tests/consult-page-context.spec.mjs.
 */
const SITUATION_RULES: [RegExp, ConsultSituationId[]][] = [
  [/특강|강의|강사|강연|법률교육|예방교육/, ["lecture"]],
  [/복대리|협업|협력법무사/, ["partner"]],
  [/선박상속/, ["ship", "family-passed"]],
  [/선박/, ["ship"]],
  [/부동산상속/, ["inheritance-registration", "family-passed"]],
  [/경매낙찰|공매낙찰/, ["auction-winning"]],
  [/압류.*개인회생/, ["rehab-bankruptcy", "account-seized"]],
  [/이혼|재산분할등기/, ["divorce-transfer"]],
  [/매매.{0,2}증여/, ["real-estate-trade", "gift"]],
  [/회원권/, ["ownership-transfer"]],
  [/제소전화해/, ["lawsuit-papers"]],
  [/고소장|고소를/, ["complaint"]],
  [/공탁/, ["deposit-office"]],
  [/명도|인도명령|점유자/, ["eviction"]],
  [/대표자.?사망|대표이사.?사망/, ["corporate"]],
  [/(?:압류|가처분|신탁|전세권)\s?말소/, ["registry-fix"]],
  [/통장\S*\s?압류|압류\S*\s?통장|급여\S?\s?압류|압류해제/, ["account-seized"]],
  [/가압류|가처분/, ["provisional"]],
  [/강제집행|재산명시|재산조회|집행문|채무불이행자|채무자.?재산|압류.?추심|추심명령/, ["enforcement"]],
  [/전세권|확정일자/, ["lease-right"]],
  [/임차권|전세|임대차|보증금|배당요구/, ["jeonse-deposit"]],
  [/경매.{0,4}(?:권리분석|입찰)/, ["auction-bid"]],
  [/(?:상속|재산|채무)\s?포기|포기|한정승인|단순승인/, ["inheritance-renunciation"]],
  [/후견|특별대리/, ["guardianship"]],
  [/실종선고|부재자/, ["absentee"]],
  [/연락두절|siblings-not-cooperating|형제.*협조|협조하지/, ["sibling-conflict"]],
  [/해외거주상속|재외국민|해외.{0,4}거주.{0,2}상속|해외에 사는 상속인/, ["overseas-inheritance"]],
  [/유언.{0,3}검인|유언장을? 발견|자필.?유언/, ["will-probate"]],
  [/유증/, ["estate-gift"]],
  [/유언/, ["will-notary"]],
  [/개명|성본|가족관계등록/, ["family-register"]],
  [/상속/, ["inheritance-registration", "family-passed"]],
  [/사망|장례|고인|돌아가신/, ["family-passed"]],
  [/개인회생|개인파산|회생|파산|면책|신용회복|보증채무|빚|채권추심이 올/, ["rehab-bankruptcy"]],
  [/해산|청산/, ["corporate-close"]],
  [/법인.{0,3}설립|회사.{0,3}설립|조합.{0,3}설립|설립등기|설립자가진단|설립$|창업|스타트업/, ["company-setup"]],
  [/법인|임원|본점|대표이사|공동대표|사내이사|감사 |유상증자|무상증자|증자|감자|출자|상호변경|사업목적|목적변경|정관(?!읍|신도시|산업단지|농공|동|면|역)|협동조합|지점|주주|주식회사|스톡옵션|전환사채/, ["corporate"]],
  [/지급명령|내용증명|대여금|공사.?대금|미수금|채권회수|채권관리|못 받|못.받음|받지.못/, ["debt-collection"]],
  [/재개발|재건축|분양|입주등기|집단등기/, ["redevelopment"]],
  [/근저당|저당|담보등기/, ["mortgage"]],
  [/보존등기|멸실|건물|건축물|대장|증축|철거|컨테이너|공장창고|상가등기|건설사|시행사|사용승인|건축주/, ["building-registry"]],
  [/경매|낙찰/, ["auction-winning"]],
  [/증여/, ["gift"]],
  [/공유물|공동명의|공동소유|지분/, ["co-ownership"]],
  [/등기명의인|표시변경|권리증|신탁|가등기|예고등기|말소|경정|실권리자|부기등기|등기.?보정|반려|대지권|지상권|도로명/, ["registry-fix"]],
  [/계약금|손해배상|중고거래|일상.분쟁|소장|답변서|소액|소송|민사/, ["lawsuit-papers"]],
  [/매매|잔금|매수인|매도인/, ["real-estate-trade"]],
  [/소유권|부동산|명의.?이전|명의.?변경|셀프등기|보상등기/, ["ownership-transfer"]],
];

/** 여러 업무를 함께 다루는 글(동네·역·법원·등기소 안내, 비용·선택 기준) — 제목 속 낱말로 한 가지 상황을 짐작하지 않는다 */
const MANY_TOPICS =
  /법무사(?:$|보수|비용|수임료|추천|후기|사무소|비교|잘하는|서류준비|견적|복대리)|업무사례|등기소|등기관할|등기국|등기과|법원|지원|^\/(?:press|media|notices|공지사항|glossary\/?$|reviews|about|office|location|partners|search|resources\/?$|tools\/?$|cases\/?$|faq\/?$|blog\/?$|situations\/?$|services\/?$|busan-legal-map)/;

/** 업무를 정하지 않고 상담부터 찾는 주소 — 제목의 "상담"이라는 말로는 고르지 않는다 */
const ASK_FIRST = /무슨법률|업무명|서류가없어도|상담/;

function matchSituations(text: string): ConsultSituationId[] {
  return SITUATION_RULES.find(([pattern]) => pattern.test(text))?.[1].slice() ?? [];
}

/**
 * 글 주소와 큰제목 → 미리 골라 둘 상황(고객이 바꿀 수 있다).
 * 주소로 알 수 있으면 주소를, 영문 주소처럼 알 수 없으면 큰제목을 본다.
 */
export function suggestSituationsFromPath(
  pathname: string,
  heading = "",
): ConsultSituationId[] {
  const path = decodePath(pathname);
  const byPath = matchSituations(path);
  if (!byPath.length && ASK_FIRST.test(path)) return ["unknown-work"];
  if (byPath.length || !heading || MANY_TOPICS.test(path)) return byPath;
  return matchSituations(heading);
}

export function getSituationLabel(id: ConsultSituationId): string {
  return CONSULT_SITUATIONS.find((s) => s.id === id)?.label ?? id;
}

export function isConsultSituationId(value: string): value is ConsultSituationId {
  return CONSULT_SITUATIONS.some((s) => s.id === value);
}

export function getDocsForSituations(
  situationIds: ConsultSituationId[],
): ConsultDocOption[] {
  if (situationIds.length === 0) {
    return CONSULT_DOCS_BY_GROUP.general;
  }

  const groups = new Set(
    situationIds.map(
      (id) => CONSULT_SITUATIONS.find((s) => s.id === id)?.docGroup ?? "general",
    ),
  );

  const map = new Map<string, ConsultDocOption>();
  for (const group of groups) {
    for (const doc of CONSULT_DOCS_BY_GROUP[group]) {
      map.set(doc.id, doc);
    }
  }
  const none = map.get("none-ready");
  map.delete("none-ready");
  const list = [...map.values()];
  if (none) list.push(none);
  return list;
}
