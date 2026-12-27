import { PageAsk } from "@/components/readability/PageAsk";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { InquiryStartButton } from "@/components/consultation/InquiryStartButton";
import { InquiryNaverCtaPair } from "@/components/cta/InquiryNaverCtaPair";
import { HeroContactButtons } from "@/components/cta/HeroContactButtons";
import { CostInquiryNote } from "@/components/cta/CostInquiryNote";
import { HeroTrustLine } from "@/components/readability/HeroTrustLine";
import { ConsultEmpathyLead } from "@/components/consultation/ConsultEmpathyLead";
import { NaverBlogMorePostsButton } from "@/components/cta/NaverBlogMorePostsButton";
import { consultationInquiryCopy } from "@/lib/consultation-inquiry";
import { NationwideRegionChip } from "@/components/nationwide/NationwideRegionChip";
import { ProseParagraphs } from "./ProseParagraphs";
import { ContentSideMedia } from "@/components/layout/ContentSideMedia";
import { encodePublicSrc } from "@/lib/encode-public-src";
import type { SiteImageAsset } from "@/lib/site-images";

export type PageHeroProps = {
  h1: string;
  intro?: string;
  introParagraphs?: string[];
  keywords?: string[];
  eyebrow?: string;
  ctaHref?: string;
  ctaLabel?: string;
  secondaryCta?: { href: string; label: string };
  showDiagnosisCta?: boolean;
  /** 단일 상담 CTA일 때 '안윤정 법무사는 누구일까?' 버튼 표시 */
  showAboutLawyerCta?: boolean;
  /** '안윤정 법무사는 누구일까?' 오른쪽에 네이버 블로그 더보기 버튼 */
  showNaverBlogCta?: boolean;
  /** H1 위 좌측 — 전국 업무 가능 chip */
  showNationwideChip?: boolean;
  /** 상담 신청 CTA 옆 네이버 예약 (기본: 상담/문의 경로일 때) */
  showNaverReservation?: boolean;
  sideImage?: SiteImageAsset;
  /** 페이지 경로 — 업무 페이지면 H1 바로 아래 "핵심 답변"을 붙인다(데이터 없으면 표시 없음) */
  path?: string;
  /** H1 바로 아래 핵심 답변 자리(서버 PageHero가 ServiceAnswerCard를 넣는다) */
  answerSlot?: ReactNode;
  /** 도입 문단 바로 뒤 '함께 보는 업무' 링크 줄 자리(핵심 답변 카드가 없는 페이지) */
  relatedSlot?: ReactNode;
  /** 도입 문단 뒤 사무소 정보 자리(서버 PageHero가 OfficeProfileCard를 넣는다) */
  profileSlot?: ReactNode;
  /** 핵심 답변 바로 뒤 '내 사건 정리표' 자리(서버 PageHero가 CaseFileHero를 넣는다 — 해당 업무가 아니면 비어 있다) */
  caseSlot?: ReactNode;
  /**
   * true면 도입 문단을 H1 바로 다음(정리표 앞)에 둔다. false면 정리표 뒤, 신뢰 띠 앞이다.
   * 핵심 답변 카드가 없는 페이지에 정리표가 들어가면 H1 다음이 도구·구 이름 목록이 되어 답변 문장이 뒤로 밀린다(2026-12-25).
   */
  leadFirst?: boolean;
  /**
   * false면 히어로 안의 상담 카드·버튼을 그리지 않는다. 계산기처럼 도구가 본론인 페이지가
   * 도구를 H1 바로 아래에 두고 상담 카드는 도구 뒤에 따로 놓을 때 쓴다(기본 true).
   */
  showConsultCtas?: boolean;
  children?: ReactNode;
};

function isConsultCtaHref(href: string): boolean {
  return (
    href.startsWith("/contact") ||
    href.includes("inquiry") ||
    href === "/상담" ||
    href.startsWith("/상담?")
  );
}

/**
 * 데이터 카드 없는 히어로 — 브라우저 컴포넌트("use client")에서 써도 업무 답변 데이터(105개)가 번들에 들어가지 않는다(2026-11-28).
 * 서버 화면은 PageHero(카드 포함)를 쓴다.
 */
export function PageHeroBase({
  h1,
  intro,
  introParagraphs = [],
  eyebrow,
  ctaHref = "/contact/inquiry",
  ctaLabel = consultationInquiryCopy.ctaShort,
  secondaryCta,
  showDiagnosisCta = true,
  showAboutLawyerCta = true,
  showNaverBlogCta = false,
  showNationwideChip = false,
  showNaverReservation,
  sideImage,
  answerSlot,
  relatedSlot,
  profileSlot,
  caseSlot,
  leadFirst = false,
  showConsultCtas = true,
  children,
}: PageHeroProps) {
  const descriptions =
    introParagraphs.length > 0 ? introParagraphs : intro ? [intro] : [];

  const leadBlock =
    descriptions.length > 0 ? (
      <div className="mt-4 md:mt-5">
        <ProseParagraphs paragraphs={descriptions.slice(0, 2)} />
      </div>
    ) : null;

  const titleBlock = (
    <>
      {showNationwideChip ? (
        <div className="readability-hero__chip-row">
          <NationwideRegionChip />
        </div>
      ) : null}
      {eyebrow ? <p className="readability-hero__eyebrow">{eyebrow}</p> : null}
      <h1 className="page-title">{h1}</h1>
      {/* 검색 AI가 H1 다음 문장을 답으로 읽으므로 결론·한눈 표를 신뢰 배지보다 먼저 둔다(2026-11-19) */}
      {answerSlot}
      {leadFirst ? leadBlock : null}
      {leadFirst ? relatedSlot : null}
      {/* 질문 세 개로 기한·접수처·준비를 정리하는 첫 화면 도구(2026-12-22) — 업무 페이지에서만 그려진다 */}
      {caseSlot}
      {/* 휴대폰: 이 글에서 묻기(넓은 화면은 왼쪽 목차 맨 위) — 서버 HTML에는 높이만 잡은 빈 자리 */}
      <div className="page-ask-slot lg:hidden">
        <PageAsk variant="inline" />
      </div>
    </>
  );

  const copyBlock = (
    <>
      {/* 도입 문단(답)이 먼저, 모든 페이지에 똑같이 들어가는 신뢰 띠·공감 문장은 그다음(2026-12-27) */}
      {leadFirst ? null : leadBlock}
      {leadFirst ? null : relatedSlot}
      <HeroTrustLine />
      <ConsultEmpathyLead />
      {/* 업체 추천형 검색 페이지에만: 도입 문단 뒤에 사무소 사실 묶음(OfficeProfileCard) */}
      {profileSlot}
      {children}
    </>
  );

  const aboutCta =
    showAboutLawyerCta && !secondaryCta && !showDiagnosisCta
      ? { href: "/about", label: "안윤정 법무사는 누구일까?" }
      : null;

  const resolvedSecondary = secondaryCta ?? aboutCta;
  const naverOn =
    showNaverReservation !== false &&
    Boolean(ctaLabel) &&
    isConsultCtaHref(ctaHref);
  const secondaryBtnClass = showNaverBlogCta
    ? "btn-secondary inline-flex min-h-12 items-center justify-center gap-1.5 px-4 sm:px-5"
    : "btn-secondary inline-flex min-h-12 items-center justify-center px-6";

  // 상담형 CTA(문의·상담 경로)는 글자 링크형 안내(HeroContactButtons): PC 상담 연결 + 공통 안내 2개
  const consultHero = Boolean(ctaLabel) && isConsultCtaHref(ctaHref);
  const consultCtaBlock = consultHero ? (
    <HeroContactButtons
      className="mt-5 md:mt-6"
      placement="page_hero"
      showReservation={naverOn}
      inquiryFallbackHref={ctaHref}
    />
  ) : null;

  // 상담형이 아닌 히어로도 서두 비용 문의 안내는 같은 위치(설명 바로 뒤)에 둔다 — 상담형은 HeroContactButtons 안에 있다.
  const costIntro = consultHero ? null : <CostInquiryNote variant="intro" className="mt-5 md:mt-6" />;

  const ctaBlock = consultCtaBlock ?? (ctaLabel ? (
    <div className="page-hero-cta mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center md:mt-6">
      <InquiryNaverCtaPair
        placement="page_hero"
        layout="row"
        size="md"
        showNaver={naverOn}
        inquiry={
          isConsultCtaHref(ctaHref) ? (
            <InquiryStartButton
              source="landing"
              fallbackHref={ctaHref}
              className="btn-primary inline-flex min-h-12 items-center justify-center px-6"
            >
              {ctaLabel}
            </InquiryStartButton>
          ) : (
            // 상담 경로가 아닌 이동 링크(예: 용어 페이지의 '취득세 안내 보기')는 보조 버튼으로 —
            // 바로 위 상담 카드(CostInquiryNote)의 '간편 문의'가 주 버튼이라, 남색 버튼이 둘이면 무엇을 눌러야 할지 흐려진다(2026-11-15).
            <Link
              href={ctaHref}
              className="btn-secondary group inline-flex min-h-12 items-center justify-center gap-1.5 px-6"
            >
              {ctaLabel}
              <span
                className="text-navy/70 transition-transform duration-[160ms] group-hover:translate-x-0.5"
                aria-hidden
              >
                →
              </span>
            </Link>
          )
        }
      />
      {resolvedSecondary || showDiagnosisCta || showNaverBlogCta ? (
        <div className="flex flex-wrap gap-2 sm:gap-3">
          {resolvedSecondary ? (
            <Link href={resolvedSecondary.href} className={secondaryBtnClass}>
              {resolvedSecondary.label}
            </Link>
          ) : showDiagnosisCta ? (
            <Link href="/자가진단" className={secondaryBtnClass}>
              자가진단 보기
            </Link>
          ) : null}
          {showNaverBlogCta ? (
            <NaverBlogMorePostsButton className={secondaryBtnClass} />
          ) : null}
        </div>
      ) : null}
    </div>
  ) : null);

  const sideMedia = sideImage ? (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-beige-dark bg-beige/40 shadow-sm lg:aspect-[4/5]">
      <Image
        src={encodePublicSrc(sideImage.src)}
        alt={sideImage.alt}
        fill
        priority
        quality={72}
        className="object-cover object-[center_18%]"
        sizes="(max-width: 64rem) 100vw, 14rem"
      />
    </div>
  ) : undefined;

  return (
    <header className="readability-hero">
      {titleBlock}
      <ContentSideMedia media={sideMedia} size="compact" className={sideMedia ? "mt-4 md:mt-5" : ""}>
        {copyBlock}
        {showConsultCtas ? costIntro : null}
        {showConsultCtas ? ctaBlock : null}
      </ContentSideMedia>
    </header>
  );
}
