import type { ConsultDocGroup, ConsultSituationId } from "@/lib/consult-wizard/catalog";
import type { InlineDeadlineCalculator } from "@/lib/tools/page-tool-callout";

/**
 * 홈 첫 장면(2026-12-21) 데이터.
 *
 * - 배경 영상: 상담 → 서류 작성 → 법원 업무 → 강의 → MBC 출연을 차례로 이어 틀고, 장면 이름을 누르면 그 영상으로 바뀐다.
 *   포스터는 각 영상의 첫 프레임이라 영상이 시작될 때 화면이 튀지 않는다.
 * - 상황 선택판: 업무명을 몰라도 겪고 있는 일을 고르면 먼저 할 일 3가지·기한·준비 서류가 그 자리에서 열린다.
 *   기한은 계산기 페이지와 같은 함수(runToolCalculator)로 계산하고, 문장은 계산기·상담 신청 단계의 문구를 따른다.
 *   법률 판단이 아니라 법에 정해진 일반 기한만 보여 준다(구체 판단은 상담에서).
 */

export type HeroSceneClip = {
  src: string;
  poster: string;
  /** 장면 표시줄 이름 */
  /** 휴대폰용(4:5) — 사람이 가운데 오게 따로 자른 작은 파일 */
  mobileSrc: string;
  mobilePoster: string;
  label: string;
};

/** 글자·로고가 없는 자리만 잘라 만든 영상(scripts/hero-video/build.mjs). 사진 경로는 optimize-images가 찾을 수 있게 통째로 적는다 */
function sceneClip(name: string, poster: string, mobilePoster: string, label: string): HeroSceneClip {
  return {
    src: `/video/${name}.mp4`,
    poster,
    mobileSrc: `/video/${name}-휴대폰.mp4`,
    mobilePoster,
    label,
  };
}

export const HERO_SCENE_CLIPS: readonly HeroSceneClip[] = [
  sceneClip("홈-마주앉은상담", "/image/영상-홈-마주앉은상담-첫장면.jpg", "/image/영상-홈-마주앉은상담-휴대폰-첫장면.jpg", "상담"),
  sceneClip("홈-서류작성", "/image/영상-홈-서류작성-첫장면.jpg", "/image/영상-홈-서류작성-휴대폰-첫장면.jpg", "서류 작성"),
  sceneClip("홈-법원업무", "/image/영상-홈-법원업무-첫장면.jpg", "/image/영상-홈-법원업무-휴대폰-첫장면.jpg", "법원 업무"),
  sceneClip("홈-강의현장", "/image/영상-홈-강의현장-첫장면.jpg", "/image/영상-홈-강의현장-휴대폰-첫장면.jpg", "강의"),
  sceneClip("홈-MBC출연", "/image/영상-홈-MBC출연-첫장면.jpg", "/image/영상-홈-MBC출연-휴대폰-첫장면.jpg", "MBC 출연"),
];

/** 날짜 하나로 기한을 보여 주는 도구 */
export type HeroSituationTool =
  | {
      kind: "calculator";
      calculatorType: InlineDeadlineCalculator;
      field: "deathDate" | "knownDate" | "changeDate" | "moveDate" | "leaseEndDate";
      label: string;
      /** 오늘 이후 날짜도 받는지(계약 만료일처럼 앞으로 올 날) */
      allowFuture: boolean;
      /** 결과에서 보여 줄 줄(계산기 timeline 라벨에 이 글자가 들어간 줄만) */
      rows: RegExp;
      href: string;
      linkLabel: string;
    }
  | {
      /** 매매: 잔금일부터 60일(지방세법 제20조 취득세, 부동산등기 특별조치법 제2조 소유권이전등기) */
      kind: "sale";
      label: string;
      href: string;
      linkLabel: string;
    };

export type HeroSituation = {
  id: string;
  /** 칩에 보이는 상황 */
  chip: string;
  /** 칩 아래 작은 업무명 */
  service: string;
  title: string;
  steps: readonly [string, string, string];
  tool?: HeroSituationTool;
  /** 날짜 도구가 없을 때 대신 보여 줄 도구 링크 */
  toolLink?: { href: string; label: string };
  docGroup: ConsultDocGroup;
  preset: ConsultSituationId;
  guide: { href: string; label: string };
  /** 같은 상황에서 바로 갈 다른 담당 페이지(안내 링크 옆에 작게) */
  moreGuides?: readonly { href: string; label: string }[];
  /** 이 상황을 고른 방문자에게 "이어 보기" 카드를 보여 줄 업무 페이지(주소를 풀어 쓴 경로에 대해 검사) */
  resumeOn: RegExp;
};

export const HERO_SITUATIONS: readonly HeroSituation[] = [
  {
    id: "inherit",
    chip: "가족이 돌아가셨어요",
    service: "상속등기·상속포기·한정승인",
    title: "가족이 돌아가셨다면, 상속은 이 순서로 시작합니다",
    steps: [
      "가족관계증명서·등기부등본으로 상속인과 재산을 확인합니다.",
      "빚이 있는지 조회한 뒤 상속포기·한정승인·상속등기 가운데 방향을 정합니다.",
      "상속인끼리 재산 나눌 방법을 협의하고 상속등기를 신청합니다.",
    ],
    tool: {
      kind: "calculator",
      calculatorType: "inheritance-registration-deadline",
      field: "deathDate",
      label: "돌아가신 날",
      allowFuture: false,
      rows: /상속포기·한정승인 신고 기한|상속 취득세 신고·납부 기한/,
      href: "/tools/inheritance-registration-deadline",
      linkLabel: "상속 기한 계산기에서 자세히",
    },
    docGroup: "inheritance",
    preset: "family-passed",
    guide: { href: "/부산상속법무사", label: "부산 상속 법무사 안내 보기" },
    // 2026-12-27: 네이버가 상속 검색어 두 개에 홈을 고른다 — 홈에서 상속 담당 페이지로 바로 갈 수 있게 한다.
    moreGuides: [
      { href: "/부산상속포기", label: "상속포기" },
      { href: "/부산한정승인", label: "한정승인" },
      { href: "/부산상속등기", label: "상속등기" },
    ],
    resumeOn: /상속|한정승인|inheritance/,
  },
  {
    id: "property",
    chip: "집을 사고팔았어요",
    service: "부동산 소유권이전등기",
    title: "부동산을 사고팔았다면, 잔금일부터 60일입니다",
    steps: [
      "매매계약서·등기부등본으로 부동산과 당사자를 확인합니다.",
      "잔금일부터 60일 안에 취득세를 신고·납부합니다.",
      "같은 60일 안에 소유권이전등기를 신청합니다.",
    ],
    tool: {
      kind: "sale",
      label: "잔금일",
      href: "/소유권이전등기기한",
      linkLabel: "소유권이전등기 기한 자세히",
    },
    docGroup: "real-estate",
    preset: "real-estate-trade",
    guide: { href: "/부산부동산등기", label: "부동산등기 안내 보기" },
    resumeOn: /소유권|부동산|매매|ownership|real-estate/,
  },
  {
    id: "company",
    chip: "임원이 바뀌었어요",
    service: "법인 변경등기",
    title: "임원이 바뀌었다면, 변경일부터 2주 안에 등기합니다",
    steps: [
      "등기부등본·정관으로 결의 요건을 확인합니다.",
      "주주총회·이사회 의사록과 취임승낙서를 준비합니다.",
      "변경일부터 2주 안에 변경등기를 신청합니다. 늦으면 과태료가 나올 수 있습니다.",
    ],
    tool: {
      kind: "calculator",
      calculatorType: "director-change-penalty",
      field: "changeDate",
      label: "임원 변경일",
      allowFuture: true,
      rows: /등기 신청 참고 기한/,
      href: "/tools/director-change-penalty-deadline",
      linkLabel: "임원변경 기한 계산기에서 자세히",
    },
    docGroup: "corporate",
    preset: "corporate",
    guide: { href: "/부산법인등기", label: "법인등기 안내 보기" },
    resumeOn: /법인|임원|대표이사|본점|director|corporate/,
  },
  {
    id: "lease",
    chip: "전세금이 걱정돼요",
    service: "임차권등기명령",
    title: "전세금을 돌려받지 못할까 걱정된다면",
    steps: [
      "전세계약서·확정일자·보증금 이체 내역을 확인합니다.",
      "임대인 등기부등본으로 근저당·경매 여부를 봅니다.",
      "만료 뒤에도 돌려받지 못하면 임차권등기명령을 검토합니다.",
    ],
    tool: {
      kind: "calculator",
      calculatorType: "jeonse-deposit-timeline",
      field: "leaseEndDate",
      label: "전세 계약 만료일",
      allowFuture: true,
      rows: /.+/,
      href: "/tools/jeonse-deposit-timeline",
      linkLabel: "보증금 대응 일정 자세히",
    },
    docGroup: "jeonse",
    preset: "jeonse-deposit",
    guide: { href: "/부산임차권등기명령", label: "임차권등기명령 안내 보기" },
    resumeOn: /임차|전세|보증금|jeonse|lease/,
  },
  {
    id: "debt",
    chip: "빚 때문에 힘들어요",
    service: "개인회생·파산",
    title: "빚이 감당하기 어렵다면, 먼저 정리할 것",
    steps: [
      "빚 목록(금융기관·금액)과 소득·재산 자료를 모읍니다.",
      "개인회생은 소득·생계비·변제계획 자료가, 파산은 지급불능·재산 자료가 더 중요합니다.",
      "신청서와 첨부 서류를 갖춰 관할 법원에 신청합니다.",
    ],
    toolLink: { href: "/tools/rehab-income-debt-check", label: "소득·채무로 먼저 점검해 보기" },
    docGroup: "rehab",
    preset: "rehab-bankruptcy",
    guide: { href: "/개인회생파산", label: "개인회생·파산 안내 보기" },
    resumeOn: /회생|파산|채무|rehab|bankrupt/,
  },
];

/** 계산기는 "2027년 3월 31일"처럼 한국어 날짜를 돌려준다 */
export function parseKrDate(text?: string): Date | null {
  if (!text) return null;
  const m = /(\d{4})\s*년\s*(\d{1,2})\s*월\s*(\d{1,2})\s*일/.exec(text);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}

/** 날짜 입력칸 값(연-월-일). 없는 날짜(2월 30일 등)는 받지 않는다 */
export function parseYmd(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(y, mo - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d || y < 1900) return null;
  return date;
}

/**
 * 매매: 잔금일 다음 날부터 60일째(초일 불산입). 마지막 날이 토·일요일이면 그다음 월요일.
 * 취득세(지방세법 제20조)와 소유권이전등기(부동산등기 특별조치법 제2조) 모두 잔금일부터 60일이다.
 */
export function saleDeadline(base: Date): Date {
  const end = new Date(base);
  end.setDate(end.getDate() + 60);
  while (end.getDay() === 0 || end.getDay() === 6) end.setDate(end.getDate() + 1);
  return end;
}

/** 상담 창에 함께 넘길 한 줄 — 고른 상황과, 기한을 봤다면 넣은 날짜 */
export function situationInquiryNote(situation: HeroSituation, input?: string): string {
  const date = input && situation.tool ? ` · ${situation.tool.label} ${input}` : "";
  return `홈에서 고른 상황 — ${situation.chip}${date}`;
}
