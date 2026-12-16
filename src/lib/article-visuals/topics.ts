/**
 * 본문 중간 사진 문구 — 페이지 주제(무슨 업무인가)와 글의 목적(비용·기한·서류 등)으로 고른다.
 *
 * 예전에는 상속·부동산 같은 큰 분야마다 문구 몇 개를 두고 주소 해시로 골라서, 보수표 페이지에
 * "포기 3개월·취득세 6개월을 구분하세요" 같은 엉뚱한 문구가 붙었다(2026-12-01 정리).
 * 지금은 주제마다 그 주제의 어느 페이지에 붙어도 사실인 문장만 둔다. 기한·요건은 근거 조문을 주석으로 남긴다.
 * 맞는 주제를 못 찾으면 사무소 일반 문구(general)를 쓴다 — 특정 업무를 단정하는 문구는 쓰지 않는다.
 */

export type ArticleTopicKey =
  | "inheritance-renunciation"
  | "qualified-acceptance"
  | "renounce-or-qualified"
  | "inheritance-registration"
  | "inheritance"
  | "will"
  | "gift"
  | "mortgage-release"
  | "mortgage-setting"
  | "lease-order"
  | "jeonse-right"
  | "jeonse"
  | "preservation"
  | "demolition"
  | "building"
  | "ship"
  | "sale"
  | "corp-establishment"
  | "officer-change"
  | "head-office"
  | "nonprofit"
  | "nonprofit-change"
  | "corporate"
  | "rehabilitation"
  | "bankruptcy"
  | "payment-order"
  | "provisional"
  | "auction"
  | "public-sale"
  | "execution"
  | "deposit"
  | "rename"
  | "guardianship"
  | "special-agent"
  | "family-court"
  | "litigation"
  | "lecture"
  | "tax"
  | "remote"
  | "fee"
  | "select"
  | "consult"
  | "real-estate"
  | "registry"
  | "region"
  | "general";

export type ArticleIntentKey =
  | "cost"
  | "deadline"
  | "documents"
  | "penalty"
  | "compare"
  | "checklist"
  | "none";

type CostKind = "registry" | "court" | "service";

export type ArticleTopic = {
  key: ArticleTopicKey;
  /** 비용·서류 문구에 넣는 업무 이름 */
  noun: string;
  /** 페이지 위쪽(도입 뒤)에 놓는 문구 후보 */
  afterIntro: string[];
  /** 절차 앞에 놓는 문구 후보 */
  beforeProcedures: string[];
  /** 기한 글에서 쓸 사실 문장(없으면 일반 문구) */
  deadlineFact?: string;
  /** 과태료·가산세 글에서 쓸 문장 */
  penaltyFact?: string;
  /** 서류 글에서 쓸 문장 */
  documentsFact?: string;
  cost: CostKind;
  /** 사진 후보(asset-catalog id). 앞 슬롯 → 뒤 슬롯 순서로 돌려 쓴다 */
  photos: string[];
};

const REGISTRY_DOCS_FACT = "인감증명서 등은 발행일부터 3개월 안의 것을 씁니다"; // 부동산등기규칙 제62조

const T = (topic: ArticleTopic) => topic;

export const ARTICLE_TOPICS: Record<ArticleTopicKey, ArticleTopic> = {
  // 민법 제1019조 제1항(3개월), 제1026조(처분 시 단순승인 의제), 가사소송법(상속개시지 가정법원)
  "inheritance-renunciation": T({
    key: "inheritance-renunciation",
    noun: "상속포기",
    afterIntro: [
      "상속포기는 상속을 안 날부터 3개월 안에 신고합니다",
      "포기하면 다음 순위 상속인까지 함께 살핍니다",
    ],
    beforeProcedures: [
      "신고 전에 상속재산을 처분하면 포기가 어려워질 수 있습니다",
      "고인의 마지막 주소지 관할 가정법원에 신고합니다",
    ],
    deadlineFact: "상속포기는 상속을 안 날부터 3개월 안에 신고합니다",
    penaltyFact: "상속포기는 과태료보다 3개월 기한이 중요합니다",
    documentsFact: "가족관계 서류는 고인 기준으로 먼저 발급합니다",
    cost: "court",
    // 신고처는 부산가정법원이라 동부지원(지방법원) 사진은 신고처로 오해된다(2026-12-16) — 사무소 서류 작성 사진으로
    photos: ["renunciation-filing", "renunciation-decision", "office-seal-winter"],
  }),
  // 민법 제1028조(한정승인), 제1019조, 제1032조 이하(청산)
  "qualified-acceptance": T({
    key: "qualified-acceptance",
    noun: "한정승인",
    afterIntro: [
      "상속받은 재산의 한도에서 빚을 갚는 절차입니다",
      "재산 목록과 채무 목록부터 정리합니다",
    ],
    beforeProcedures: [
      "신고가 수리된 뒤에도 채권자 공고·청산이 이어집니다",
      "상속을 안 날부터 3개월 안에 가정법원에 신고합니다",
    ],
    deadlineFact: "상속을 안 날부터 3개월 안에 가정법원에 신고합니다",
    penaltyFact: "한정승인은 과태료보다 3개월 기한이 중요합니다",
    documentsFact: "재산 목록에 적을 자료부터 모읍니다",
    cost: "court",
    photos: ["renunciation-decision", "office-review-autumn", "office-seal-winter"],
  }),
  "renounce-or-qualified": T({
    key: "renounce-or-qualified",
    noun: "상속포기·한정승인",
    afterIntro: [
      "포기와 한정승인 중 무엇이 맞는지부터 가립니다",
      "재산과 채무 규모를 함께 확인합니다",
    ],
    beforeProcedures: [
      "두 절차 모두 상속을 안 날부터 3개월 안에 신고합니다",
      "신고 전에 상속재산을 처분하지 않도록 주의합니다",
    ],
    deadlineFact: "두 절차 모두 상속을 안 날부터 3개월 안에 신고합니다",
    documentsFact: "가족관계 서류는 고인 기준으로 먼저 발급합니다",
    cost: "court",
    photos: ["renunciation-filing", "renunciation-decision", "office-seal-winter"],
  }),
  // 지방세법 제20조 제1항: 상속 취득세는 상속개시일이 속한 달 말일부터 6개월(외국 주소 상속인 9개월)
  "inheritance-registration": T({
    key: "inheritance-registration",
    noun: "상속등기",
    afterIntro: [
      "상속인 전원과 부동산 현황부터 확인합니다",
      "협의분할로 할지 법정상속분으로 할지 먼저 정합니다",
    ],
    beforeProcedures: [
      "상속 취득세는 원칙적으로 6개월 안에 신고합니다",
      "고인 기준 가족관계 서류부터 차례로 모읍니다",
    ],
    deadlineFact: "상속 취득세는 원칙적으로 6개월 안에 신고합니다",
    penaltyFact: "취득세 신고 기한을 넘기면 가산세가 붙습니다",
    documentsFact: "고인 기준 가족관계 서류부터 차례로 모읍니다",
    cost: "registry",
    photos: ["inheritance-cert", "inheritance-application", "inheritance-cert-dongbu"],
  }),
  inheritance: T({
    key: "inheritance",
    noun: "상속",
    afterIntro: [
      "등기·포기·한정승인 중 무엇이 맞는지부터 가립니다",
      "재산과 채무를 함께 확인한 뒤 방향을 정합니다",
    ],
    beforeProcedures: [
      "포기·한정승인 3개월, 취득세 6개월 기한을 나눠 봅니다",
      "상속인이 누구인지 가족관계 서류로 먼저 확정합니다",
    ],
    deadlineFact: "포기·한정승인 3개월, 취득세 6개월 기한을 나눠 봅니다",
    documentsFact: "고인 기준 가족관계 서류부터 차례로 모읍니다",
    cost: "registry",
    photos: ["inheritance-application", "inheritance-cert-dongbu", "office-review-autumn"],
  }),
  // 민법 제1091조(검인)
  will: T({
    key: "will",
    noun: "유언",
    afterIntro: [
      "유언의 방식부터 확인합니다",
      "자필 유언장은 가정법원 검인을 거칩니다",
    ],
    beforeProcedures: [
      "유언 내용과 상속인 구성을 함께 봅니다",
      "검인 뒤 유언에 따른 등기를 준비합니다",
    ],
    cost: "court",
    photos: ["inheritance-application", "office-review-autumn"],
  }),
  // 지방세법 제20조 제1항: 무상취득(상속 제외)은 취득일이 속한 달 말일부터 3개월
  // 부동산등기특별조치법 제3조(계약서 검인), 제2조(효력 발생일부터 60일)
  gift: T({
    key: "gift",
    noun: "증여등기",
    afterIntro: [
      "증여계약서 검인부터 준비합니다",
      "증여하는 분과 받는 분의 서류를 나눠 챙깁니다",
    ],
    beforeProcedures: [
      "증여 취득세는 취득한 달 말일부터 3개월 안에 신고합니다",
      "증여세와 취득세는 신고하는 곳이 다릅니다",
    ],
    deadlineFact: "증여 취득세는 취득한 달 말일부터 3개월 안에 신고합니다",
    penaltyFact: "등기와 취득세 기한을 넘기면 과태료·가산세가 붙을 수 있습니다",
    documentsFact: "증여하는 분과 받는 분의 서류를 나눠 챙깁니다",
    cost: "registry",
    photos: ["gift-cert", "gift-application", "tax-acquisition-desk"],
  }),
  "mortgage-release": T({
    key: "mortgage-release",
    noun: "근저당 말소",
    afterIntro: [
      "대출을 갚아도 등기부의 근저당은 그대로 남습니다",
      "은행의 해지 서류로 말소등기를 신청합니다",
    ],
    beforeProcedures: [
      "등록면허세를 낸 뒤 말소등기를 접수합니다",
      "말소 뒤 등기부에서 삭제됐는지 확인합니다",
    ],
    deadlineFact: "상환 뒤에는 말소등기까지 마쳐야 정리가 끝납니다",
    documentsFact: "해지증서와 등기필정보는 은행에서 받습니다",
    cost: "registry",
    photos: ["mortgage-release", "registry-counter", "registry-bureau-steps"],
  }),
  "mortgage-setting": T({
    key: "mortgage-setting",
    noun: "근저당 설정",
    afterIntro: [
      "채권최고액과 채무자 표시를 먼저 확인합니다",
      "대출 실행일에 맞춰 설정 서류를 준비합니다",
    ],
    beforeProcedures: [
      "설정등기에는 등록면허세와 국민주택채권이 따릅니다",
      "소유자 인감증명서와 등기필정보가 필요합니다",
    ],
    documentsFact: "소유자 인감증명서와 등기필정보가 필요합니다",
    cost: "registry",
    photos: ["mortgage-application", "registry-counter", "registry-bureau-lobby"],
  }),
  // 주택임대차보호법 제3조의3(임차주택 소재지 관할 법원, 등기 후 대항력·우선변제권 유지)
  "lease-order": T({
    key: "lease-order",
    noun: "임차권등기명령",
    afterIntro: [
      "이사 뒤에도 대항력과 우선변제권을 지키는 절차입니다",
      "임대차계약서와 전입·확정일자부터 확인합니다",
    ],
    beforeProcedures: [
      "등기부에 임차권이 기재된 것을 확인한 뒤 이사합니다",
      "임차주택 소재지 관할 법원에 신청합니다",
    ],
    documentsFact: "임대차계약서와 주민등록초본을 먼저 준비합니다",
    cost: "court",
    photos: ["lease-order-form", "court-main", "court-execution-desk"],
  }),
  "jeonse-right": T({
    key: "jeonse-right",
    noun: "전세권 등기",
    afterIntro: [
      "전세권 설정은 소유자와 함께 신청합니다",
      "전세금과 존속기간을 계약서와 맞춥니다",
    ],
    beforeProcedures: [
      "설정 전에 등기부의 선순위 권리를 확인합니다",
      "등기부에 기재되어야 전세권이 생깁니다",
    ],
    documentsFact: "소유자 인감증명서와 등기필정보가 필요합니다",
    cost: "registry",
    photos: ["registry-counter", "registry-bureau-lobby", "office-seal-winter"],
  }),
  jeonse: T({
    key: "jeonse",
    noun: "전세 보증금",
    afterIntro: [
      "계약 전에 등기부의 선순위 권리를 확인합니다",
      "전입신고와 확정일자로 보증금을 지킵니다",
    ],
    beforeProcedures: [
      "보증금과 앞선 근저당 금액을 함께 비교합니다",
      "계약서 특약과 등기부 내용을 맞춰 봅니다",
    ],
    cost: "service",
    photos: ["lease-order-form", "registry-counter", "office-review-autumn"],
  }),
  preservation: T({
    key: "preservation",
    noun: "소유권보존등기",
    afterIntro: [
      "사용승인 뒤 건축물대장이 생겨야 신청할 수 있습니다",
      "건축물대장과 도면 내용을 먼저 맞춰 봅니다",
    ],
    beforeProcedures: [
      "보존등기 전에 취득세를 신고·납부합니다",
      "대장에 소유자로 오른 분이 보존등기를 신청합니다",
    ],
    documentsFact: "건축물대장과 사용승인 서류부터 확인합니다",
    cost: "registry",
    photos: ["registry-bureau-steps", "tax-acquisition-desk", "registry-counter"],
  }),
  // 부동산등기법 제43조 제1항: 건물이 멸실된 날부터 1개월 이내 신청
  demolition: T({
    key: "demolition",
    noun: "멸실등기",
    afterIntro: [
      "건물이 없어진 날부터 1개월 안에 신청합니다",
      "철거한 뒤에도 등기부는 따로 정리해야 합니다",
    ],
    beforeProcedures: [
      "건축물대장 말소 여부부터 확인합니다",
      "멸실등기를 마쳐야 등기부에서 건물이 지워집니다",
    ],
    deadlineFact: "건물이 없어진 날부터 1개월 안에 신청합니다",
    penaltyFact: "멸실등기는 1개월 기한부터 확인합니다",
    documentsFact: "건축물대장 말소 사실부터 확인합니다",
    cost: "registry",
    photos: ["building-demolition", "registry-bureau-steps"],
  }),
  building: T({
    key: "building",
    noun: "건물·토지 등기",
    afterIntro: [
      "건축물대장과 등기부 내용이 같은지 확인합니다",
      "대장과 등기부가 다르면 대장부터 바로잡습니다",
    ],
    beforeProcedures: [
      "표시 변경은 대장을 정리한 뒤 등기합니다",
      "관할 등기소와 필요한 공부 서류를 먼저 확인합니다",
    ],
    documentsFact: "토지·건축물대장과 등기부를 함께 뗍니다",
    cost: "registry",
    photos: ["registry-bureau-steps", "registry-counter", "building-demolition"],
  }),
  // 선박등기법 제2조(총톤수 20톤 이상), 제4조(선적항 관할 등기소)
  ship: T({
    key: "ship",
    noun: "선박등기",
    afterIntro: [
      "총톤수 20톤 이상 선박은 등기 대상입니다",
      "선적항을 관할하는 등기소에 신청합니다",
    ],
    beforeProcedures: [
      "선박 원부와 등기부 내용을 함께 확인합니다",
      "등기 원인에 따라 필요한 서류가 달라집니다",
    ],
    cost: "registry",
    photos: ["ship-application", "registry-counter"],
  }),
  // 부동산등기특별조치법 제2조: 잔금(반대급부 이행) 완료일부터 60일 안에 등기 신청
  sale: T({
    key: "sale",
    noun: "매매 소유권이전",
    afterIntro: [
      "잔금일에 맞춰 등기 서류를 준비합니다",
      "등기부의 근저당·가압류부터 확인합니다",
    ],
    beforeProcedures: [
      "취득세를 신고·납부한 뒤 등기를 신청합니다",
      "잔금일부터 60일 안에 등기를 신청해야 합니다",
    ],
    deadlineFact: "잔금일부터 60일 안에 등기를 신청해야 합니다",
    penaltyFact: "잔금 후 60일을 넘기면 과태료가 나올 수 있습니다",
    documentsFact: "매도인과 매수인의 서류를 나눠 챙깁니다",
    cost: "registry",
    photos: ["sale-cert", "tax-acquisition-desk", "registry-bureau-lobby"],
  }),
  // 상법 제172조(설립등기로 성립)
  "corp-establishment": T({
    key: "corp-establishment",
    noun: "법인설립",
    afterIntro: [
      "상호·사업목적·본점 주소부터 정합니다",
      "출자자와 임원 구성을 먼저 정리합니다",
    ],
    beforeProcedures: [
      "출자를 마친 뒤 설립등기를 신청합니다",
      "설립등기를 마쳐야 법인이 성립합니다",
    ],
    documentsFact: "정관과 출자자·임원 서류부터 준비합니다",
    cost: "registry",
    photos: ["corp-establishment", "office-desk-autumn", "registry-bureau-steps"],
  }),
  // 상법 제317조 제4항·제183조(변경일부터 2주), 제635조(과태료)
  "officer-change": T({
    key: "officer-change",
    noun: "임원변경등기",
    afterIntro: [
      "변경일부터 2주 안에 등기해야 합니다",
      "등기부의 임기 만료일부터 확인합니다",
    ],
    beforeProcedures: [
      "취임승낙서와 의사록 날짜를 맞춥니다",
      "기한을 넘기면 과태료가 나올 수 있습니다",
    ],
    deadlineFact: "변경일부터 2주 안에 등기해야 합니다",
    penaltyFact: "등기 기한을 넘기면 과태료가 나올 수 있습니다",
    documentsFact: "의사록과 취임승낙서 날짜를 맞춥니다",
    cost: "registry",
    photos: ["corp-change", "office-desk-autumn", "registry-bureau-steps"],
  }),
  // 상법 제182조(구 본점 2주·신 본점 3주), 지방세법(과밀억제권역 중과)
  "head-office": T({
    key: "head-office",
    noun: "본점이전등기",
    afterIntro: [
      "이전 후 구 본점 2주, 신 본점 3주 안에 등기합니다",
      "관할 등기소가 바뀌는지부터 확인합니다",
    ],
    beforeProcedures: [
      "이사회나 주주총회 결의가 먼저입니다",
      "과밀억제권역으로 옮기면 등록면허세가 달라질 수 있습니다",
    ],
    deadlineFact: "이전 후 구 본점 2주, 신 본점 3주 안에 등기합니다",
    penaltyFact: "등기 기한을 넘기면 과태료가 나올 수 있습니다",
    documentsFact: "이전 결의 서류와 새 본점 주소를 확인합니다",
    cost: "registry",
    photos: ["corp-head-office", "office-nameplate-winter", "registry-bureau-steps"],
  }),
  nonprofit: T({
    key: "nonprofit",
    noun: "비영리법인·조합 등기",
    afterIntro: [
      "설립 근거 법률과 허가·인가·신고 여부부터 확인합니다",
      "정관과 임원 구성을 먼저 정리합니다",
    ],
    beforeProcedures: [
      "허가·인가·신고를 마친 뒤 설립등기를 신청합니다",
      "주무관청 서류와 등기 서류를 함께 맞춥니다",
    ],
    documentsFact: "허가·인가 서류와 정관을 먼저 준비합니다",
    cost: "registry",
    photos: ["corp-establishment", "office-desk-autumn", "registry-bureau-steps"],
  }),
  // 민법 제52조(비영리법인 변경등기 3주) 등 — 법인 종류마다 근거 법률과 기한이 달라 기한 숫자를 쓰지 않는다
  "nonprofit-change": T({
    key: "nonprofit-change",
    noun: "비영리법인 등기",
    afterIntro: [
      "주무관청 허가·승인이 필요한지부터 확인합니다",
      "정관에 정한 절차를 먼저 확인합니다",
    ],
    beforeProcedures: [
      "결의·승인 서류와 등기할 내용을 맞춥니다",
      "법인 종류마다 등기 기한과 서류가 다릅니다",
    ],
    deadlineFact: "법인 종류마다 등기 기한이 다릅니다",
    penaltyFact: "법인 종류마다 등기 기한이 달라 먼저 확인합니다",
    documentsFact: "결의·승인 서류와 정관부터 확인합니다",
    cost: "registry",
    photos: ["corp-change", "office-desk-autumn", "registry-bureau-steps"],
  }),
  corporate: T({
    key: "corporate",
    noun: "법인등기",
    afterIntro: [
      "정관과 법인 등기부를 함께 확인합니다",
      "무엇이 바뀌었는지부터 목록으로 정리합니다",
    ],
    beforeProcedures: [
      "변경등기는 원칙적으로 변경일부터 2주 안에 합니다",
      "결의 서류와 등기할 내용을 맞춥니다",
    ],
    deadlineFact: "변경등기는 원칙적으로 변경일부터 2주 안에 합니다",
    penaltyFact: "등기 기한을 넘기면 과태료가 나올 수 있습니다",
    documentsFact: "정관과 의사록, 법인 등기부부터 확인합니다",
    cost: "registry",
    photos: ["corp-change", "corp-establishment", "office-desk-autumn"],
  }),
  // 채무자회생법 제611조 제5항(변제기간 3년 원칙)
  rehabilitation: T({
    key: "rehabilitation",
    noun: "개인회생",
    afterIntro: [
      "소득과 채무, 재산을 함께 검토합니다",
      "매달 갚을 수 있는 금액부터 계산합니다",
    ],
    beforeProcedures: [
      "변제기간은 원칙적으로 3년입니다",
      "인가된 변제계획에 따라 갚아 나갑니다",
    ],
    deadlineFact: "변제기간은 원칙적으로 3년입니다",
    documentsFact: "소득·채무·재산 자료를 나눠 준비합니다",
    cost: "court",
    photos: ["rehab-filing", "office-books", "court-main"],
  }),
  // 채무자회생법 제556조 제3항(파산 신청 시 면책 신청 간주), 제566조(비면책채권)
  bankruptcy: T({
    key: "bankruptcy",
    noun: "개인파산",
    afterIntro: [
      "갚을 능력이 있는지 소득과 재산으로 판단합니다",
      "파산과 면책을 함께 신청하는 경우가 많습니다",
    ],
    beforeProcedures: [
      "면책을 받아도 면책되지 않는 채권이 있습니다",
      "재산 처분·이체 이력을 미리 정리합니다",
    ],
    documentsFact: "소득·채무·재산 자료를 나눠 준비합니다",
    cost: "court",
    photos: ["rehab-filing", "office-books", "court-building"],
  }),
  // 민사소송법 제470조(송달 후 2주 이의신청), 제474조(확정 시 확정판결과 같은 효력)
  "payment-order": T({
    key: "payment-order",
    noun: "지급명령",
    afterIntro: [
      "차용증·이체내역 같은 증빙부터 정리합니다",
      "상대방 주소를 알아야 진행할 수 있습니다",
    ],
    beforeProcedures: [
      "상대방이 2주 안에 이의하면 소송으로 넘어갑니다",
      "확정되면 판결처럼 강제집행을 할 수 있습니다",
    ],
    deadlineFact: "상대방이 송달받고 2주 안에 이의할 수 있습니다",
    documentsFact: "차용증·이체내역 같은 증빙부터 정리합니다",
    cost: "court",
    photos: ["court-main", "execution-order", "office-books"],
  }),
  provisional: T({
    key: "provisional",
    noun: "가압류·가처분",
    afterIntro: [
      "본안 전에 상대방 재산을 묶어 두는 절차입니다",
      "보전할 권리와 대상 재산부터 정리합니다",
    ],
    beforeProcedures: [
      "법원이 정한 담보를 제공해야 결정이 나옵니다",
      "부동산 가압류는 결정 뒤 법원이 등기를 촉탁합니다",
    ],
    documentsFact: "대상 재산의 등기부와 채권 증빙을 준비합니다",
    cost: "court",
    photos: ["court-execution-desk", "execution-order", "court-building"],
  }),
  auction: T({
    key: "auction",
    noun: "경매",
    afterIntro: [
      "매각물건명세서와 등기부를 함께 확인합니다",
      "배당요구 종기와 권리 순위를 먼저 봅니다",
    ],
    beforeProcedures: [
      "매각대금을 낸 뒤 법원이 소유권이전등기를 촉탁합니다",
      "입찰 전에 인수되는 권리가 있는지 확인합니다",
    ],
    cost: "court",
    photos: ["court-auction-room", "court-execution-desk", "court-seobu"],
  }),
  // 공매(캠코 온비드)는 법원 경매와 기관·서류가 다르다 — '낙찰' 글자 때문에 경매 문구·법원 사진이 붙던 문제(2026-12-06)
  "public-sale": T({
    key: "public-sale",
    noun: "공매 낙찰 등기",
    afterIntro: [
      "공매는 법원이 아니라 공매기관에 서류를 냅니다",
      "매각결정통지서와 대금 납부 영수증부터 챙깁니다",
    ],
    beforeProcedures: [
      "대금을 다 내면 공매기관이 소유권이전등기를 촉탁합니다",
      "취득세를 낸 영수증을 공매기관 제출 서류에 함께 넣습니다",
    ],
    deadlineFact: "취득세는 대금 완납일부터 60일 안에 신고·납부합니다",
    documentsFact: "매각결정통지서·대금 완납 영수증·취득세 영수증을 준비합니다",
    cost: "registry",
    photos: ["tax-acquisition-desk", "registry-bureau-lobby", "sale-cert"],
  }),
  execution: T({
    key: "execution",
    noun: "강제집행",
    afterIntro: [
      "판결 같은 집행권원이 있어야 강제집행을 합니다",
      "압류할 재산과 관할 법원을 함께 정리합니다",
    ],
    beforeProcedures: [
      "송달증명·확정증명을 함께 준비합니다",
      "채무자 재산을 모르면 재산명시·재산조회를 먼저 검토합니다",
    ],
    cost: "court",
    photos: ["execution-order", "court-execution-desk", "court-building"],
  }),
  deposit: T({
    key: "deposit",
    noun: "공탁",
    afterIntro: [
      "공탁 원인과 관할 공탁소부터 확인합니다",
      "출급과 회수는 청구할 수 있는 사람이 다릅니다",
    ],
    beforeProcedures: [
      "공탁서는 회수·출급 때까지 잘 보관합니다",
      "공탁금을 찾을 때는 청구서와 증명 서류가 필요합니다",
    ],
    documentsFact: "공탁 원인을 보여 주는 서류부터 준비합니다",
    cost: "court",
    photos: ["court-deposit-desk", "deposit-claim", "court-building"],
  }),
  // 가족관계등록법 제99조(허가 후 1개월 안에 신고)
  rename: T({
    key: "rename",
    noun: "개명",
    afterIntro: [
      "가정법원 허가를 받은 뒤 개명 신고를 합니다",
      "개명 사유를 뒷받침할 자료를 준비합니다",
    ],
    beforeProcedures: [
      "허가 뒤 1개월 안에 개명 신고를 합니다",
      "신고 뒤에는 각종 명의 변경이 이어집니다",
    ],
    deadlineFact: "허가 뒤 1개월 안에 개명 신고를 합니다",
    cost: "court",
    photos: ["rename-decision", "office-review-autumn"],
  }),
  guardianship: T({
    key: "guardianship",
    noun: "성년후견",
    afterIntro: [
      "성년·한정·특정후견 중 무엇이 맞는지부터 정합니다",
      "본인의 상태를 보여 줄 진단 자료가 필요합니다",
    ],
    beforeProcedures: [
      "가정법원 심판으로 후견인이 정해집니다",
      "후견인이 할 수 있는 일의 범위를 함께 정합니다",
    ],
    cost: "court",
    photos: ["special-agent-decision", "office-review-autumn"],
  }),
  // 민법 제921조
  "special-agent": T({
    key: "special-agent",
    noun: "특별대리인",
    afterIntro: [
      "부모와 미성년 자녀의 이해가 충돌할 때 필요합니다",
      "상속재산 협의에 미성년자가 있는지 먼저 봅니다",
    ],
    beforeProcedures: [
      "가정법원에 특별대리인 선임을 청구합니다",
      "선임 심판을 받은 뒤 협의서와 등기를 진행합니다",
    ],
    cost: "court",
    photos: ["special-agent-decision", "inheritance-application"],
  }),
  // 부재자재산관리인·실종선고·가족관계등록부 정정 등 — 모두 가정법원 심판(허가) 뒤 신고·등기가 이어진다
  "family-court": T({
    key: "family-court",
    noun: "가정법원 절차",
    afterIntro: [
      "가정법원에 낼 청구 사유와 자료부터 정리합니다",
      "가족관계 서류로 관계를 먼저 확인합니다",
    ],
    beforeProcedures: [
      "가정법원 결정 뒤 신고·등기 같은 후속 절차가 이어집니다",
      "청구할 수 있는 사람인지 먼저 확인합니다",
    ],
    cost: "court",
    photos: ["special-agent-decision", "rename-decision", "office-review-autumn"],
  }),
  litigation: T({
    key: "litigation",
    noun: "민사 절차",
    afterIntro: [
      "청구 원인과 증거부터 정리합니다",
      "관할 법원과 청구 금액을 함께 확인합니다",
    ],
    beforeProcedures: [
      "법원에 낼 서류를 사건 흐름에 맞춰 준비합니다",
      "상대방 주소와 연락 기록을 미리 정리합니다",
    ],
    cost: "court",
    photos: ["court-building", "office-books", "court-main"],
  }),
  lecture: T({
    key: "lecture",
    noun: "강의",
    afterIntro: [
      "실제 상담 사례를 바탕으로 강의합니다",
      "기관 일정과 대상에 맞춰 주제를 정합니다",
    ],
    beforeProcedures: [
      "대상과 시간에 맞춰 구성을 잡습니다",
      "전세·등기·상속 같은 생활법률을 다룹니다",
    ],
    cost: "service",
    photos: ["lectureCitizenLib", "lectureYouthJeonse"],
  }),
  // 지방세법: 취득세는 취득일부터 60일(상속 6개월, 무상 3개월) 안에 신고, 등록면허세는 등기 전 신고·납부
  tax: T({
    key: "tax",
    noun: "등기 관련 세금",
    afterIntro: [
      "취득세·등록면허세는 등기 전에 신고·납부합니다",
      "세금은 부동산 소재지 시·군·구청에 신고합니다",
    ],
    beforeProcedures: [
      "납부 영수증을 등기 신청서에 함께 냅니다",
      "세금과 법무사 보수는 따로 계산합니다",
    ],
    deadlineFact: "취득 원인마다 신고 기한이 다릅니다",
    penaltyFact: "신고 기한을 넘기면 가산세가 붙습니다",
    cost: "registry",
    photos: ["tax-acquisition-desk", "tax-registration-desk", "registry-fee-banner"],
  }),
  remote: T({
    key: "remote",
    noun: "비대면 진행",
    afterIntro: [
      "서류를 사진으로 먼저 보내 확인할 수 있습니다",
      "방문하지 않아도 진행 순서를 안내받을 수 있습니다",
    ],
    beforeProcedures: [
      "원본이 필요한 서류는 우편으로 받아 접수합니다",
      "진행 상황은 전화·카카오톡으로 알려 드립니다",
    ],
    cost: "registry",
    photos: ["mail-originals", "office-desk-autumn", "office-seal-winter"],
  }),
  fee: T({
    key: "fee",
    noun: "법무사 비용",
    afterIntro: [
      "법무사 보수와 세금·공과금은 따로 봅니다",
      "포함되는 업무와 별도 항목부터 확인합니다",
    ],
    beforeProcedures: [
      "등기신청수수료 같은 공과금은 보수와 별개입니다",
      "협회 보수 기준표는 참고 기준입니다",
    ],
    cost: "registry",
    photos: ["registry-fee-banner", "tax-acquisition-desk", "registry-seobu-fee"],
  }),
  select: T({
    key: "select",
    noun: "법무사 선택",
    afterIntro: [
      "담당 법무사가 누구인지 먼저 확인하세요",
      "비용은 보수와 공과금을 나눠 비교하세요",
    ],
    beforeProcedures: [
      "상담에서 맡는 업무 범위를 먼저 확인하세요",
      "진행 상황을 누가 알려 주는지 확인하세요",
    ],
    cost: "registry",
    photos: ["office-nameplate-winter", "office-logo-summer", "office-review-autumn"],
  }),
  consult: T({
    key: "consult",
    noun: "상담",
    afterIntro: [
      "업무 이름을 몰라도 상황부터 말씀해 주세요",
      "가지고 계신 서류만으로도 상담을 시작합니다",
    ],
    beforeProcedures: [
      "전화·카카오톡으로 먼저 상담할 수 있습니다",
      "방문 상담은 예약 후 이용해 주세요",
    ],
    cost: "service",
    photos: ["office-desk-autumn", "office-logo-summer", "office-seal-winter"],
  }),
  "real-estate": T({
    key: "real-estate",
    noun: "부동산등기",
    afterIntro: [
      "등기부와 계약 내용을 함께 확인합니다",
      "등기 원인부터 정확히 나눕니다",
    ],
    beforeProcedures: [
      REGISTRY_DOCS_FACT,
      "관할 등기소와 세금 신고 일정을 함께 맞춥니다",
    ],
    documentsFact: REGISTRY_DOCS_FACT,
    deadlineFact: "접수 뒤 처리 기간은 등기소 사정에 따라 달라집니다",
    penaltyFact: "계약 원인 등기는 60일 기한을 넘기지 않게 봅니다",
    cost: "registry",
    photos: ["registry-bureau-lobby", "sale-cert", "registry-counter"],
  }),
  registry: T({
    key: "registry",
    noun: "등기",
    afterIntro: [
      "등기 원인 서류와 등기부부터 확인합니다",
      "관할 등기소를 먼저 확인합니다",
    ],
    beforeProcedures: [
      REGISTRY_DOCS_FACT,
      "접수 뒤 보정 요청이 오면 바로 대응합니다",
    ],
    documentsFact: REGISTRY_DOCS_FACT,
    deadlineFact: "접수 뒤 처리 기간은 등기소 사정에 따라 달라집니다",
    cost: "registry",
    photos: ["registry-bureau-steps", "registry-counter", "registry-bureau-lobby"],
  }),
  region: T({
    key: "region",
    noun: "법무사 업무",
    afterIntro: [
      "업무에 따라 관할 등기소와 법원이 달라집니다",
      "사건 관할과 기한부터 확인합니다",
    ],
    beforeProcedures: [
      "등기는 등기소, 상속포기·회생은 법원에서 진행합니다",
      "가까운 곳보다 관할이 맞는 곳에 접수합니다",
    ],
    cost: "registry",
    photos: ["registry-bureau-steps", "court-dongbu", "court-seobu"],
  }),
  general: T({
    key: "general",
    noun: "법무사 업무",
    afterIntro: [
      "필요한 절차부터 가려 안내합니다",
      "담당 법무사가 서류를 직접 확인합니다",
    ],
    beforeProcedures: [
      "기한이 있는 일부터 먼저 챙깁니다",
      "진행 상황은 그때그때 알려 드립니다",
    ],
    cost: "registry",
    photos: ["office-review-autumn", "office-desk-autumn", "office-books"],
  }),
};

/** 앞에서부터 처음 맞는 주제. 구체적인 업무가 넓은 분야보다 먼저 온다 */
const TOPIC_RULES: [RegExp, ArticleTopicKey][] = [
  [/강의|특강|출강|강사|법률교육|lecture/i, "lecture"],
  [/상속포기.*한정승인|한정승인.*상속포기|renunciation-vs-qualified/i, "renounce-or-qualified"],
  [/한정승인|qualified-acceptance/i, "qualified-acceptance"],
  [/상속포기|상속재산포기|inheritance-renunciation|renunciation/i, "inheritance-renunciation"],
  [/특별대리인|special-agent/i, "special-agent"],
  [/부재자|실종선고|가족관계등록|등록부정정/, "family-court"],
  [/후견|guardian/i, "guardianship"],
  [/개명|rename/i, "rename"],
  [/유언|유증|(^|\/)will/i, "will"],
  [/선박|(^|\/)ship/i, "ship"],
  [/멸실|철거|demolition/i, "demolition"],
  [/보존등기|신축건물|준공|사용승인|건축주|preservation/i, "preservation"],
  [/임차권|보증금반환|lease-order|jeonse-deposit/i, "lease-order"],
  [/전세권/, "jeonse-right"],
  [/근저당.*(말소|해지)|(말소|해지).*근저당|mortgage-(release|cancel)/i, "mortgage-release"],
  [/근저당|담보대출|잔금대출|중도금대출|mortgage/i, "mortgage-setting"],
  [/(사단법인|재단법인|비영리|공익법인|학교법인|의료법인|사회복지법인|협동조합|조합).*(변경|이전|해산|청산|임원)/, "nonprofit-change"],
  [/설립·임원|임원·본점/, "corporate"],
  [/본점이전|본점 이전|head-office/i, "head-office"],
  [/임원|대표이사|대표변경|이사변경|감사변경|중임|director/i, "officer-change"],
  [/사단법인|재단법인|비영리|협동조합|조합설립|공익법인|학교법인|의료법인|사회복지법인|단체법인|협회|주무관청|nonprofit/i, "nonprofit"],
  [/법인설립|설립등기|회사설립|company-establishment/i, "corp-establishment"],
  [/비법인사단/, "real-estate"],
  [/법인|회사|정관(?!읍|신도시|산업|농공|법무사)|유상증자|증자|감자|목적변경|상호변경|해산|청산|의사록|주주|지점|출자전환|가수금|corporate/i, "corporate"],
  [/개인파산|파산신청|면책신청/, "bankruptcy"],
  [/개인회생|회생|rehabilitation/i, "rehabilitation"],
  [/파산|면책|bankruptcy/i, "bankruptcy"],
  [/공탁|deposit/i, "deposit"],
  [/재산명시|채무불이행자|채권회수|채무자재산|채권추심|debt-collection/i, "execution"],
  [/(상속|부모|사망|고인|돌아가신).*빚|빚.*상속/, "inheritance"],
  [/빚|보증채무/, "rehabilitation"],
  [/공매|온비드|public-sale/i, "public-sale"],
  [/경매|입찰|낙찰|배당|매각|auction/i, "auction"],
  [/가압류|가처분|provisional/i, "provisional"],
  [/강제집행|압류|추심|execution/i, "execution"],
  [/지급명령|대여금|공사대금|물품대금|미수금|payment-order/i, "payment-order"],
  [/소송|소장|판결|손해배상|부당이득|내용증명|민사|계약금|중고거래|lawsuit/i, "litigation"],
  [/매매·증여|매매, 증여/, "real-estate"],
  [/공공기관|공기업|public-agency/i, "registry"],
  [/증여|gift/i, "gift"],
  [/취득세|등록면허세|국민주택채권|지방세/, "tax"],
  [/상속등기|상속 등기|inheritance-registration/i, "inheritance-registration"],
  [/상속|사망|부모님|유류분|단순승인|숙려기간|고인|장례|inheritance/i, "inheritance"],
  [/전세|임대차|보증금|확정일자|jeonse/i, "jeonse"],
  [/매매|소유권이전|잔금|분양|입주|ownership/i, "sale"],
  [/건물|건축물|토지|분필|합필|표시변경|대지권|building/i, "building"],
  [/부동산|아파트|빌라|오피스텔|상가|재개발|재건축|real-estate/i, "real-estate"],
];

/** 주제와 상관없이 글의 성격이 분명한 페이지 */
const STANDALONE_RULES: [RegExp, ArticleTopicKey][] = [
  [/보수표|법무사보수|법무사비용|법무사수임료|수임료|보수기준|비용먼저/, "fee"],
  [/추천|잘하는|후기|고르는|고르기|고를|선택|법무사비교|selection/i, "select"],
  [/비대면|원격|방문없이|방문 없이|타지역|전국|우편|remote/i, "remote"],
  [/상담|문의|contact|consult/i, "consult"],
];

const INTENT_RULES: [RegExp, ArticleIntentKey][] = [
  [/과태료|가산세|늦으면|지연/, "penalty"],
  [/얼마나\s?걸|걸리나요|기간|(?<!포)기한|언제|며칠|소요|deadline|period|duration/i, "deadline"],
  [/비용|보수(?!동)|수수료|수임료|견적|가격|얼마|cost|fee/i, "cost"],
  [/서류|준비물|구비|documents/i, "documents"],
  [/차이|비교|vs|difference/i, "compare"],
  [/실수|체크리스트|자가진단|주의|checklist|mistake/i, "checklist"],
];

const REGION_RE =
  /(구|군|동|역|읍|면)(법무사|상속등기|부동산등기|법인등기)$|부산법무사$|업무사례\/[^/]*법무사(업무)?$|법무사$/;

export type ArticleTopicMatch = {
  topic: ArticleTopic;
  intent: ArticleIntentKey;
};

function safeDecode(path: string): string {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}

/**
 * 주소·제목·업무 슬러그로 주제와 글의 목적을 고른다.
 * 주소에 업무 이름이 들어 있으면 주소를 먼저 본다(제목은 영문 주소 페이지를 위해 함께 본다).
 */
export function classifyArticleTopic(input: {
  path: string;
  title?: string;
  serviceSlug?: string;
}): ArticleTopicMatch {
  // '법인-설립-처음'처럼 하이픈으로 끊긴 주소도 '법인설립'으로 맞춘다
  const path = safeDecode(input.path).replace(/[-_\s]/g, "");
  const title = input.title ?? "";
  const service = input.serviceSlug ?? "";
  const text = `${path} ${title}`;
  // 글의 목적은 주소로 판단한다(제목의 '서류를 확인' 같은 표현에 끌려가지 않게). 영문 주소만 제목을 본다.
  const koreanPath = /[가-힣]/.test(path);
  const intent =
    INTENT_RULES.find(([re]) => re.test(koreanPath ? path : title))?.[1] ?? "none";

  // 보수표·법무사 비용처럼 특정 업무가 아니라 비용 자체를 다루는 글
  const standalone = STANDALONE_RULES.find(([re]) => re.test(path))?.[1];
  // 영문 주소(블로그·FAQ)는 주소 단어가 넓어서(corporate 등) 제목을 먼저 본다
  const titleFirst = !koreanPath ? TOPIC_RULES.find(([re]) => re.test(title))?.[1] : undefined;
  const pathTopic = titleFirst ?? TOPIC_RULES.find(([re]) => re.test(path))?.[1];
  if (standalone === "fee" || (!koreanPath && /수임료|법무사 (보수|비용)/.test(title))) {
    return { topic: ARTICLE_TOPICS.fee, intent: "cost" };
  }
  if (pathTopic) return { topic: ARTICLE_TOPICS[pathTopic], intent };
  if (standalone) return { topic: ARTICLE_TOPICS[standalone], intent };
  if (REGION_RE.test(path)) return { topic: ARTICLE_TOPICS.region, intent };
  if (koreanPath && /등기/.test(path)) return { topic: ARTICLE_TOPICS.registry, intent };
  const titleTopic =
    TOPIC_RULES.find(([re]) => re.test(title))?.[1] ??
    STANDALONE_RULES.find(([re]) => re.test(title))?.[1];
  if (titleTopic) return { topic: ARTICLE_TOPICS[titleTopic], intent };
  const serviceTopic = TOPIC_RULES.find(([re]) => re.test(service))?.[1];
  if (serviceTopic) return { topic: ARTICLE_TOPICS[serviceTopic], intent };
  if (/등기/.test(text)) return { topic: ARTICLE_TOPICS.registry, intent };
  return { topic: ARTICLE_TOPICS.general, intent };
}

const COST_SPLIT: Record<CostKind, string> = {
  registry: "보수와 세금·공과금을 나눠 봅니다",
  court: "보수와 법원 비용을 나눠 봅니다",
  service: "포함 범위와 별도 비용을 먼저 나눕니다",
};

/**
 * 슬롯별 문구. 글의 목적이 분명하면 첫 문구를 목적에 맞춘다(비용 글에 기한 문구가 오지 않게).
 * seed는 같은 주제 안에서 페이지마다 다른 문장을 고르는 데만 쓴다.
 */
export function articleOverlayTexts(match: ArticleTopicMatch, seed: number): {
  afterIntro: string;
  beforeProcedures: string;
} {
  const { intent } = match;
  // 특정 업무가 아닌 페이지의 비용 글은 '법무사 비용' 문구를 쓴다
  const generic = ["general", "region", "select", "consult"].includes(match.topic.key);
  const topic = generic && intent === "cost" ? ARTICLE_TOPICS.fee : match.topic;
  const pick = (list: string[], salt: number) => list[(seed + salt) % list.length]!;
  let first = pick(topic.afterIntro, 0);
  let second = pick(topic.beforeProcedures, 1);

  if (intent === "cost" && topic.key !== "fee") {
    first = `${topic.noun} 비용, ${COST_SPLIT[topic.cost]}`;
    // 두 번째는 그 업무의 사실 문장 — '확정 금액은 서류를 본 뒤' 류는 본문 비용 상자와 뜻이 겹쳤다
  } else if (intent === "deadline") {
    first = topic.deadlineFact ?? (generic ? "기한이 있는 일정부터 확인합니다" : `${topic.noun}, 기한이 있는 일정부터 확인합니다`);
  } else if (intent === "penalty") {
    first = topic.penaltyFact ?? "기한을 넘겼다면 지금 상태부터 확인합니다";
  } else if (intent === "documents") {
    first = topic.documentsFact ?? (generic ? "서류는 발급처별로 나눠 준비합니다" : `${topic.noun} 서류는 발급처별로 나눠 준비합니다`);
  } else if (intent === "compare") {
    first = generic ? "무엇이 다른지부터 구분합니다" : `${topic.noun}, 무엇이 다른지부터 구분합니다`;
    // 비교 글에는 기한·과태료 같은 단정 문장 대신 주제의 일반 문장을 둔다
    second = pick(topic.afterIntro, 1);
  } else if (intent === "checklist") {
    first = generic ? "놓치기 쉬운 부분을 먼저 점검합니다" : `${topic.noun} 전에 놓치기 쉬운 부분을 점검합니다`;
  }
  // 두 문구가 같은 문장이면 뒤 문구를 다른 후보로
  if (second === first) {
    second = topic.beforeProcedures.find((t) => t !== first) ?? topic.afterIntro.find((t) => t !== first) ?? second;
  }
  return { afterIntro: first, beforeProcedures: second };
}
