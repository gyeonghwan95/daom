import { encodePublicSrc } from "@/lib/encode-public-src";
import {
  getVerifiedLectureHistory,
  isUmbrellaLectureEntry,
} from "@/data/lectures/history";
import { imagePaths } from "@/lib/site-images";
import type { AboutHeroSlide } from "@/lib/about-appeal";
import { getActivityPhotos, type ActivityPhoto } from "@/lib/activity-orbit";

export type SpeakerProofItem = {
  value: string;
  label: string;
  hint: string;
  href: string;
};

export type SpeakerJumpLink = {
  href: string;
  label: string;
};

export type SpeakerStrength = {
  title: string;
  body: string;
  proof: string;
};

export type SpeakerAudience = {
  id: string;
  label: string;
  who: string;
  need: string;
  offer: string;
  proofs: string[];
  links: { href: string; label: string }[];
  photo: { src: string; alt: string; caption: string };
};

export type SpeakerProcessStep = {
  step: string;
  title: string;
  body: string;
};

export type SpeakerCredentialHighlight = {
  name: string;
  detail: string;
};

export type SpeakerYearSummary = {
  year: number;
  lectureCount: number;
  institutionCount: number;
  cityCount: number;
  cities: string[];
};

function isNamedLectureInstitution(institution: string): boolean {
  return !institution.includes("대상 출강");
}

/** 해당 연도 확인 출강. 묶음 항목은 빼고, 기관 수는 이름이 남은 곳만 셉니다. */
export function getSpeakerYearSummary(year = 2026): SpeakerYearSummary {
  const all = getVerifiedLectureHistory();
  const entries = all.filter(
    (entry) =>
      (entry.year === year || entry.date?.includes(String(year))) &&
      !isUmbrellaLectureEntry(entry, all),
  );
  const namedInstitutions = new Set(
    entries
      .map((entry) => entry.institution)
      .filter(isNamedLectureInstitution),
  );
  const cities = [...new Set(entries.map((entry) => entry.city))];

  return {
    year,
    lectureCount: entries.length,
    institutionCount: namedInstitutions.size,
    cityCount: cities.length,
    cities,
  };
}

export const speakerCredentialHighlights: SpeakerCredentialHighlight[] = [
  { name: "법무사", detail: "현직 실무 · 등기·계약 서류" },
  { name: "중등학교 정교사 2급", detail: "차시·참여 설계" },
  { name: "교육대학원 석사", detail: "신라대학교 교육학과" },
  { name: "직업상담사 2급", detail: "진로·취업 상담 역량" },
];

function slide(src: string, caption: string, objectPosition?: string): AboutHeroSlide {
  return {
    src: encodePublicSrc(src),
    alt: caption,
    caption,
    objectPosition,
  };
}

/** 강사소개 첫 화면 — 확인된 강의 현장 사진만 사용합니다. */
export function getSpeakerHeroSlides(): {
  representative: AboutHeroSlide[];
  appeal: AboutHeroSlide[];
} {
  return {
    representative: [
      slide(imagePaths.lectureBusanEducationOffice261229Lecture, "부산광역시교육청 직원 특강"),
      slide(imagePaths.lectureNamsanHigh261222Lecture, "남산고 생활법률 특강"),
      slide(imagePaths.lectureMandukHigh261218Lecture, "만덕고 부동산 교육"),
      slide(imagePaths.lectureBusanCentralHigh261130Lecture, "부산중앙고 부동산 교육"),
      slide(imagePaths.lectureChangwonYouthVision, "창원청년비전센터 강의"),
      slide(imagePaths.lectureCitizenLibraryWeek1, "시민도서관 1회차"),
      slide(imagePaths.lectureSelfSupport261030Main, "자립지원전담기관 전세 교육"),
      slide(imagePaths.lectureBSquare260929, "비스퀘어 법인 실무 강의"),
      slide(imagePaths.lectureYouthSpace261002, "청년채움공간 전·월세 강의"),
    ],
    appeal: [
      slide(imagePaths.lectureYangsanHighSchool, "양산제일고 진로특강"),
      slide(imagePaths.lectureCitizenLibraryWeek2, "시민도서관 2회차"),
      slide(imagePaths.lectureSelfSupport260916, "자립지원 주거생활 법률"),
      slide(imagePaths.lectureSelfSupport260930, "자립지원 주거 분쟁 교육"),
      slide(imagePaths.lectureStartupLaw260716Lecturer, "청년채움공간 창업법률"),
      slide(imagePaths.lectureHousingContractGuide, "주거계약 실전 가이드"),
      slide(imagePaths.lectureCitizenLibraryWeek4, "시민도서관 야간 특강"),
      slide(imagePaths.lectureSelfSupport260724, "자립지원 일상분쟁 특강"),
    ],
  };
}

export function getSpeakerProof(): SpeakerProofItem[] {
  const year = getSpeakerYearSummary(2026);
  const repeat = getSpeakerRepeatInstitutions(2026)[0];
  const schools = getSpeakerSchools(2026);
  return [
    {
      value: `${year.lectureCount}회`,
      label: "2026년 출강",
      hint: "한 해 동안 확인된 강의",
      href: "#year-2026",
    },
    {
      value: `${year.institutionCount}곳`,
      label: "2026년 출강 기관",
      hint: `${year.cities.join("·")} · 학교·도서관·청년·창업`,
      href: "#history",
    },
    ...(repeat
      ? [
          {
            value: `${repeat.count}회`,
            label: "같은 기관 재섭외",
            hint: `${repeat.label.replace(/^부산광역시\s*/, "")} 2026년`,
            href: "#repeat",
          },
        ]
      : []),
    {
      value: `${schools.length}곳`,
      label: "2026년 고등학교 출강",
      hint: schools.join("·"),
      href: "#history",
    },
    {
      value: "1쪽",
      label: "강사 프로필",
      hint: "결재용 프로필·계획서",
      href: "#speaker-card",
    },
  ];
}

/** 대상별 담당자가 바로 확인할 수 있게, 학교·진로·도서관·자립·창업·경남 현장을 한 장씩 고릅니다. */
export const speakerFeaturedHistoryIds = [
  "busan-education-office-real-estate-2026-12-29",
  "namsan-high-school-life-law-2026-12-22",
  "yangsan-high-school-career-talk",
  "citizen-library-week-1",
  "busan-self-support-jeonse-survival-2026-10-30",
  "b-square-impact-scaleup-2026-09-29",
  "changwon-youth-vision-center",
] as const;

export const speakerJumps: SpeakerJumpLink[] = [
  { href: "#audience", label: "대상별 안내" },
  { href: "#classroom", label: "네 자격의 수업" },
  { href: "#year-2026", label: "2026년 출강" },
  { href: "#repeat", label: "다시 부른 기관" },
  { href: "#speaker-card", label: "강사 카드" },
  { href: "#curricula", label: "강의 예시" },
  { href: "#lecture-request", label: "강의 문의" },
];

export const speakerStrengths: SpeakerStrength[] = [
  {
    title: "강의만 하는 강사가 아니라, 실무를 하는 현직 법무사",
    body: "상속·부동산·법인등기와 계약 서류를 사무소에서 직접 다룹니다. 강의에서는 조문 나열보다 서명 전에 무엇을 확인하는지를 실제 서류 순서로 설명합니다.",
    proof: "법무사 자격 · 해운대·센텀 사무소 운영",
  },
  {
    title: "전세·임대차는 중개 실무와 등기 확인을 같이 봅니다",
    body: "공인중개사 자격으로 거래 현장을 알고, 법무사 실무로 등기부등본과 보증금 보호 절차를 연결합니다. 청년·자립준비청년 강의에서 이 확인 순서를 반복해 왔습니다.",
    proof: "공인중개사 · 자립지원전담기관·청년기관 출강",
  },
  {
    title: "할 수 있는 강의와 하지 않는 강의를 먼저 밝힙니다",
    body: "생활법률, 전세사기 예방, 계약, 창업·법인 기초, 법 관련 진로까지입니다. 법정의무교육, 리더십·마케팅, 세무·노무 강의는 맡지 않아 결재 단계에서 범위가 분명합니다.",
    proof: "확인된 출강 기록 · 강의 범위 공개",
  },
];

export const speakerAudiences: SpeakerAudience[] = [
  {
    id: "school",
    label: "학교·진로",
    who: "진로교사·비교과 담당",
    need: "직업인 특강인지, 학생 대상 생활법률인지부터 구분해야 합니다.",
    offer:
      "양산제일고등학교에서는 법무사 진로특강을, 남산·만덕·부산중앙고등학교 3학년에게는 생활법률·부동산 기초 교육을 진행했습니다. 교사 자격으로 차시 흐름을 맞춥니다.",
    proofs: [
      "양산제일고 법무사 진로특강",
      "남산고 3학년 생활법률 특강",
      "만덕고·부산중앙고 부동산 기초역량 강화교육",
    ],
    links: [
      { href: "/법무사진로특강", label: "진로특강 구성" },
      { href: "/학교법률교육", label: "학교 법률교육" },
      { href: "/강의이력/yangsan-jeil-high-career-talk", label: "양산제일고 기록" },
    ],
    photo: {
      src: imagePaths.lectureNamsanHigh261222Lecture,
      alt: "남산고등학교 3학년 대상 생활법률 특강 현장",
      caption: "남산고등학교 생활법률 특강 현장",
    },
  },
  {
    id: "youth",
    label: "청년·자립",
    who: "청년기관·자립지원 담당",
    need: "첫 계약 앞에서 바로 쓸 확인 순서가 필요합니다.",
    offer:
      "부산광역시 자립지원전담기관에서 전세사기 예방, 임대차, 주거 분쟁, 일상분쟁 교육을 여러 차례 진행했습니다. 해운대청년채움공간과 창원청년비전센터에서도 청년 대상 강의를 했습니다.",
    proofs: [
      "자립지원전담기관 전세·주거·일상분쟁 교육",
      "해운대청년채움공간 전·월세·창업법률",
      "창원청년비전센터 청년 생활법률",
    ],
    links: [
      { href: "/전세사기예방교육", label: "전세사기 예방교육" },
      { href: "/강의이력/busan-self-support-jeonse-survival-2026-10-30", label: "자립지원 최근 기록" },
      { href: "/강의이력/changwon-youth-vision-center", label: "창원 출강 기록" },
    ],
    photo: {
      src: imagePaths.lectureSelfSupport261030Main,
      alt: "부산광역시 자립지원전담기관 전세사기 예방 교육 현장",
      caption: "자립지원전담기관 전세사기 예방 교육 현장",
    },
  },
  {
    id: "library",
    label: "도서관·시민",
    who: "도서관·평생학습 담당",
    need: "성인 수강생이 따라올 수 있는 생활 언어의 강의가 필요합니다.",
    offer:
      "부산광역시립시민도서관에서 전·월세계약, 생활 분쟁, 디지털·형사 예방, 종합 정리까지 회차형 생활법률 특강을 진행했습니다. 한 회 특강과 연속 과정 모두 협의합니다.",
    proofs: [
      "시민도서관 생활법률 1~4회차",
      "전·월세계약과 등기부등본 확인",
      "성인 야간 특강 진행",
    ],
    links: [
      { href: "/부산도서관법률특강", label: "도서관 법률특강" },
      { href: "/강의이력/busan-citizen-library-week-1", label: "1회차 기록" },
      { href: "/법률강의", label: "생활법률 특강" },
    ],
    photo: {
      src: imagePaths.lectureCitizenLibraryWeek1,
      alt: "부산광역시립시민도서관 생활법률 특강 1회차 현장",
      caption: "시민도서관 생활법률 특강 현장",
    },
  },
  {
    id: "startup",
    label: "창업·기업",
    who: "창업지원·기업 교육 담당",
    need: "법인설립과 계약에서 실무자가 확인할 지점이 필요합니다.",
    offer:
      "비스퀘어 임팩트 스케일업 과정에서 법인설립·등기 실무를, 해운대청년채움공간에서 창업법률 특강을 진행했습니다. 소송 전략이 아니라 설립·계약·기록의 기본을 다룹니다.",
    proofs: [
      "비스퀘어 법인설립·등기 실무",
      "청년채움공간 창업법률 특강",
      "계약·권한·기록 점검",
    ],
    links: [
      { href: "/창업법률교육", label: "창업 법률교육" },
      { href: "/기업법률교육", label: "기업 법률 특강" },
      { href: "/강의이력/b-square-impact-scaleup-2026-09-29", label: "비스퀘어 기록" },
    ],
    photo: {
      src: imagePaths.lectureBSquare260929,
      alt: "비스퀘어 임팩트 스케일업 마스터 클래스 강의 현장",
      caption: "비스퀘어 법인설립·등기 실무 강의 현장",
    },
  },
  {
    id: "admin",
    label: "결재·행정",
    who: "강사 섭외·결재 담당",
    need: "프로필 한 장, 강의계획서, 자격 근거가 먼저 필요합니다.",
    offer:
      "문의에 강의계획서·강사 프로필이 필요하다고 적어 주시면 1쪽 프로필과 강의 개요를 보내 드립니다. 주민등록번호·통장 사본은 공개 페이지에 싣지 않고, 기관 안내에 따라 따로 제출합니다.",
    proofs: [
      "인쇄용 강사 프로필 1쪽",
      "기관 양식 또는 기본 강의계획서",
      "확인된 자격·출강만 기재",
    ],
    links: [
      { href: "#profile", label: "제공 서류 보기" },
      { href: "#credentials", label: "자격 확인" },
      { href: "#lecture-request", label: "프로필 요청" },
    ],
    photo: {
      src: imagePaths.lectureCitizenLibraryWeek4,
      alt: "부산광역시립시민도서관 생활법률 특강 현장",
      caption: "결재 전에 확인할 수 있는 실제 강의 현장",
    },
  },
];

export const speakerProcess: SpeakerProcessStep[] = [
  {
    step: "01",
    title: "대상·주제·시간을 알려 주세요",
    body: "학교, 청년기관, 도서관, 창업 과정처럼 대상이 정해지면 그에 맞는 확인 순서로 구성을 잡습니다.",
  },
  {
    step: "02",
    title: "프로필과 강의계획서를 맞춰 드립니다",
    body: "결재에 필요하면 1쪽 강사 프로필과 강의 개요를 보내고, 기관 양식이 있으면 그 칸에 맞춰 적습니다.",
  },
  {
    step: "03",
    title: "현장 또는 온라인으로 진행합니다",
    body: "부산·경남 인근은 대면 출강을 기본으로 하고, 그 밖의 지역은 온라인 강의를 먼저 제안합니다.",
  },
  {
    step: "04",
    title: "강의 후 자료를 남깁니다",
    body: "요청하시면 사후 자료 PDF를 드리고, 다음 회차가 있으면 앞 회차에서 나온 질문을 반영합니다.",
  },
];

/* ─────────────── 강사소개 2026-12-26 개편: 네 자격·한 차시·다시 부른 기관 ─────────────── */

export type SpeakerCredentialKey = "lawyer" | "teacher" | "master" | "counselor";

export type SpeakerCredentialRole = {
  key: SpeakerCredentialKey;
  /** 자격 이름(공식) */
  name: string;
  /** 짧은 이름 — 배지·수업 칸 표시 */
  short: string;
  /** 취득·졸업 연월(lawyer-profile.ts 기준) */
  since: string;
  issuer: string;
  /** 강의에서 맡는 일 한 줄 */
  role: string;
  /** 강의에서 실제로 보이는 모습 */
  inClass: string;
};

/** 네 자격이 강의에서 하는 일 — 연월·발급처는 lawyer-profile.ts lawyerCredentials와 같다 */
export const speakerCredentialRoles: SpeakerCredentialRole[] = [
  {
    key: "lawyer",
    name: "법무사",
    short: "법무사",
    since: "2025.02",
    issuer: "법원행정처",
    role: "내용이 정확합니다",
    inClass: "등기부등본·계약서·내용증명 같은 실제 서류를 화면에 띄워, 서명 전에 볼 칸을 짚어 줍니다.",
  },
  {
    key: "teacher",
    name: "중등학교 정교사 2급",
    short: "교사 자격",
    since: "2016.02",
    issuer: "교육부",
    role: "수업이 흘러갑니다",
    inClass: "도입·활동·정리를 차시 안에 나누고, 퀴즈와 사례 토론으로 학생이 끝까지 따라오게 운영합니다.",
  },
  {
    key: "master",
    name: "교육대학원 석사(교육학)",
    short: "교육학 석사",
    since: "2016.08",
    issuer: "신라대학교 교육대학원",
    role: "대상에 맞춰 설계합니다",
    inClass: "대상의 나이와 사전 지식에 맞춰 학습 목표를 먼저 정하고, 마지막에 무엇을 기억할지 세 문장으로 정리합니다.",
  },
  {
    key: "counselor",
    name: "직업상담사 2급",
    short: "직업상담사",
    since: "2019.08",
    issuer: "한국산업인력공단",
    role: "진로 질문에 답합니다",
    inClass: "법무사가 되는 길, 법 관련 직업의 하루, 첫 일자리 계약까지 상담하듯 질문을 받습니다.",
  },
];

export type SpeakerLessonStep = {
  time: string;
  title: string;
  detail: string;
  by: SpeakerCredentialKey[];
};

/**
 * 한 차시(50분) 예시 — 남산고등학교 3학년 생활법률 특강(2026-12-22) 실제 구성을 차시 단위로 나눠 본 것.
 * 시간 배분은 예시이며, 기관 시간표에 맞춰 조정한다(화면에도 그렇게 밝힌다).
 */
export const speakerLessonPlan: SpeakerLessonStep[] = [
  {
    time: "0–5분",
    title: "OX 퀴즈로 생각 열기",
    detail: "성년이 되면 무엇이 달라지는지, 통장을 빌려줘도 되는지 손을 들어 답합니다.",
    by: ["teacher", "master"],
  },
  {
    time: "5–15분",
    title: "성년과 계약, 서명 전 조건",
    detail: "총액·기간·해지 방법을 실제 계약서 화면에서 짚습니다.",
    by: ["lawyer"],
  },
  {
    time: "15–25분",
    title: "첫 알바 근로계약서와 임금",
    detail: "근로계약서에서 볼 칸과, 임금을 받지 못했을 때 확인할 순서입니다.",
    by: ["lawyer", "counselor"],
  },
  {
    time: "25–35분",
    title: "친구 사이 돈거래와 기록",
    detail: "송금 메모·대화 기록을 남기는 법, 돌려받으려다 문제가 되는 말을 사례로 봅니다.",
    by: ["lawyer", "teacher"],
  },
  {
    time: "35–43분",
    title: "SNS·고액 알바 제안 가려내기",
    detail: "단톡방 사례와 '쉬운 돈' 제안을 두고 짝과 함께 판단해 봅니다.",
    by: ["teacher", "lawyer"],
  },
  {
    time: "43–50분",
    title: "세 문장 정리와 진로 질문",
    detail: "'말보다 기록', '서명 전 조건', '쉬운 돈은 없다'로 정리하고 법 관련 진로 질문을 받습니다.",
    by: ["master", "counselor"],
  },
];

export type SpeakerRepeatInstitution = {
  institution: string;
  /** 화면에 쓰는 짧은 이름 */
  label: string;
  count: number;
  /** 다녀온 달(오래된 순) — 한 달에 두 번 이상이면 'n월 2회' */
  months: string[];
  /** 무엇을 했는지 한 줄 */
  note: string;
  href: string;
};

const REPEAT_LABEL: Record<string, { label: string; note: string; href: string }> = {
  "부산광역시 자립지원전담기관": {
    label: "부산광역시 자립지원전담기관",
    note: "전세사기 예방 → 일상분쟁 → 주거생활 → 주거 분쟁 → 전세 생존법으로 이어진 연속 교육",
    href: "/강의이력/busan-self-support-jeonse-survival-2026-10-30",
  },
  "부산광역시립시민도서관": {
    label: "부산광역시립시민도서관",
    note: "전·월세계약, 분쟁 예방, 디지털 예방, 종합 정리까지 4회차 연속 특강",
    href: "/강의이력/busan-citizen-library-week-1",
  },
  해운대청년채움공간: {
    label: "해운대청년채움공간",
    note: "창업법률 특강에 이어 청년 전·월세 계약 강의",
    href: "/강의이력/haeundae-youth-space-startup-law-2026-07",
  },
};

function monthOf(date: string | undefined): string | null {
  const m = /^\d{4}-(\d{2})/.exec(date ?? "");
  return m ? `${Number(m[1])}월` : null;
}

/** 같은 해에 두 번 이상 다시 부른 기관 — 섭외 담당자가 가장 믿는 신호(재섭외) */
export function getSpeakerRepeatInstitutions(year = 2026): SpeakerRepeatInstitution[] {
  const all = getVerifiedLectureHistory();
  const entries = all.filter(
    (entry) =>
      (entry.year === year || entry.date?.includes(String(year))) &&
      !isUmbrellaLectureEntry(entry, all) &&
      isNamedLectureInstitution(entry.institution),
  );
  const groups = new Map<string, typeof entries>();
  for (const entry of entries) {
    const list = groups.get(entry.institution) ?? [];
    list.push(entry);
    groups.set(entry.institution, list);
  }
  return [...groups.entries()]
    .filter(([, list]) => list.length >= 2)
    .map(([institution, list]) => {
      const meta = REPEAT_LABEL[institution];
      const perMonth = new Map<string, number>();
      for (const m of list.map((entry) => entry.date ?? "").sort().map(monthOf)) {
        if (m) perMonth.set(m, (perMonth.get(m) ?? 0) + 1);
      }
      const months = [...perMonth].map(([m, n]) => (n > 1 ? `${m} ${n}회` : m));
      return {
        institution,
        label: meta?.label ?? institution,
        count: list.length,
        months,
        note: meta?.note ?? `${year}년 ${list.length}회 출강`,
        href: meta?.href ?? `/강의이력/${list[0].slug}`,
      };
    })
    .sort((a, b) => b.count - a.count);
}

/** 해당 연도 출강한 학교 이름(짧게) — "고등학교 4곳" 근거 */
export function getSpeakerSchools(year = 2026): string[] {
  const all = getVerifiedLectureHistory();
  return [
    ...new Set(
      all
        .filter((entry) => entry.institutionType === "school" && (entry.year === year || entry.date?.includes(String(year))))
        .map((entry) => entry.institution.replace(/등학교$/, "").replace(/고$/, "") + "고"),
    ),
  ];
}

const INSTITUTION_KIND_LABEL: Partial<Record<string, string>> = {
  school: "학교",
  library: "도서관",
  "youth-center": "청년기관",
  "startup-support": "창업지원",
  welfare: "자립지원",
  other: "청년·시민",
};

/** 짧은 제목에 기관 이름이 없으면 앞에 붙인다(예: 비스퀘어 · 임팩트 스케일업 …) */
function withInstitution(title: string, institution: string | undefined): string {
  if (!institution || !isNamedLectureInstitution(institution)) return title;
  const name = institution.replace(/^부산광역시립?\s*/, "");
  return title.includes(name.slice(0, 3)) ? title : `${name} · ${title}`;
}

/**
 * 강사소개 '2026년 출강 여정' 무대 — 그해 강의 사진을 오래된 순으로.
 * 무대(AboutJourney)는 photo.year를 뒤 배경 큰 글자·눈금 이름으로 쓰므로 여기서는 'n월'을 넣는다.
 */
export function getSpeakerYearPhotos(year = 2026): ActivityPhoto[] {
  const history = getVerifiedLectureHistory();
  const bySlug = new Map(history.map((entry) => [`/강의이력/${entry.slug}`, entry]));
  return getActivityPhotos(200)
    .filter((photo) => photo.kind === "lecture" && photo.year === String(year))
    .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
    .map((photo) => {
      const entry = bySlug.get(photo.href);
      const month = monthOf(photo.sortKey) ?? photo.year;
      return {
        ...photo,
        year: month,
        kindLabel: (entry && INSTITUTION_KIND_LABEL[entry.institutionType]) ?? photo.kindLabel,
        title: withInstitution(photo.title, entry?.institution),
      };
    });
}

export type LectureInstitutionTrail = {
  institution: string;
  /** 오래된 순 */
  items: { slug: string; title: string; month: string; current: boolean }[];
  /** 지금 기록이 몇 번째인지(1부터) */
  position: number;
};

/**
 * 강의 이력 상세 — 같은 기관에서 이어진 강의(2회 이상일 때만).
 * 날짜가 같은 회차(도서관 1~4회차처럼 '2026-06')는 데이터에 적힌 순서를 그대로 지킨다(정렬이 안정적이므로).
 */
export function getLectureInstitutionTrail(entry: LectureHistoryEntryLike): LectureInstitutionTrail | null {
  if (!isNamedLectureInstitution(entry.institution)) return null;
  const all = getVerifiedLectureHistory();
  const list = all
    .filter((item) => item.institution === entry.institution && !isUmbrellaLectureEntry(item, all))
    .sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));
  if (list.length < 2) return null;
  const items = list.map((item) => ({
    slug: item.slug,
    title: item.shortTitle ?? item.title,
    month: shortDate(item.date),
    current: item.slug === entry.slug,
  }));
  const position = items.findIndex((item) => item.current) + 1;
  return position ? { institution: entry.institution, items, position } : null;
}

type LectureHistoryEntryLike = { slug: string; institution: string };

/** 2026-09-16 → 9.16 · 2026-06 → 6월 · 그 밖은 그대로 */
function shortDate(date: string | undefined): string {
  const m = /^\d{4}-(\d{2})(?:-(\d{2}))?/.exec(date ?? "");
  if (!m) return date ?? "";
  return m[2] ? `${Number(m[1])}.${Number(m[2])}` : `${Number(m[1])}월`;
}
