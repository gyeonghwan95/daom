import { imagePaths } from "@/lib/site-images";
import type { LectureTargetPhoto } from "@/lib/lectures/target-types";

/** 실제 강의 현장 사진만 사용한다. 생성 이미지·합성 이미지는 넣지 않는다. */
export const targetPhotos = {
  citizenWeek1: {
    src: imagePaths.lectureCitizenLibraryWeek1,
    alt: "부산광역시립시민도서관 생활법률 특강 1회차에서 등기부등본 보는 법을 설명하는 안윤정 법무사",
    caption: "부산광역시립시민도서관 생활법률 특강 1회차 · 전·월세계약 (2026.06) 실제 현장",
    width: 966,
    height: 725,
  },
  citizenWeek2: {
    src: imagePaths.lectureCitizenLibraryWeek2,
    alt: "부산광역시립시민도서관 생활법률 특강 2회차 생활 분쟁 예방 강의 현장",
    caption: "부산광역시립시민도서관 생활법률 특강 2회차 · 생활 분쟁 예방 (2026.06) 실제 현장",
    width: 966,
    height: 609,
  },
  citizenWeek3: {
    src: imagePaths.lectureCitizenLibraryWeek3,
    alt: "부산광역시립시민도서관 야간 생활법률 특강에서 강의하는 안윤정 법무사",
    caption: "부산광역시립시민도서관 4회 연속 생활법률 특강 (2026) 실제 현장",
    width: 966,
    height: 747,
  },
  youthSpace: {
    src: imagePaths.activityYouthSpace,
    alt: "해운대청년채움공간에서 청년 대상으로 강의하는 안윤정 법무사",
    caption:
      "해운대청년채움공간 청년 대상 출강 현장. 기업 사내 강연 사진은 기관 동의가 확인된 경우에만 게시합니다.",
    width: 966,
    height: 543,
  },
  haeundaeJobCafe: {
    src: imagePaths.lectureHaeundaeSuyeongDongnae,
    alt: "해운대 청년 JOB성장카페에서 청년 대상 전세계약·등기부 강의를 하는 안윤정 법무사",
    caption:
      "해운대 청년 JOB성장카페 청년 대상 전세계약·등기부 강의 현장. 대학교 내부 강의 사진이 아닙니다.",
    width: 966,
    height: 725,
  },
  moneyDispute: {
    src: imagePaths.lectureMoneyPropertyDispute,
    alt: "해운대·수영·동래 청년 대상 돈·부동산·관계 분쟁 예방 특강 현장",
    caption: "해운대·수영·동래 청년 대상 돈·부동산·관계 분쟁 예방 특강 (2026.01) 실제 현장",
    width: 966,
    height: 725,
  },
  yangsan: {
    src: imagePaths.lectureYangsanHighSchool,
    alt: "양산제일고등학교 학생들에게 법무사 진로특강을 하는 안윤정 법무사",
    caption: "양산제일고등학교 법무사 진로특강 (2026.05.21) 실제 현장",
    width: 966,
    height: 725,
  },
  mistakeCrime: {
    src: imagePaths.lectureMistakeCrime,
    alt: "청년 대상 ‘실수로 범죄가 되는 순간들’ 생활법률 강의 현장",
    caption:
      "청년 대상 ‘실수로 범죄가 되는 순간들’ 강의 (2025.08) 실제 현장. 고등학교 내부 사진이 아닙니다.",
    width: 966,
    height: 724,
  },
  selfSupportJeonse: {
    src: imagePaths.lectureBusanSelfSupportJeonse,
    alt: "부산광역시 자립지원전담기관 전세사기 예방 특강 현장",
    caption: "부산광역시 자립지원전담기관 전세사기 예방 특강 (2026.05.22) 실제 현장",
    width: 966,
    height: 725,
  },
  busanEducationOffice: {
    src: imagePaths.lectureBusanEducationOffice261229Lecture,
    alt: "부산광역시교육청 별관 중회의실에서 직원들에게 부동산 생활법률을 강의하는 안윤정 법무사",
    caption: "부산광역시교육청 직원 부동산 특강 (2026.12.29) 실제 현장",
    width: 1600,
    height: 900,
  },
  busanEducationOfficeRoom: {
    src: imagePaths.lectureBusanEducationOffice261229Room,
    alt: "부산광역시교육청 회의실에 둘러앉아 부동산 특강을 듣는 직원들의 뒷모습",
    caption: "부산광역시교육청 별관 중회의실 90분 특강 (2026.12.29)",
    width: 1600,
    height: 900,
  },
  namsanHigh: {
    src: imagePaths.lectureNamsanHigh261222Lecture,
    alt: "남산고등학교 도서관에서 3학년 학생들에게 스무 살 법률 첫걸음을 강의하는 안윤정 법무사",
    caption: "남산고등학교 3학년 생활법률 특강 (2026.12.22) 실제 현장",
    width: 1920,
    height: 1021,
  },
  namsanRoom: {
    src: imagePaths.lectureNamsanHigh261222Room,
    alt: "남산고등학교 도서관에서 생활법률 특강을 듣는 3학년 학생들과 강의하는 안윤정 법무사",
    caption: "남산고등학교 도서관 생활법률 특강 (2026.12.22)",
    width: 1600,
    height: 1200,
  },
  mandukHigh: {
    src: imagePaths.lectureMandukHigh261218Lecture,
    alt: "만덕고등학교 중강당에서 3학년 학생들에게 첫 집 계약을 강의하는 안윤정 법무사",
    caption: "만덕고등학교 3학년 부동산 기초역량 강화교육 (2026.12.18) 실제 현장",
    width: 1600,
    height: 901,
  },
  mandukHall: {
    src: imagePaths.lectureMandukHigh261218Hall,
    alt: "만덕고등학교 중강당을 가득 채운 3학년 학생들이 부동산 기초역량 강화교육을 듣는 모습",
    caption: "만덕고등학교 3학년 171명이 함께한 110분 교육 (2026.12.18)",
    width: 1600,
    height: 901,
  },
  busanCentralHigh: {
    src: imagePaths.lectureBusanCentralHigh261130Lecture,
    alt: "부산중앙고등학교 시청각실에서 3학년 학생들에게 첫 집 계약을 강의하는 안윤정 법무사",
    caption: "부산중앙고등학교 3학년 부동산 기초역량 강화교육 (2026.11.30) 실제 현장",
    width: 1008,
    height: 756,
  },
  busanCentralHall: {
    src: imagePaths.lectureBusanCentralHigh261130Hall,
    alt: "부산중앙고등학교 시청각실을 가득 채운 3학년 학생들이 부동산 기초역량 강화교육을 듣는 모습",
    caption: "부산중앙고등학교 3학년 약 120명이 함께한 90분 교육 (2026.11.30)",
    width: 1008,
    height: 756,
  },
  selfSupport261030: {
    src: imagePaths.lectureSelfSupport261030Main,
    alt: "부산광역시 자립지원전담기관에서 전세 경매 O·X 퀴즈를 진행하는 안윤정 법무사",
    caption: "부산광역시 자립지원전담기관 전세사기 예방 교육 (2026.10.30) 실제 현장",
    width: 2400,
    height: 1800,
  },
  changwon: {
    src: imagePaths.lectureChangwonYouthVision,
    alt: "창원청년비전센터 청년 생활법률 특강 현장",
    caption: "창원청년비전센터 청년 생활법률 특강 (2026.07.02) 실제 현장",
    width: 966,
    height: 544,
  },
} satisfies Record<string, LectureTargetPhoto>;
