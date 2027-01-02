import { CTASection } from "@/components/sections/CTASection";
import { CostInquiryNote } from "@/components/cta/CostInquiryNote";
import { PageCoverBanner } from "@/components/sections/PageCoverBanner";
import { Breadcrumb } from "@/components/navigation/Breadcrumb";
import { BreadcrumbJsonLd } from "@/components/seo/BreadcrumbJsonLd";
import { RelatedLinks } from "@/components/page/RelatedLinks";
import { SiteImage } from "@/components/media/SiteImage";
import type { SiteImageAsset } from "@/lib/site-images";
import type { BreadcrumbItem } from "@/types/breadcrumb";
import type { RelatedLink } from "@/types/content";
import { PageLeadThumbnail, hasPageLeadThumbnail } from "@/components/media/PageLeadThumbnail";
import { ContentSideMedia } from "@/components/layout/ContentSideMedia";
import { homeBreadcrumbLabel } from "@/lib/seo/home-breadcrumb-label";

type PageContentSectionProps = {
  h1: string;
  /** H1 아래 큰 강조 문장(선택) */
  lead?: string;
  intro: string;
  /** 서두 비용 문의 안내(기본 표시). 문의 폼·검색처럼 본문형이 아닌 화면은 false */
  showCostNote?: boolean;
  breadcrumbs?: BreadcrumbItem[];
  currentPath?: string;
  coverImage?: SiteImageAsset;
  introSideImage?: SiteImageAsset;
  relatedLinks: RelatedLink[];
  relatedTitle?: string;
  /** 소개 문단 바로 아래(옆 사진보다 먼저) — 모바일 첫 화면에서 행동 버튼이 사진에 밀리지 않게 */
  introActions?: React.ReactNode;
  /** 소개 문단 바로 다음에 렌더 (예: 소개 페이지 추천) */
  afterIntro?: React.ReactNode;
  consultationDescription?: string;
  showConsultationCTA?: boolean;
  children?: React.ReactNode;
};

export function PageContentSection({
  h1,
  lead,
  intro,
  showCostNote = true,
  breadcrumbs,
  currentPath,
  coverImage,
  introSideImage,
  relatedLinks,
  relatedTitle,
  introActions,
  afterIntro,
  consultationDescription,
  showConsultationCTA = true,
  children,
}: PageContentSectionProps) {
  return (
    <article className="content-stack">
      {breadcrumbs && breadcrumbs.length > 0 && (
        <>
          <Breadcrumb items={breadcrumbs} homeLabel={homeBreadcrumbLabel(currentPath)} />
          {currentPath && (
            <>
              <BreadcrumbJsonLd items={breadcrumbs} currentPath={currentPath} />
              <PageLeadThumbnail path={currentPath} />
            </>
          )}
        </>
      )}

      {coverImage && !(currentPath && hasPageLeadThumbnail(currentPath)) && (
        <PageCoverBanner image={coverImage} priority />
      )}

      <header>
        <h1 className="page-title">{h1}</h1>
        {lead ? (
          <p className="mt-3 text-[1.25rem] font-bold leading-snug tracking-tight text-navy md:text-[1.6rem]">{lead}</p>
        ) : null}
        <ContentSideMedia
          size="wide"
          className="mt-4 md:mt-5"
          media={
            introSideImage ? (
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-beige-dark bg-beige/30 shadow-sm sm:rounded-2xl">
                <SiteImage
                  {...introSideImage}
                  fill
                  sizes="(max-width: 64rem) 100vw, 20rem"
                  priority
                />
              </div>
            ) : undefined
          }
        >
          <p className={introSideImage ? "body-text text-[0.9375rem] leading-relaxed md:text-base" : "body-text"}>
            {intro}
          </p>
          {introActions ? <div className="mt-5">{introActions}</div> : null}
        </ContentSideMedia>
        {showCostNote ? <CostInquiryNote variant="intro" className="mt-5" /> : null}
      </header>

      {afterIntro}

      {children}

      {showConsultationCTA && (
        <div id="consultation" className="section-anchor scroll-mt-[calc(var(--header-height)+1rem)]">
          <CTASection description={consultationDescription} />
        </div>
      )}

      <RelatedLinks title={relatedTitle} links={relatedLinks} />
    </article>
  );
}
