"use client";

/**
 * 일부 페이지에만 나오는 무거운 클라이언트 컴포넌트의 지연 로딩 입구(2026-12-06).
 *
 * 서버 컴포넌트가 클라이언트 컴포넌트를 바로 import하면 그 코드가 라우트 공용 JS에 묶여,
 * [landingSlug] 한 라우트로 그리는 1,000여 페이지가 강의 문의·자가진단·협업 폼 코드까지 모두 받았다.
 * 여기서 next/dynamic(SSR 유지)으로 감싸면 서버가 그린 HTML은 그대로이고, 그 컴포넌트를 실제로 쓰는
 * 페이지만 해당 조각을 받는다(Next가 SSR 때 조각 preload를 넣는다).
 *
 * 새 컴포넌트를 넣을 때: 몇몇 페이지에서만 쓰이고 무거운 것만. 모든 페이지 공통 UI는 넣지 않는다.
 * 원본 컴포넌트를 다른 클라이언트 컴포넌트가 직접 import하면 분리되지 않으니 그 경우도 이 입구를 쓴다.
 */
import dynamic from "next/dynamic";

export const LectureInquiryForm = dynamic(() =>
  import("@/components/lectures/LectureInquiryForm").then((m) => m.LectureInquiryForm),
);
export const EventPlanner = dynamic(() =>
  import("@/components/lectures/EventPlanner").then((m) => m.EventPlanner),
);
export const HostScripts = dynamic(() =>
  import("@/components/lectures/HostScripts").then((m) => m.HostScripts),
);
export const TopicRecommendationForm = dynamic(() =>
  import("@/components/lectures/TopicRecommendationForm").then((m) => m.TopicRecommendationForm),
);
export const LectureTopicFinder = dynamic(() =>
  import("@/components/lectures/LectureTopicFinder").then((m) => m.LectureTopicFinder),
);
export const DiagnosisPage = dynamic(() =>
  import("@/components/diagnosis/DiagnosisPage").then((m) => m.DiagnosisPage),
);
export const BusinessInquiryForm = dynamic(() =>
  import("@/components/business/BusinessInquiryForm").then((m) => m.BusinessInquiryForm),
);
export const IntentSelector = dynamic(() =>
  import("@/components/counsel/IntentSelector").then((m) => m.IntentSelector),
);
export const CollabInquiryForm = dynamic(() =>
  import("@/components/local-landing/CollabInquiryForm").then((m) => m.CollabInquiryForm),
);
export const ProjectBriefForm = dynamic(() =>
  import("@/components/b2b/ProjectBriefForm").then((m) => m.ProjectBriefForm),
);
export const PartnerTypeGrid = dynamic(() =>
  import("@/components/b2b/PartnerTypeGrid").then((m) => m.PartnerTypeGrid),
);
export const PreservationB2BSections = dynamic(() =>
  import("@/components/b2b/PreservationB2BSections").then((m) => m.PreservationB2BSections),
);
export const PublicNoticeList = dynamic(() =>
  import("@/components/notices/PublicNoticeList").then((m) => m.PublicNoticeList),
);
export const CostEstimator = dynamic(() =>
  import("@/components/tools/CostEstimator").then((m) => m.CostEstimator),
);
export const EarlyConsultCta = dynamic(() =>
  import("@/components/consultation/EarlyConsultCta").then((m) => m.EarlyConsultCta),
);
export const ConsultLandingPageView = dynamic(() =>
  import("@/components/consult-wizard/ConsultLandingPageView").then((m) => m.ConsultLandingPageView),
);
export const LectureHistoryFilter = dynamic(() =>
  import("@/components/lectures/history/LectureHistoryFilter").then((m) => m.LectureHistoryFilter),
);
export const CaseRegionExplorer = dynamic(() =>
  import("@/components/case-regions/CaseRegionExplorer").then((m) => m.CaseRegionExplorer),
);
