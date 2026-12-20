import { imagePaths, type SiteImageAsset } from "@/lib/site-images";

export type LawyerLecture = {
  date: string;
  title: string;
  image: SiteImageAsset;
  href: string;
};

/** 언론·활동 강의 후기 카드 → 확인된 강의이력 상세. 일자만으로 특정하기 어려운 글은 이력 목록으로 연결합니다. */
const lectureHistoryHrefByDate: Record<string, string> = {
  "2026-06-20": "/강의이력/busan-self-support-jeonse-prevention",
  "2026-06-07": "/강의이력/busan-citizen-library-week-1",
  "2026-05-24": "/강의이력/yangsan-jeil-high-career-talk",
  "2026-04-12": "/강의이력/busan-citizen-library-week-4",
  "2026-01-30": "/강의이력/youth-money-property-dispute",
  "2026-01-25": "/강의이력",
  "2026-01-15": "/강의이력/youth-jeonse-legal-education",
  "2025-09-26": "/강의이력/youth-jeonse-most-sought",
  "2025-09-01": "/강의이력/youth-jeonse-offline-session",
  "2025-08-31": "/강의이력/youth-digital-law-guide",
  "2025-08-20": "/강의이력/youth-jeonse-vaccination",
  "2025-08-01": "/강의이력/youth-mistake-crime-lecture",
  "2025-07-26": "/강의이력/youth-life-law-basics",
  "2025-07-02": "/강의이력/youth-housing-contract-guide",
};

export const lawyerLecturesIntro = {
  title: "강의·강연",
  subtitle:
    "법무사·교사 자격을 바탕으로 일상의 법을 쉽게 풀어드리는 강의와 강연입니다.",
} as const;

const lectureEntries = [
  {
    date: "2026-06-20",
    title:
      "언제나 부산광역시자립지원전담기관 전세사기 예방 특강｜청년들의 첫 보금자리를 지키는 법",
    imagePath: imagePaths.lectureBusanSelfSupportJeonse,
  },
  {
    date: "2026-06-07",
    title:
      "부산 법무사가 알려주는 전·월세계약의 모든 것｜부산시민도서관 무료 법률특강 1주차를 마치며",
    imagePath: imagePaths.lectureHousingContractGuide,
  },
  {
    date: "2026-05-24",
    title: "부산 법무사 진로특강 후기｜양산제일고 학생들에게 전한 진로 이야기",
    imagePath: imagePaths.lectureYangsanHighSchool,
  },
  {
    date: "2026-04-12",
    title:
      "부산 법무사의 무료 법률강의 추천｜전세사기·생활분쟁 예방법 4주 완성",
    imagePath: imagePaths.lectureFourWeekComplete,
  },
  {
    date: "2026-01-30",
    title:
      "부산 청년을 위한 생활법률 특강 후기｜돈·부동산·관계 분쟁 미리 막는 방법",
    imagePath: imagePaths.lectureMoneyPropertyDispute,
  },
  {
    date: "2026-01-25",
    title:
      "부산 전세사기 예방 특강 후기｜해운대 수영동래 청년 전세계약·등기부등본부터 복...",
    imagePath: imagePaths.lectureHaeundaeSuyeongDongnae,
  },
  {
    date: "2026-01-15",
    title: "부산 전세사기 피하는 법률 교육 특강｜등기부등본? 확정일자는 어떻게?",
    imagePath: imagePaths.lectureJeonseLegalEducation,
  },
  {
    date: "2025-09-26",
    title: "부산 전세사기 청년들이 가장 많이 찾은 예방 강의 후기",
    imagePath: imagePaths.lectureYouthMostSoughtJeonse,
  },
  {
    date: "2025-09-01",
    title:
      "[법률강의] 부산 법무사의 청년 전세사기 예방특강 오프라인 강의 성료",
    imagePath: imagePaths.lectureYouthJeonsePrevention,
  },
  {
    date: "2025-08-31",
    title:
      "[법률강의] 온라인 세상에서 살아남기 - 부산 청년 디지털 법률 가이드 후기",
    imagePath: imagePaths.lectureOnlineSurvival,
  },
  {
    date: "2025-08-20",
    title:
      "[법률강의] 청년 전세사기 예방접종 - 부산 법무사가 진행하는 무료 강의 안내",
    imagePath: imagePaths.lectureJeonseVaccination,
  },
  {
    date: "2025-08-01",
    title:
      "[법률 강의] 청년을 위한 '실수로 범죄가 되는 순간들' 오프라인 강의 성료",
    imagePath: imagePaths.lectureMistakeCrime,
  },
  {
    date: "2025-07-26",
    title:
      "[법률 강의] 청년을 위한 '법 없이도 살 수 없어요' 오프라인 강의 성료",
    imagePath: imagePaths.lectureLawEssential,
  },
  {
    date: "2025-07-02",
    title:
      "[법률 강의] 청년을 위한 '주거계약 실전 가이드' 오프라인 강의 성료",
    imagePath: imagePaths.lectureHousingContractGuide,
  },
] as const;

function lectureAsset(src: string, title: string): SiteImageAsset {
  return {
    src,
    alt: title.length > 48 ? `${title.slice(0, 48)}…` : title,
    width: 800,
    height: 600,
  };
}

export const lawyerLectures: LawyerLecture[] = lectureEntries
  .map((entry) => ({
    date: entry.date,
    title: entry.title,
    image: lectureAsset(entry.imagePath, entry.title),
    href: lectureHistoryHrefByDate[entry.date] ?? "/강의이력",
  }))
  .sort((a, b) => b.date.localeCompare(a.date));

export function formatLectureDate(date: string): string {
  const [year, month, day] = date.split("-");
  return `${year}.${month}.${day}`;
}
