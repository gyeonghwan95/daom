/**
 * 주제별 '필요 서류'·'핵심 절차' 목록 — 페이지 데이터에 이 두 목록이 없을 때만 쓴다.
 *
 * 예전에는 모든 페이지에 같은 기본 목록(신분증·인감증명서 / 가족관계증명서·재산 목록(상속·가사 해당 시) …)을 넣어
 * 선박·전세권·파산 페이지에도 상속 서류가 보였다(2026-12-01 정리).
 * 주제는 본문 사진 문구와 같은 분류(src/lib/article-visuals/topics.ts)를 쓴다.
 * 맞는 목록이 없는 주제(강의 등)는 빈 목록을 돌려주고, 화면에서는 그 섹션을 숨긴다.
 */
import { classifyArticleTopic, type ArticleTopicKey } from "@/lib/article-visuals/topics";
import { getServiceBySlug } from "@/lib/services-data";

export type TopicChecklist = {
  documents: string[];
  procedures: string[];
  /** '필요 서류' 대신 쓸 제목(서류가 아니라 알려 주실 정보일 때) */
  documentsTitle?: string;
  /** '핵심 절차' 대신 쓸 제목 */
  proceduresTitle?: string;
};

const fromService = (slug: string): TopicChecklist | undefined => {
  const service = getServiceBySlug(slug);
  if (!service) return undefined;
  return {
    documents: service.documents.map((d) => d.replace(/등록세 납부/g, "등록면허세 납부")),
    procedures: service.procedures,
  };
};

const CONSULT_INFO: TopicChecklist = {
  documentsTitle: "상담 전에 알려주시면 좋은 내용",
  proceduresTitle: "상담 진행 순서",
  documents: [
    "어떤 일이 생겼는지 짧은 메모",
    "가지고 계신 서류(사진으로 보내셔도 됩니다)",
    "기한이나 통지서가 있으면 그 날짜",
    "관련 부동산·법인의 주소",
  ],
  procedures: [
    "전화·카카오톡·방문(예약)으로 지금 상황을 확인합니다",
    "필요한 절차와 관할 등기소·법원을 안내합니다",
    "준비할 서류와 비용 항목을 나눠 안내합니다",
    "접수 뒤 진행 상황을 그때그때 알려 드립니다",
  ],
};

const MANUAL: Partial<Record<ArticleTopicKey, TopicChecklist>> = {
  "renounce-or-qualified": {
    documents: [
      "고인의 기본증명서·가족관계증명서(상세)·말소자 주민등록초본",
      "신고하는 상속인의 가족관계증명서·주민등록등본·신분증",
      "파악된 재산·채무 자료(한정승인은 재산목록 작성에 씁니다)",
      "위임장(법무사 선임 시)",
    ],
    procedures: [
      "사망일과 상속을 안 날, 상속인 구성을 확인합니다",
      "재산·채무 자료를 보고 포기와 한정승인 중 하나를 정합니다",
      "고인의 마지막 주소지 관할 가정법원에 3개월 안에 신고합니다",
      "수리 심판을 확인한 뒤 다음 순위 안내·청산 등 후속 절차를 진행합니다",
    ],
  },
  inheritance: {
    documents: [
      "고인의 기본증명서·가족관계증명서(상세), 필요하면 제적등본",
      "상속인 각자의 가족관계증명서·신분증",
      "부동산 등기부·예금 등 재산 자료",
      "채무를 알 수 있는 자료(안심상속 원스톱서비스 결과 등)",
    ],
    procedures: [
      "가족관계 서류로 상속인 범위를 확인합니다",
      "안심상속 원스톱서비스 등으로 재산과 채무를 조회합니다",
      "상속등기·상속포기·한정승인 중 방향을 정합니다",
      "포기·한정승인 3개월, 취득세 6개월 기한에 맞춰 진행합니다",
    ],
  },
  will: {
    documents: [
      "유언증서 원본(자필 유언장은 검인 전에 개봉하지 않습니다)",
      "유언자의 기본증명서·가족관계증명서·말소자 주민등록초본",
      "상속인 전원의 주소 자료(검인 기일 통지용)",
      "유증할 부동산의 등기사항전부증명서",
    ],
    procedures: [
      "유언 방식(자필증서·공정증서 등)을 확인합니다",
      "자필 유언장은 가정법원에 검인을 청구합니다",
      "검인조서·유언증서로 유증등기 서류를 준비합니다",
      "부동산 소재지 관할 등기소에 유증등기를 신청합니다",
    ],
  },
  gift: {
    documents: [
      "증여계약서(시·군·구청 검인용)",
      "증여하는 분: 등기필정보(권리증)·인감증명서·주민등록초본",
      "증여받는 분: 주민등록등본·신분증",
      "토지·건축물대장",
      "취득세 신고·납부 영수증",
    ],
    procedures: [
      "증여할 부동산·지분과 대출·전세 같은 부담이 있는지 확인합니다",
      "증여계약서를 작성해 시·군·구청에서 검인을 받습니다",
      "취득한 달 말일부터 3개월 안에 취득세를 신고·납부합니다",
      "관할 등기소에 소유권이전등기를 신청합니다",
      "등기 완료 뒤 등기부를 확인합니다",
    ],
  },
  "mortgage-release": {
    documents: [
      "근저당권자(은행 등)가 발급한 해지증서",
      "근저당권자의 등기필정보와 위임 서류",
      "소유자 신분증",
      "등록면허세 납부 영수증",
    ],
    procedures: [
      "대출 상환이 끝났는지 확인합니다",
      "은행에서 해지증서 등 말소 서류를 받습니다",
      "등록면허세를 납부합니다",
      "관할 등기소에 근저당권 말소등기를 신청합니다",
      "등기부에서 말소됐는지 확인합니다",
    ],
  },
  "mortgage-setting": {
    documents: [
      "근저당권설정계약서",
      "소유자(설정자)의 등기필정보·인감증명서·신분증",
      "채무자가 소유자와 다르면 채무자 정보",
      "등록면허세 납부 영수증·국민주택채권 매입 내역",
    ],
    procedures: [
      "채권최고액·채무자·담보 부동산을 확인합니다",
      "설정계약서와 소유자 서류를 준비합니다",
      "등록면허세 납부와 국민주택채권 매입을 마칩니다",
      "대출 실행일에 맞춰 설정등기를 신청합니다",
      "등기 완료 뒤 등기부를 확인합니다",
    ],
  },
  "lease-order": {
    documents: [
      "임대차계약서(확정일자를 받은 것)",
      "주민등록초본(전입 이력이 나오는 것)",
      "임차 건물의 등기사항전부증명서",
      "계약이 끝났음을 보여 주는 자료(해지 통지·내용증명 등)",
      "집의 일부만 빌렸다면 그 부분을 표시한 도면",
    ],
    procedures: [
      "계약 종료와 보증금 미반환 사실을 확인합니다",
      "임차주택 소재지 관할 법원에 신청합니다",
      "법원 결정 뒤 등기소에 임차권등기가 촉탁됩니다",
      "등기부에 임차권이 기재된 것을 확인한 뒤 이사합니다",
    ],
  },
  "jeonse-right": {
    documents: [
      "전세권설정계약서",
      "소유자(설정자)의 등기필정보·인감증명서",
      "전세권자의 주민등록등본·신분증",
      "등록면허세 납부 영수증",
    ],
    procedures: [
      "등기부에서 앞선 근저당 등 권리를 확인합니다",
      "전세금·존속기간·전세권 범위를 계약서와 맞춥니다",
      "등록면허세를 납부합니다",
      "소유자와 함께 전세권설정등기를 신청합니다",
      "등기 완료 뒤 등기부를 확인합니다",
    ],
  },
  jeonse: {
    documents: [
      "임대차계약서",
      "등기사항전부증명서(계약 전·잔금 전에 다시 확인)",
      "전입신고·확정일자 확인 자료",
      "임대인과 주고받은 연락 기록",
    ],
    procedures: [
      "계약 전 등기부의 권리관계를 확인합니다",
      "전입신고와 확정일자로 대항력·우선변제권을 갖춥니다",
      "만기 전에 보증금 반환 의사를 알립니다",
      "돌려받지 못하면 임차권등기명령·지급명령 등을 검토합니다",
    ],
  },
  preservation: {
    documents: [
      "건축물대장(사용승인 뒤 등록된 것)",
      "사용승인서",
      "취득세 신고·납부 영수증",
      "신청인의 주민등록등본(법인은 법인 등기사항증명서)",
      "집합건물이면 도면 등 구분건물 자료",
    ],
    procedures: [
      "사용승인과 건축물대장 등록을 확인합니다",
      "대장과 도면 내용을 맞춰 봅니다",
      "취득세를 신고·납부합니다",
      "관할 등기소에 소유권보존등기를 신청합니다",
      "등기부가 생겼는지 확인합니다",
    ],
  },
  demolition: {
    documents: [
      "건축물대장 말소 사실을 확인할 수 있는 자료",
      "소유자 신분증·주민등록초본",
      "위임장(법무사 선임 시)",
    ],
    procedures: [
      "철거·멸실 신고와 건축물대장 말소를 확인합니다",
      "건물이 없어진 날부터 1개월 안에 신청서를 준비합니다",
      "관할 등기소에 멸실등기를 신청합니다",
      "등기부가 폐쇄됐는지 확인합니다",
    ],
  },
  building: {
    documents: [
      "토지·건축물대장",
      "등기사항전부증명서",
      "변경 사실을 보여 주는 대장 변경 내역 등",
      "소유자 신분증",
    ],
    procedures: [
      "대장과 등기부가 어떻게 다른지 확인합니다",
      "대장이 틀렸다면 대장부터 정리합니다",
      "바뀐 내용에 맞는 등기를 신청합니다",
      "등기부에 반영됐는지 확인합니다",
    ],
  },
  ship: {
    documents: [
      "선박국적증서 등 선박 서류",
      "등기 원인 서류(매매계약서·상속 서류 등)",
      "당사자 인감증명서·신분증",
      "세금 납부 영수증",
    ],
    procedures: [
      "선박의 종류·톤수로 등기 대상인지 확인합니다",
      "선적항 관할 등기소를 확인합니다",
      "원인 서류와 당사자 서류를 준비합니다",
      "등기를 신청하고 선박 등록 변경까지 확인합니다",
    ],
  },
  "head-office": {
    documents: [
      "이전을 결의한 이사회 또는 주주총회 의사록",
      "정관(정관의 본점 소재지를 바꿔야 하는 경우)",
      "새 본점 주소를 확인할 자료(임대차계약서 등)",
      "등록면허세 납부 영수증",
    ],
    procedures: [
      "이사회 또는 주주총회에서 이전을 결의합니다",
      "관할이 바뀌는지와 등록면허세를 확인합니다",
      "이전 후 구 본점 2주, 신 본점 3주 안에 등기를 신청합니다",
      "사업자등록 등 후속 변경을 진행합니다",
    ],
  },
  nonprofit: {
    documents: [
      "주무관청 허가·인가서(또는 신고 수리 서류)",
      "정관",
      "창립총회 의사록",
      "임원 취임승낙서·인감증명서",
      "재단법인이면 출연 재산 목록과 증빙",
    ],
    procedures: [
      "설립 근거 법률과 주무관청을 확인합니다",
      "정관·임원·재산 구성을 정리합니다",
      "주무관청 허가·인가·신고를 마칩니다",
      "주된 사무소 소재지 관할 등기소에 설립등기를 신청합니다",
      "등기 뒤 주무관청 보고 등 후속 절차를 챙깁니다",
    ],
  },
  "nonprofit-change": {
    documents: [
      "변경을 결의한 총회·이사회 의사록",
      "주무관청 승인·허가서(필요한 경우)",
      "정관",
      "임원이 바뀌면 취임승낙서·인감증명서",
    ],
    procedures: [
      "정관상 절차와 주무관청 승인이 필요한지 확인합니다",
      "결의·승인 서류를 준비합니다",
      "법인 종류에 맞는 기한 안에 변경등기를 신청합니다",
      "등기 뒤 주무관청 신고 등 후속 절차를 챙깁니다",
    ],
  },
  "payment-order": {
    documents: [
      "채권을 증명하는 자료(차용증·계약서·이체내역 등)",
      "상대방 이름과 주소(주민등록초본 등)",
      "청구 금액과 이자 계산 내역",
    ],
    procedures: [
      "채권 증빙과 상대방 주소를 정리합니다",
      "관할 법원에 지급명령을 신청합니다",
      "상대방이 송달받고 2주 안에 이의하는지 봅니다",
      "확정되면 강제집행을 검토하고, 이의가 있으면 소송 절차로 넘어갑니다",
    ],
  },
  provisional: {
    documents: [
      "보전할 권리를 보여 주는 자료(계약서·차용증 등)",
      "대상 재산 자료(부동산 등기부, 채권 내역 등)",
      "상대방 인적사항",
      "담보 제공에 쓸 공탁금 또는 보증보험",
    ],
    procedures: [
      "보전할 권리와 대상 재산을 정리합니다",
      "관할 법원에 가압류·가처분을 신청합니다",
      "담보제공명령에 따라 담보를 제공합니다",
      "결정 뒤 등기 촉탁·송달을 확인합니다",
      "본안 소송 등 후속 절차를 준비합니다",
    ],
  },
  auction: {
    documents: [
      "경매 사건번호와 매각물건명세서",
      "등기사항전부증명서",
      "임차인이라면 임대차계약서·주민등록초본",
      "낙찰자라면 매각대금 완납증명서",
    ],
    procedures: [
      "매각물건명세서와 등기부로 권리관계를 확인합니다",
      "배당요구 종기와 매각 기일을 확인합니다",
      "매각허가 뒤 매각대금을 냅니다",
      "법원 촉탁으로 소유권이전·말소등기가 이루어집니다",
    ],
  },
  execution: {
    documents: [
      "집행권원(확정판결·확정된 지급명령 등)과 송달·확정증명",
      "집행문(필요한 경우)",
      "채무자의 재산 자료",
      "채권압류라면 제3채무자 정보",
    ],
    procedures: [
      "집행권원과 확정 여부를 확인합니다",
      "압류할 재산을 특정합니다",
      "관할 법원에 압류·추심 등을 신청합니다",
      "결정 송달 뒤 추심·배당 절차를 진행합니다",
    ],
  },
  deposit: {
    documents: [
      "공탁 원인을 보여 주는 서류(계약서·판결 등)",
      "받을 사람(피공탁자)의 주소 자료",
      "찾을 때는 공탁서·청구서·인감증명서 등",
    ],
    procedures: [
      "공탁 원인과 관할 공탁소를 확인합니다",
      "공탁서를 작성하고 공탁금을 납입합니다",
      "피공탁자에게 공탁 통지가 갑니다",
      "요건을 갖춘 사람이 출급 또는 회수를 청구합니다",
    ],
  },
  rename: {
    documents: [
      "기본증명서·가족관계증명서",
      "주민등록등본",
      "개명 사유를 뒷받침하는 자료",
    ],
    procedures: [
      "개명 사유를 정리합니다",
      "주소지 관할 가정법원에 개명허가를 신청합니다",
      "허가 결정을 받습니다",
      "허가 뒤 1개월 안에 개명 신고를 합니다",
      "은행·각종 명의를 변경합니다",
    ],
  },
  guardianship: {
    documents: [
      "후견을 받을 분의 기본증명서·가족관계증명서·주민등록등본",
      "진단서 등 정신 상태를 보여 주는 자료",
      "후견인 후보자의 서류",
      "재산 목록",
    ],
    procedures: [
      "성년·한정·특정후견 중 맞는 유형을 검토합니다",
      "가정법원에 후견 개시 심판을 청구합니다",
      "법원의 조사·감정이 진행됩니다",
      "심판으로 후견인이 선임됩니다",
      "후견등기 뒤 후견 사무를 시작합니다",
    ],
  },
  "special-agent": {
    documents: [
      "미성년 자녀와 친권자의 가족관계증명서·기본증명서",
      "특별대리인 후보자의 서류",
      "이해가 충돌하는 행위 자료(상속재산분할협의서 안 등)",
    ],
    procedures: [
      "친권자와 자녀의 이해가 충돌하는지 확인합니다",
      "가정법원에 특별대리인 선임을 청구합니다",
      "선임 심판을 받습니다",
      "특별대리인이 협의서 등에 서명·날인합니다",
      "등기 등 후속 절차를 진행합니다",
    ],
  },
  "family-court": {
    documents: [
      "청구인과 사건본인의 가족관계증명서·기본증명서",
      "청구 사유를 보여 주는 자료",
      "주민등록등본 또는 초본",
    ],
    procedures: [
      "청구 사유와 청구할 수 있는 사람인지 확인합니다",
      "관할 가정법원에 청구서를 냅니다",
      "법원 심리를 거쳐 결정을 받습니다",
      "결정 뒤 신고·등기 등 후속 절차를 진행합니다",
    ],
  },
  litigation: {
    documents: [
      "계약서·영수증·문자 등 증거 자료",
      "상대방 인적사항과 주소",
      "청구 금액 계산 내역",
    ],
    procedures: [
      "청구 원인과 증거를 정리합니다",
      "관할 법원을 확인합니다",
      "소장·답변서 등 제출할 서류를 작성합니다",
      "제출 뒤 법원 기일과 보정에 대응합니다",
    ],
  },
  tax: {
    documents: [
      "취득 원인 서류(계약서·가족관계 서류 등)",
      "취득세·등록면허세 신고서",
      "감면 대상이면 감면 신청 서류",
    ],
    procedures: [
      "취득 원인과 신고 기한을 확인합니다",
      "부동산 소재지 시·군·구청에 신고·납부합니다",
      "납부 영수증을 등기 신청서에 함께 냅니다",
    ],
  },
  remote: {
    documentsTitle: "비대면으로 준비할 것",
    proceduresTitle: "비대면 진행 순서",
    documents: [
      "가지고 계신 서류 사진(먼저 확인용)",
      "원본이 필요한 서류(우편으로 보내 주세요)",
      "신분증 사본과 연락처",
    ],
    procedures: [
      "전화·카카오톡으로 상황을 확인합니다",
      "서류 사진을 보고 필요한 서류를 안내합니다",
      "원본은 우편으로 받습니다",
      "접수 뒤 진행 상황을 알려 드립니다",
    ],
  },
  fee: {
    documentsTitle: "견적 전에 알려주실 내용",
    proceduresTitle: "견적을 나누는 순서",
    documents: [
      "업무 종류(상속등기, 매매, 법인 변경 등)",
      "등기부등본 또는 부동산·법인 정보",
      "당사자 수와 기한",
      "확인하고 싶은 항목(보수, 세금, 공과금)",
    ],
    procedures: [
      "업무 종류와 기한을 확인합니다",
      "법무사 보수와 세금·공과금을 나눕니다",
      "포함되는 업무와 별도 항목을 확인합니다",
      "서류를 본 뒤 항목별로 확정 안내합니다",
    ],
  },
  registry: {
    documents: [
      "등기사항전부증명서",
      "등기 원인 서류(계약서·판결·협의서 등)",
      "당사자 신분증·인감증명서(필요한 경우)",
      "세금 납부 영수증(해당하는 경우)",
    ],
    procedures: [
      "등기 원인과 관할 등기소를 확인합니다",
      "원인 서류와 당사자 서류를 준비합니다",
      "필요한 세금을 신고·납부합니다",
      "등기를 신청하고 보정이 오면 대응합니다",
      "완료 뒤 등기부를 확인합니다",
    ],
  },
  consult: CONSULT_INFO,
  select: CONSULT_INFO,
  region: CONSULT_INFO,
  general: CONSULT_INFO,
};

const SERVICE_OF: Partial<Record<ArticleTopicKey, string>> = {
  "inheritance-registration": "inheritance-registration",
  "inheritance-renunciation": "inheritance-renunciation",
  "qualified-acceptance": "qualified-acceptance",
  sale: "ownership-transfer",
  "real-estate": "real-estate-registration",
  "corp-establishment": "company-establishment",
  "officer-change": "director-change",
  corporate: "corporate-registration",
  rehabilitation: "personal-rehabilitation",
  bankruptcy: "bankruptcy",
};

export function serviceSlugForTopic(topic: ArticleTopicKey): string | undefined {
  return SERVICE_OF[topic];
}

/** 주제에 맞는 목록이 없으면 undefined — 호출한 쪽은 섹션을 숨긴다 */
export function getTopicChecklist(input: {
  path: string;
  title?: string;
  serviceSlug?: string;
}): (TopicChecklist & { topic: ArticleTopicKey }) | undefined {
  const { topic } = classifyArticleTopic(input);
  const service = SERVICE_OF[topic.key];
  const list = (service ? fromService(service) : undefined) ?? MANUAL[topic.key];
  return list ? { ...list, topic: topic.key } : undefined;
}

const INHERITANCE_TOPICS: ArticleTopicKey[] = [
  "inheritance",
  "inheritance-registration",
  "inheritance-renunciation",
  "qualified-acceptance",
  "renounce-or-qualified",
  "will",
];

/** 사례 페이지 '첫 상담에 알려주실 정보'의 당사자 항목 — 업무에 맞는 말로 */
export function isInheritanceTopicPage(input: { path: string; title?: string }): boolean {
  return INHERITANCE_TOPICS.includes(classifyArticleTopic(input).topic.key);
}

export function partyInfoLine(input: { path: string; title?: string }): string {
  const key = classifyArticleTopic(input).topic.key;
  if (INHERITANCE_TOPICS.includes(key)) return "상속인 수와 협의 여부";
  if (["corporate", "corp-establishment", "officer-change", "head-office", "nonprofit", "nonprofit-change"].includes(key)) {
    return "대표이사·임원 구성";
  }
  if (key === "rehabilitation" || key === "bankruptcy") return "소득과 채무 규모";
  return "관련 당사자(소유자·채무자 등) 구성";
}
