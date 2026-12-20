import { imagePaths, siteImages, type SiteImageAsset } from "@/lib/site-images";

export type ActivityHighlight = {
  title: string;
  body: string;
};

export type ActivityRole = {
  title: string;
  period: string;
  subtitle?: string;
  image?: SiteImageAsset;
  href?: string;
};

export type ExternalActivityItem = {
  id: string;
  category: string;
  title: string;
  subtitle: string;
  period: string;
  image: SiteImageAsset;
  /** 확인된 상세 페이지. 전용 기록이 있으면 그쪽으로, 없으면 소개·언론의 해당 안내로 잇는다. */
  href: string;
};

export type LawyerActivitySection = {
  id: "community" | "jobs" | "policy" | "external" | "education";
  title: string;
  subtitle: string;
  homeSummary: string;
  image: SiteImageAsset;
  highlights?: ActivityHighlight[];
  roles?: ActivityRole[];
};

export const lawyerExternalActivitiesIntro = {
  title: "대외활동",
  subtitle:
    "기업·공공기관과의 협력, 정책 자문, 지역사회 법률 지원 등 법률 전문가로서 지역과 함께하고 있습니다.",
} as const;

function activityImage(
  src: string,
  alt: string,
  width = 800,
  height = 600,
): SiteImageAsset {
  return { src, alt, width, height };
}

/** period 문자열에서 정렬용 시작일(YYYY-MM-DD) 추출 */
export function parseActivitySortKey(period: string): string {
  const head = period.replace(/\s*~\s*.*$/, "").trim();
  const dotted = head.match(/^(\d{4})\.(\d{1,2})(?:\.(\d{1,2}))?/);
  if (dotted) {
    const year = dotted[1];
    const month = dotted[2].padStart(2, "0");
    const day = (dotted[3] ?? "1").padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
  const yearOnly = head.match(/^(\d{4})$/);
  if (yearOnly) {
    return `${yearOnly[1]}-01-01`;
  }
  return "1970-01-01";
}

function sortExternalActivitiesByNewest(
  items: ExternalActivityItem[],
): ExternalActivityItem[] {
  return [...items].sort((a, b) => {
    const byDate = parseActivitySortKey(b.period).localeCompare(
      parseActivitySortKey(a.period),
    );
    if (byDate !== 0) return byDate;
    return a.title.localeCompare(b.title, "ko");
  });
}

const externalActivityEntries: ExternalActivityItem[] = [
  {
    id: "mou",
    category: "기업 협력",
    title: "명례일반산업단지 MOU",
    subtitle: "법률지원 협약 체결",
    period: "2025.06.26",
    href: "/명례산업단지법인등기",
    image: activityImage(
      imagePaths.activityMou,
      "명례일반산업단지 MOU 법률지원 협약",
    ),
  },
  {
    id: "lh",
    category: "공공기관",
    title: "LH · 부산창경 협업",
    subtitle: "청년·시민 법률 지원 프로그램",
    period: "2025.07 ~ 09",
    href: "/강의이력/lh-busan-ccei-life-law",
    image: activityImage(
      imagePaths.activityLhCollab,
      "LH 부산창조경제혁신센터 협업",
    ),
  },
  {
    id: "youth-space",
    category: "청년 지원",
    title: "해운대청년채움공간",
    subtitle: "청년 주거·디지털·창업·생활법률 특강",
    period: "2025 ~ 2026",
    href: "/강의이력/haeundae-youth-space-jeonse-2026-10-02",
    image: activityImage(
      imagePaths.activityYouthSpace,
      "해운대청년채움공간 법률 강의",
    ),
  },
  {
    id: "intl",
    category: "국제 교류",
    title: "나가사키 사법서사회",
    subtitle: "부산지방법무사회 협약 행사 사회·통역",
    period: "2025.07.02",
    href: "/media#community",
    image: activityImage(
      imagePaths.activityNagasaki,
      "나가사키 사법서사회 국제 교류",
    ),
  },
  {
    id: "award",
    category: "수상",
    title: "대한법무사협회장 표창",
    subtitle: "법무 업무 성실 수행·지역 기여",
    period: "2026.05.28",
    href: "/about#awards",
    image: siteImages.about.policy.barAssociationAward,
  },
  {
    id: "sentv-trend-hot-issue",
    category: "방송 출연",
    title: "서울경제TV ‘조영구의 트렌드 핫이슈’",
    subtitle: "상속·법인·부동산 실무와 상담 원칙 소개",
    period: "2026.09",
    href: "/media/sentv-trend-hot-issue-ahn-yoonjung",
    image: activityImage(
      imagePaths.activityTrendHotIssue,
      "서울경제TV 조영구의 트렌드 핫이슈 출연 — 다옴법무사사무소 안윤정 법무사",
      1200,
      675,
    ),
  },
  {
    id: "busan-jobs-meeting-2026",
    category: "정책 자문",
    title: "2026년 부산광역시 일자리위원회",
    subtitle: "위촉장 수여·민선9기 일자리대책 종합계획(안) 심의",
    period: "2026.12.11",
    href: "/media#jobs",
    image: siteImages.about.policy.busanJobsBanner,
  },
  {
    id: "busan-jobs-committee",
    category: "정책 자문",
    title: "부산광역시 일자리위원회",
    subtitle: "위원(민간위원 · 청년 분야)",
    period: "2026.12 ~ 2028.11",
    href: "/about#appointments",
    image: siteImages.about.policy.busanJobsCertificate,
  },
  {
    id: "youth-budget-unboxing",
    category: "정책 자문",
    title: "청년예산 언박싱 2027",
    subtitle: "청년자문단 참가 및 질의",
    period: "2026.08.28",
    href: "/media/kukinews-youth-budget-unboxing-2027",
    image: siteImages.about.policy.youthBudgetUnboxing,
  },
  {
    id: "budget-youth",
    category: "정책 자문",
    title: "기획예산처 1기 청년자문단",
    subtitle: "장관 임명 자문위원",
    period: "2026.06 ~ 2027.06",
    href: "/about#appointments",
    image: siteImages.about.policy.youthBudgetAdvisory,
  },
  {
    id: "busan-youth",
    category: "정책 자문",
    title: "부산광역시 청년정책조정위원회",
    subtitle: "전문가 자문위원",
    period: "2026.04 ~ 2028.04",
    href: "/about#appointments",
    image: siteImages.about.policy.busanYouthPolicy,
  },
  {
    id: "haeundae-policy-meeting-2026",
    category: "정책 자문",
    title: "해운대구 구정정책자문위원회 회의",
    subtitle: "2027년 업무계획·'해운대다움' 구상사업 검토",
    period: "2026.11.16",
    href: "/about#appointments",
    image: siteImages.about.policy.haeundaePlan2027,
  },
  {
    id: "haewoondae-policy",
    category: "정책 자문",
    title: "해운대구구정 정책자문위원회",
    subtitle: "자문위원",
    period: "2025.10 ~ 2027.10",
    href: "/about#appointments",
    image: siteImages.about.policy.haewoondaePolicy,
  },
  {
    id: "peace-unification",
    category: "정책 자문",
    title: "민주평화통일자문회의",
    subtitle: "자문위원",
    period: "2025.11 ~ 2027.11",
    href: "/about#appointments",
    image: siteImages.about.policy.peaceUnification,
  },
  {
    id: "east-court-counseling",
    category: "공익 상담",
    title: "동부지원 무료법률상담",
    subtitle: "부산지방법무사회",
    period: "2025.08 ~",
    href: "/media#community",
    image: activityImage(
      imagePaths.thumbEastDistrictCourt,
      "부산지방법원 동부지원 무료법률상담",
    ),
  },
  {
    id: "citizen-jury",
    category: "시민 참여",
    title: "부산시민배심원단",
    subtitle: "시민배심원 활동",
    period: "2025.10",
    href: "/media#policy",
    image: siteImages.about.policy.citizenJury,
  },
];

export const lawyerExternalActivities =
  sortExternalActivitiesByNewest(externalActivityEntries);

function externalActivitiesToRoles(): ActivityRole[] {
  return lawyerExternalActivities.map((item) => ({
    title: item.title,
    period: item.period,
    subtitle: item.subtitle,
    image: item.image,
    href: item.href,
  }));
}

export const lawyerQualifications = [
  "법무사",
  "공인중개사",
  "신용관리사",
  "직업상담사 2급",
  "중등학교정교사 2급",
  "교육대학원 석사",
  "부산대 행정대학원 석사 과정(재학)",
  "대한법무사협회장 표창 (2026.05.28)",
] as const;

export type LawyerQualificationCategory = "license" | "education" | "award";

export type LawyerQualificationItem = {
  title: string;
  detail?: string;
  category: LawyerQualificationCategory;
};

export const lawyerQualificationItems: LawyerQualificationItem[] = [
  { title: "법무사", detail: "법원행정처 · 2025.02.05", category: "license" },
  { title: "공인중개사", detail: "2021.12.13", category: "license" },
  { title: "신용관리사", detail: "2024.09.19", category: "license" },
  { title: "직업상담사 2급", detail: "2019.08.16", category: "license" },
  {
    title: "중등학교정교사 2급",
    detail: "교육부 · 2016.02.01",
    category: "education",
  },
  {
    title: "부산대 행정대학원 석사 과정",
    detail: "행정학과 재학 · 2026.03 ~",
    category: "education",
  },
  {
    title: "교육대학원 석사",
    detail: "신라대 · 2016.08",
    category: "education",
  },
  {
    title: "대한법무사협회장 표창",
    detail: "2026.05.28",
    category: "award",
  },
];

export const lawyerActivitySections: LawyerActivitySection[] = [
  {
    id: "community",
    title: "기업과 지역사회의 든든한 조력자",
    subtitle:
      "개인 법무를 넘어 지역 산업의 안정적인 성장을 위해 발로 뛰고 있습니다.",
    homeSummary:
      "기업 MOU·공공기관 협업·국제 법무 교류로 지역과 함께합니다.",
    image: siteImages.media.community,
    highlights: [
      {
        title: "기업 등기·법원 서류 지원",
        body: "기장 명례일반산업단지와 법률지원 협약(MOU, 2025.06.26)을 체결했으며, 기업의 등기·법원 제출 서류 업무와 관련한 상담을 하고 있습니다.",
      },
      {
        title: "공공기관 협업",
        body: "LH(한국토지주택공사), 부산창조경제혁신센터, 해운대청년채움공간, 부산청년 JOB카페 등 주요 기관과 협업하며 청년 및 지역 시민을 위한 법률 지원 체계를 구축하고 있습니다. 부산지방법원 동부지원 무료법률상담에도 참여합니다.",
      },
      {
        title: "국제 교류 가교",
        body: "부산지방법무사회와 나가사키 사법서사회 협약 행사(2025.07.02)에서 사회 및 일본어 통역을 맡아 국제 법무 교류의 가교 역할을 수행합니다.",
      },
    ],
  },
  {
    // 2026-12-11 위촉·첫 회의. 사실은 부산시 회의자료(심의자료·위원 명단)와 위촉장 기준.
    // 종합계획은 위원회 심의 뒤 공시되는 안(案)이라 바뀔 수 있음을 함께 적는다.
    id: "jobs",
    title: "부산광역시 일자리위원회 위원으로 활동합니다",
    subtitle:
      "2026년 12월 부산광역시 일자리위원회 위원(민간위원·청년 분야)으로 위촉되었습니다. 위촉기간은 2026년 12월 1일부터 2028년 11월 30일까지입니다.",
    homeSummary:
      "부산광역시 일자리위원회 위원으로 위촉되어 민선9기 일자리대책 종합계획(안) 심의에 참여했습니다.",
    image: siteImages.about.policy.busanJobsCertificate,
    highlights: [
      {
        title: "2026.12.11 위촉장 수여와 첫 회의",
        body: "부산시청 12층 소회의실2에서 열린 2026년 부산광역시 일자리위원회에서 신규 위원 위촉장을 받고, 민선9기 부산광역시 일자리대책 종합계획(안) 심의에 참여했습니다. 위원회는 부산시·관계 행정기관·시의회·경제계·노동계·출자출연기관과 분야별 전문가 등 20명으로 구성되며, 민간 위촉직 가운데 청년 분야 위원을 맡았습니다.",
      },
      {
        title: "심의한 종합계획(안)",
        body: "지역주도·미래산업·기업성장·청년정착·포용고용의 5대 전략 아래 청년 첫경력 보장제, 청년 장기근속·주거 지원, 창업·벤처 지원, 소상공인 경영안정 지원 같은 사업이 담겼습니다. 위원회 심의와 의견 반영을 거쳐 공시되는 안이라 세부 내용은 바뀔 수 있습니다.",
      },
      {
        title: "법무사가 일자리 논의에 보태는 것",
        body: "사무실과 강의 현장에서 청년 창업자의 법인설립등기, 사회 초년생의 전·월세 계약처럼 일을 시작하며 처음 마주하는 절차를 자주 봅니다. 지원 제도가 있어도 서류와 절차가 어려우면 쓰이지 못하는 만큼, 청년과 소상공인이 실제로 이용할 수 있는 절차인지 현장의 시선으로 의견을 내겠습니다.",
      },
    ],
    roles: [
      {
        title: "일자리위원회 위원 위촉장",
        subtitle: "다옴법무사사무소 법무사 안윤정",
        period: "위촉기간 2026.12.1 ~ 2028.11.30",
        image: siteImages.about.policy.busanJobsCertificate,
        href: "/about#appointments",
      },
      {
        title: "신규 위원 위촉 기념사진",
        subtitle: "부산시청 12층 소회의실2",
        period: "2026.12.11",
        image: siteImages.about.policy.busanJobsGroupPhoto,
        href: "/media#jobs",
      },
      {
        title: "일자리대책 종합계획(안) 심의",
        subtitle: "질의응답·자유토론",
        period: "2026.12.11",
        image: siteImages.about.policy.busanJobsMeeting,
        href: "/media#jobs",
      },
      {
        title: "위원회 심의자료",
        subtitle: "민선9기 부산광역시 일자리대책 종합계획(안)",
        period: "2026.12.11",
        image: siteImages.about.policy.busanJobsMaterials,
        href: "/media#jobs",
      },
    ],
  },
  {
    // 2026-11-16 회의 참석 기록. 블로그 글(네이버)과 문장을 겹치지 않게 사실 중심으로 짧게 쓴다.
    // 사업 내용·일정은 회의 자료 기준이라 바뀔 수 있음을 함께 적는다.
    id: "policy",
    title: "현장의 절차를 지역 정책의 자리에서도 전합니다",
    subtitle:
      "해운대구 구정정책자문위원회 자문위원(2025.10 위촉)으로, 법무사 사무실에서 만나는 주민의 어려움을 지역 정책 논의에 보태고 있습니다.",
    homeSummary:
      "해운대구 구정정책자문위원으로 2027년도 업무계획 검토에 참여했습니다.",
    image: siteImages.about.policy.haeundaePolicyMeeting2026,
    highlights: [
      {
        title: "2026.11.16 해운대구 구정정책자문위원회 회의",
        body: "해운대구청 중회의실에서 열린 회의에 자문위원으로 참석해, 해운대구가 지난 4년간 추진한 주요 성과와 2027년도 업무계획을 함께 검토했습니다.",
      },
      {
        title: "2027년 '해운대다움' 구상사업",
        body: "송정동 대형버스 주차장 조성, 미디어 랜드마크 '해운대스퀘어', 대천공원 재정비, 반송공원 내 생활공원 조성처럼 주민 생활과 맞닿은 사업이 보고되었습니다. 사업 내용과 일정은 회의 자료 기준이며 이후 예산 심의 등에서 바뀔 수 있습니다.",
      },
      {
        title: "법무사가 정책 자리에서 묻는 것",
        body: "사무실에서는 좋은 제도가 있어도 서류·접수 기관·기한을 몰라 이용하지 못하는 분을 자주 만납니다. 정책 논의에서도 '주민이 실제로 이해하고 이용할 수 있는 절차인가'를 묻는 것이 실무자로서 보탤 수 있는 몫이라고 생각합니다. 부산대 행정대학원(재학)에서 배우는 정책 구조와 등기·상속 실무 경험을 함께 살리고 있습니다.",
      },
    ],
  },
  {
    id: "external",
    title: lawyerExternalActivitiesIntro.title,
    subtitle: lawyerExternalActivitiesIntro.subtitle,
    homeSummary:
      "기업 MOU·공공기관 협업부터 정책 자문·수상까지, 지역과 함께하는 활동입니다.",
    image: siteImages.media.policy,
    roles: externalActivitiesToRoles(),
  },
  {
    id: "education",
    title: "생활 속 법률, 쉽게 풀어드립니다",
    subtitle:
      "법무사·공인중개사·신용관리사·직업상담사 자격과 교사 자격을 갖춘 법률 에듀케이터입니다. 부산대 행정대학원 석사 과정(재학)으로 공공·정책 이해를 더하고 있습니다.",
    homeSummary:
      "박문각 유튜브 인터뷰부터 시민도서관·청년기관 특강까지, 일상의 법을 쉽게 전합니다.",
    image: siteImages.media.education,
    highlights: [
      {
        title: "실무 경험과 상담",
        body: "박문각 유튜브 합격 인터뷰(2025.03.29 촬영)를 통해 현실적인 수험법과 만점 공부법을 공유한 바 있습니다.",
      },
      {
        title: "맞춤형 강의",
        body: "부동산 등기·계약, 전세사기 예방, 금전 관계 분쟁, 형사 리스크 예방, 창업법률 등 일상의 법적 상황을 사례 중심으로 풀어냅니다.",
      },
      {
        title: "찾아가는 법률 교육",
        body: "시민도서관, 자립지원전담기관, 청년채움공간, 창원청년비전센터, 학교 등 생활 법률이 필요한 곳에 출강합니다.",
      },
    ],
  },
];

export const homeActivitiesIntro = {
  title: "개인 법무를 넘어, 지역과 함께",
  description:
    "의뢰인 한 분 한 분의 사건을 돌보는 것과 함께, 기업·공공기관·지역사회를 위한 법률 지원과 교육에도 힘쓰고 있습니다.",
} as const;
