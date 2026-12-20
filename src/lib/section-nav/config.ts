import type { SectionNavItem } from "@/lib/section-nav/types";

export const PAGE_END_SECTIONS: SectionNavItem[] = [
  { id: "consultation", label: "상담 문의" },
  { id: "related", label: "관련 안내" },
];

export const sectionNavByPath: Record<string, SectionNavItem[]> = {
  // 화면 순서와 같게 — 고객 후기·근거를 먼저, 진행 방식은 상담 바로 앞
  "/about": [
    { id: "voices", label: "고객 후기" },
    { id: "at-a-glance", label: "한눈에 보기" },
    { id: "timeline", label: "연도별 활동" },
    { id: "qualifications", label: "자격·수상" },
    { id: "appointments", label: "공공 위원 위촉" },
    { id: "track-record", label: "위원회·강의 실적" },
    { id: "community", label: "기업·지역사회" },
    { id: "jobs", label: "부산시 일자리위원회" },
    { id: "policy", label: "지역 정책 자문" },
    { id: "external", label: "대외활동" },
    { id: "education", label: "생활 속 법률" },
    { id: "process", label: "진행 방식" },
    { id: "practice", label: "맡길 수 있는 일" },
    ...PAGE_END_SECTIONS,
  ],
  "/office": [
    { id: "about-recommend", label: "안윤정 법무사 소개" },
    { id: "office-gallery", label: "사무소 사진" },
    { id: "office-video", label: "사무소 영상" },
    { id: "office-map", label: "위치 한눈에 보기" },
    ...PAGE_END_SECTIONS,
  ],
  "/services": [
    { id: "services-list", label: "주요 업무 분야" },
    { id: "cases", label: "업무 사례" },
    ...PAGE_END_SECTIONS,
  ],
  "/contact": [
    { id: "consultation-methods", label: "상담 방법" },
    { id: "contact-form", label: "온라인 문의" },
    { id: "related", label: "관련 안내" },
  ],
  "/location": [
    { id: "office-location", label: "사무소 위치" },
    { id: "location-map", label: "위치 지도" },
    { id: "directions", label: "찾아오시는 길" },
    { id: "parking", label: "주차 안내" },
    ...PAGE_END_SECTIONS,
  ],
  "/media": [
    { id: "media-video", label: "영상" },
    { id: "community", label: "기업·지역사회" },
    { id: "jobs", label: "부산시 일자리위원회" },
    { id: "policy", label: "지역 정책 자문" },
    { id: "external", label: "대외활동" },
    { id: "lectures", label: "강의·강연" },
    { id: "press", label: "언론보도" },
    ...PAGE_END_SECTIONS,
  ],
  "/blog": [
    { id: "naver-blog", label: "네이버 블로그 안내" },
    { id: "site-columns", label: "사이트 칼럼" },
    ...PAGE_END_SECTIONS,
  ],
  "/reviews": [
    { id: "naver-place-reviews", label: "네이버 플레이스 후기" },
    { id: "review-guide", label: "후기 안내" },
    ...PAGE_END_SECTIONS,
  ],
  "/faq": [
    { id: "faq-list", label: "질문 목록" },
    ...PAGE_END_SECTIONS,
  ],
};

export const serviceDetailSections: SectionNavItem[] = [
  { id: "when-needed", label: "필요한 경우" },
  { id: "procedures", label: "절차" },
  { id: "documents", label: "준비 서류" },
  { id: "common-issues", label: "자주 발생하는 문제" },
  { id: "our-approach", label: "진행 방식" },
  { id: "service-faq", label: "자주 묻는 질문" },
  { id: "related-case", label: "관련 사례" },
  ...PAGE_END_SECTIONS,
];

export const EXCLUDED_SECTION_NAV_PREFIXES = [
  "/",
  "/admin",
  "/cases",
  "/업무사례",
  "/press",
] as const;
