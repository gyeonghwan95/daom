/**
 * 행사 기획안 만들기(EventPlanner)와 담당자용 소개 문안의 자료.
 *  - 실제 강의는 history.ts에 확인된 기록만 적는다. 그 무대의 기록이 없으면 note에 없다고 쓴다.
 *  - 법률 내용은 주제 이름까지만 쓴다. 조문·기한은 각 안내 쪽 본문에서 다룬다.
 */
import { imagePaths } from "@/lib/site-images";

export type EventStageId = "hall" | "civic" | "staff" | "forum" | "client" | "retire" | "online";

export type EventTopic = { title: string; points: [string, string, string] };

export type EventStage = {
  id: EventStageId;
  label: string;
  size: string;
  /** 첫 순서 이름 — 무대마다 여는 방식이 다르다 */
  opening: string;
  lengths: EventLength[];
  topics: EventTopic[];
  setup: string;
  proof: { title: string; detail: string; href: string; photo: string; alt: string };
  /** 이 무대로 진행한 기록이 없을 때 밝히는 말 */
  note?: string;
};

export type EventLength = 20 | 40 | 60 | 90 | 120;

/** 시간별 배분(분): 여는 순서, 본론 셋, 정리, 질의응답. 합이 강의 시간과 같다 */
const MINUTES: Record<EventLength, { open: number; body: [number, number, number]; close: number; qna: number }> = {
  20: { open: 2, body: [5, 5, 5], close: 3, qna: 0 },
  40: { open: 4, body: [10, 10, 8], close: 3, qna: 5 },
  60: { open: 5, body: [14, 14, 12], close: 5, qna: 10 },
  90: { open: 10, body: [20, 20, 20], close: 10, qna: 10 },
  120: { open: 10, body: [25, 25, 25], close: 15, qna: 20 },
};

const MANDUK = {
  title: "만덕고등학교 3학년 171명",
  detail: "2026.12.18 · 중강당 무대 · 110분",
  href: "/강의이력/manduk-high-school-real-estate-2026-12-18",
  photo: imagePaths.lectureMandukHigh261218Hall,
  alt: "만덕고등학교 중강당 무대에서 3학년 171명에게 강연하는 안윤정 법무사",
};
const EDU_OFFICE = {
  title: "부산광역시교육청 직원 특강",
  detail: "2026.12.29 · 별관 중회의실 · 90분",
  href: "/강의이력/busan-education-office-real-estate-2026-12-29",
  photo: imagePaths.lectureBusanEducationOffice261229Lecture,
  alt: "부산광역시교육청 중회의실에서 직원 특강을 진행하는 안윤정 법무사",
};
const CITIZEN = {
  title: "부산광역시립시민도서관 연속 강좌",
  detail: "2026년 · 야간 4회 과정",
  href: "/강의이력/busan-citizen-library-life-law",
  photo: imagePaths.lectureCitizenLibraryWeek1,
  alt: "부산광역시립시민도서관 시민 강좌에서 강의하는 안윤정 법무사",
};
const BSQUARE = {
  title: "임팩트 스케일업 마스터 클래스",
  detail: "2026.09.29 · 사회적기업·초기 창업팀 · 비스퀘어",
  href: "/강의이력/b-square-impact-scaleup-2026-09-29",
  photo: imagePaths.lectureBSquare260929,
  alt: "비스퀘어 마스터 클래스에서 창업팀에게 강의하는 안윤정 법무사",
};

export const EVENT_STAGES: readonly EventStage[] = [
  {
    id: "hall",
    label: "강당·대강당 강연",
    size: "100명 이상 · 전교생·전 직원·입학생",
    opening: "다 같이 손들어 답하는 OX 퀴즈",
    lengths: [60, 90, 120],
    topics: [
      { title: "생애 첫 집 계약, 미리 맞는 예방접종", points: ["등기부등본에서 볼 세 곳", "계약금을 보내기 전 확인", "이사한 날 바로 할 일"] },
      { title: "몰라서 당하지 않는 생활법률", points: ["서명하기 전에 볼 조건", "돈을 빌려줄 때 남길 기록", "온라인에서 조심할 말과 거래"] },
      { title: "법으로 하는 일, 법무사의 하루", points: ["법무사가 실제로 하는 일", "진로를 바꾸며 준비한 과정", "지금부터 해 볼 수 있는 것"] },
    ],
    setup: "무대 마이크(핸드 또는 핀), 뒷줄에서도 보이는 화면, 진행 보조 1명",
    proof: MANDUK,
  },
  {
    id: "civic",
    label: "시민 아카데미·공개 강좌",
    size: "구민·시민 누구나 · 1회 또는 연속 과정",
    opening: "오늘 가져온 고민 손들기",
    lengths: [60, 90, 120],
    topics: [
      { title: "일상의 고민, 법으로 풀다", points: ["집을 구할 때", "돈을 못 받을 때", "가족이 떠난 뒤"] },
      { title: "부모님의 집, 미리 나누는 이야기", points: ["건강하실 때 남길 것", "상속 첫 석 달에 정할 것", "집 명의를 옮기는 순서"] },
      { title: "전세 보증금 지키는 법", points: ["계약 전 등기부 읽기", "이사한 날 할 일", "돌려받지 못할 때의 순서"] },
    ],
    setup: "빔프로젝터·마이크, 나눠 드릴 체크리스트 인쇄, 사전 질문 접수함",
    proof: CITIZEN,
  },
  {
    id: "staff",
    label: "임직원·공무원 특강",
    size: "20명 회의실부터 전 직원 강당까지",
    opening: "내 상황 점검 다섯 가지",
    lengths: [40, 60, 90],
    topics: [
      { title: "퇴근길에 챙기는 우리 집 법률", points: ["발령·이사와 보증금", "내 집을 살 때의 순서", "부모님 상속 준비"] },
      { title: "서명 전에 멈춰야 할 계약서", points: ["업무 계약에서 놓치는 조항", "말로 한 약속을 남기는 법", "받을 돈이 밀릴 때의 순서"] },
      { title: "회사가 자주 놓치는 등기 기한", points: ["임원이 바뀌었을 때", "본점을 옮겼을 때", "법인인감과 서류 관리"] },
    ],
    setup: "회의실 화면과 마이크, 직원 구성(신규·중견 비율) 사전 공유",
    proof: EDU_OFFICE,
  },
  {
    id: "forum",
    label: "포럼·조찬·컨퍼런스",
    size: "협회·조합·기업 대표 모임 · 발표·패널",
    opening: "현장에서 만난 문제 하나",
    lengths: [20, 40, 60],
    topics: [
      { title: "대표가 자리를 비우면 멈추는 서류들", points: ["대표 변경과 등기 기한", "주식과 상속이 만나는 지점", "지금 정리할 문서"] },
      { title: "받을 돈을 받는 회사의 습관", points: ["계약서에 넣을 한 줄", "내용증명과 지급명령의 순서", "거래처와 남길 기록"] },
      { title: "청년과 지역이 필요로 하는 생활법률", points: ["현장에서 반복되는 질문", "교육으로 막을 수 있는 분쟁", "기관이 함께할 일"] },
    ],
    setup: "발표 화면과 넘김 장치, 발표 시간 표시, 패널이면 질문지 사전 공유",
    proof: BSQUARE,
    note: "포럼·조찬 강연으로 진행한 기록은 아직 없어, 대표·창업팀을 대상으로 한 강의 기록을 보여 드립니다.",
  },
  {
    id: "client",
    label: "고객 초청 세미나",
    size: "금융·보험·분양·조합의 고객과 가족",
    opening: "우리 집 상속 준비 점검표",
    lengths: [40, 60, 90],
    topics: [
      { title: "상속, 가족이 다투지 않게 준비하는 순서", points: ["유언과 협의의 차이", "상속 첫 석 달에 정할 것", "집 명의를 옮길 때 드는 서류"] },
      { title: "부모님 집, 지금 줄까 나중에 줄까", points: ["증여와 상속의 절차 차이", "등기할 때 준비할 서류", "가족끼리 남길 기록"] },
      { title: "잔금 치르는 날, 무엇을 확인하나", points: ["등기부를 마지막으로 보는 때", "돈과 서류를 바꾸는 순서", "이사 뒤 챙길 기한"] },
    ],
    setup: "참석자용 점검표, 강의 뒤 개별 질문 자리, 세금 설명이 필요하면 세무사 별도 섭외",
    proof: EDU_OFFICE,
    note: "금융기관·분양 고객 세미나로 진행한 기록은 아직 없습니다. 상속과 유언, 내 집 계약을 함께 다룬 직원 특강 기록을 보여 드립니다.",
  },
  {
    id: "retire",
    label: "퇴직예정자·시니어 교육",
    size: "공로연수·생애설계 과정 · 50대 이후",
    opening: "퇴직 전 확인할 서류 다섯 장",
    lengths: [60, 90, 120],
    topics: [
      { title: "퇴직 전에 정리하는 집과 상속", points: ["내 집 등기부 다시 읽기", "부모님 상속에서 정할 것", "내 유언을 남기는 방법"] },
      { title: "퇴직 뒤 창업·귀촌, 계약 전에 볼 것", points: ["상가를 빌릴 때", "땅을 살 때 보는 서류", "개인사업자와 법인의 차이"] },
      { title: "나이 들어도 내 뜻대로, 후견과 유언", points: ["판단이 흐려지기 전에 할 일", "재산을 맡기는 방법의 차이", "자녀와 나눌 대화"] },
    ],
    setup: "글씨가 큰 자료, 쉬는 시간 한 번, 배우자 동반 여부 사전 확인",
    proof: CITIZEN,
    note: "퇴직예정자 과정으로 진행한 기록은 아직 없어, 성인 시민 강좌 기록을 보여 드립니다.",
  },
  {
    id: "online",
    label: "온라인 특강·웨비나",
    size: "전국 어디서나 · 줌 등 화상 플랫폼",
    opening: "채팅으로 답하는 퀴즈",
    lengths: [40, 60, 90],
    topics: [
      { title: "화면으로 함께 읽는 등기부등본", points: ["표제부·갑구·을구 따라 읽기", "멈춰야 할 신호 찾기", "혼자 발급해 보는 방법"] },
      { title: "점심시간 생활법률 40분", points: ["집과 보증금", "돈거래와 기록", "부모님 상속의 첫 단계"] },
      { title: "창업팀이 먼저 알아야 할 등기와 계약", points: ["설립 전에 정할 것", "동업자와 남길 문서", "등기 기한 놓치지 않기"] },
    ],
    setup: "주최 측 화상 회의 계정, 채팅 질문을 모아 줄 진행자, 녹화 여부와 공개 기간 협의",
    proof: BSQUARE,
    note: "온라인으로 진행한 기록은 아직 이력에 없습니다. 같은 주제를 대면으로 강의한 기록을 보여 드립니다.",
  },
];

export function getEventStage(id: EventStageId): EventStage {
  return EVENT_STAGES.find((stage) => stage.id === id) ?? EVENT_STAGES[0];
}

export type EventPlanRow = { minutes: number; text: string };

export function buildEventFlow(stage: EventStage, topic: EventTopic, length: EventLength): EventPlanRow[] {
  const m = MINUTES[length];
  return [
    { minutes: m.open, text: stage.opening },
    ...topic.points.map((text, i) => ({ minutes: m.body[i], text })),
    { minutes: m.close, text: length === 20 ? "내일 바로 확인할 것 세 가지" : "체크리스트로 정리" },
    ...(m.qna ? [{ minutes: m.qna, text: "질의응답" }] : []),
  ];
}

/** 결재 문서·메신저에 그대로 붙일 수 있는 기획안 글 */
export function buildEventPlanText(stage: EventStage, topic: EventTopic, length: EventLength): string {
  return [
    `[강연 기획안] ${topic.title}`,
    `- 행사: ${stage.label} (${stage.size})`,
    `- 시간: ${length}분`,
    "- 강사: 안윤정 법무사(다옴법무사사무소 대표)",
    "- 진행:",
    ...buildEventFlow(stage, topic, length).map((row) => `  ${row.minutes}분 ${row.text}`),
    `- 준비: ${stage.setup}`,
    `- 확인된 강의: ${stage.proof.title} (${stage.proof.detail})`,
    "- 일시·장소·인원:",
  ].join("\n");
}

/** 기획안을 강의 문의 양식으로 넘기는 신호 */
export const EVENT_PLAN_EVENT = "daom:event-plan";
export type EventPlanDetail = { memo: string };

/** 사회자·안내문 담당자가 그대로 쓰는 소개 문안. lawyer-profile.ts·history.ts에서 확인된 사실만 쓴다 */
export const HOST_SCRIPTS = [
  {
    id: "mc",
    label: "사회자 소개 멘트",
    hint: "약 30초",
    text: "오늘 강연을 맡아 주실 안윤정 법무사님을 소개합니다. 부산 해운대 다옴법무사사무소 대표로, 상속과 부동산·법인 등기를 직접 맡고 계십니다. 중등학교 정교사 자격과 교육학 석사 학위를 갖추셨고, 부산광역시 일자리위원회 위원으로 활동하고 계십니다. 2026년에는 부산광역시교육청 직원 특강과 만덕고등학교 3학년 171명 강연, 부산광역시립시민도서관 연속 강좌를 진행하셨습니다. 큰 박수로 맞아 주시기 바랍니다.",
  },
  {
    id: "bio",
    label: "안내문·포스터 약력",
    hint: "다섯 줄",
    text: [
      "안윤정 법무사",
      "현) 다옴법무사사무소 대표 법무사",
      "현) 부산광역시 일자리위원회 위원",
      "법무사 · 공인중개사 · 중등학교 정교사 2급 · 교육학 석사",
      "부산광역시교육청 · 만덕고등학교 · 부산광역시립시민도서관 강의",
    ].join("\n"),
  },
  {
    id: "invite",
    label: "참석자 모집 문구",
    hint: "문자·게시판",
    text: "집을 구할 때, 돈을 빌려줄 때, 부모님 집을 물려받을 때. 누구나 한 번은 겪지만 미리 배운 적은 없는 일을 현직 법무사가 쉬운 말로 풀어 드립니다. 사례를 보며 함께 답을 고르고, 돌아가서 바로 쓸 수 있는 체크리스트를 드립니다.\n일시: \n장소: \n신청: ",
  },
] as const;
