import { ArticleVisualSlot } from "@/components/media/ArticleVisual";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  DiagnosisHubView,
  DiagnosisPageView,
} from "@/components/diagnosis/DiagnosisPageView";
import { PreservationRegistrationPageView } from "@/components/local-landing/PreservationRegistrationPageView";
import { RegistryHubPageView } from "@/components/local-landing/RegistryHubPageView";
import { BusanLawyerHubPageView } from "@/components/local-landing/BusanLawyerHubPageView";
import { PublicAgencyRegistrationPageView } from "@/components/local-landing/PublicAgencyRegistrationPageView";
import { SelectionHubPageView } from "@/components/local-landing/SelectionHubPageView";
import { PracticeHubPageView } from "@/components/local-landing/PracticeHubPageView";
import { LecturePageView } from "@/components/lectures/LecturePageView";
import { LectureHistoryHubView } from "@/components/lectures/history/LectureHistoryHubView";
import { CaseRegionsHubView } from "@/components/case-regions/CaseRegionHubViews";
import { NationwidePageView } from "@/components/nationwide/NationwidePageView";
import { BusinessPageView } from "@/components/business/BusinessPageView";
import { CounselIntentPageView } from "@/components/counsel/CounselIntentPageView";
import { CorporateIntentPageView } from "@/components/corporate/CorporateIntentPageView";
import { BuildingIntentPageView } from "@/components/building/BuildingIntentPageView";
import { SpecialEntityIntentPageView } from "@/components/special-entity/SpecialEntityIntentPageView";
import { B2BPageView } from "@/components/b2b/B2BPageView";
import { LegalDocumentView } from "@/components/legal/LegalDocumentView";
import { NoticesPageView } from "@/components/notices/NoticesPageView";
import { ShipSeoPageView } from "@/components/ship-seo/ShipSeoPageView";
import { SearchIntentPageView } from "@/components/local-landing/SearchIntentPageView";
import { PageContainer } from "@/components/layout/PageContainer";
import { ConsultLandingPageView } from "@/components/lazy/landing-islands";
import { setPeerPagePath } from "@/lib/internal-links/peer-context";
import { PageDataTemplate } from "@/components/page-data/PageDataTemplate";
import { recommendationFromPageData } from "@/lib/internal-links/input-builders";
import { getCoverImageForPageData } from "@/lib/pageData/cover-image";
import { getConsultLanding } from "@/lib/consult-wizard/landings";
import { Breadcrumb } from "@/components/navigation/Breadcrumb";
import { BreadcrumbJsonLd } from "@/components/seo/BreadcrumbJsonLd";
import { JsonLd } from "@/components/seo/JsonLd";
import { PageHero } from "@/components/readability";
import { LawyerTrustShowcase } from "@/components/trust/LawyerTrustShowcase";
import {
  getPrivacyPolicyDocument,
  getTermsOfUseDocument,
  LEGAL_PATHS,
} from "@/lib/legal";
import {
  diagnosisTopicPages,
  getRawDiagnosisBySlug,
} from "@/data/diagnosis-registry";
import { pageDataToMetadata } from "@/lib/pageData/metadata";
import { createPageMetadata } from "@/lib/seo/metadata";
import { getNaverRecoveryTarget } from "@/lib/local-landing/naver-recovery-targets";
import { NaverRecoveryTargetView } from "@/components/naver-recovery/NaverRecoveryTargetView";
import { getShipSeoPage } from "@/lib/ship-seo";
import { PrioritySeoPageView } from "@/components/priority-seo/PrioritySeoPageView";
import { getPrioritySeoPage } from "@/lib/priority-seo";
import { resolveKoreanLandingPageData } from "@/lib/pageData/resolvers";
import { buildJsonLdForPageData } from "@/lib/pageData/json-ld";
import { getLocalLandingConfig } from "@/lib/local-landing/config";
import { practiceHubDefs } from "@/lib/local-landing/practice-hubs";
import {
  getNationwidePageType,
  NATIONWIDE_PAGE_SLUGS,
} from "@/lib/nationwide";
import {
  applyInheritanceHubRegional,
  INHERITANCE_HUB_REGIONAL,
} from "@/lib/nationwide/inheritance-hub-regional";
import { getKoreanSlugStaticParams } from "@/lib/seo/site-routes";
import { normalizeRouteSlug } from "@/lib/seo/slug";
import type { NationwidePageSlug } from "@/lib/nationwide";
import { PageLeadThumbnail, hasPageLeadThumbnail } from "@/components/media/PageLeadThumbnail";
import { PageCoverBanner } from "@/components/sections/PageCoverBanner";
import { homeBreadcrumbLabel } from "@/lib/seo/home-breadcrumb-label";

// 상담 랜딩 화면은 14쪽에서만 쓰인다. 서버 컴포넌트의 next/dynamic은 코드 분리가 안 돼(Next 문서) 클라이언트 입구에서 나눈다.

type PageProps = {
  params: Promise<{ landingSlug: string }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
  return getKoreanSlugStaticParams();
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { landingSlug } = await params;
  const ship = getShipSeoPage(normalizeRouteSlug(landingSlug));
  if (ship) {
    return createPageMetadata({
      title: ship.metaTitle,
      description: ship.description,
      path: ship.path,
      ogImage: ship.ogImage.src,
      ogImageAlt: ship.ogImage.alt,
      ogImageWidth: ship.ogImage.width,
      ogImageHeight: ship.ogImage.height,
      openGraphType: "website",
    });
  }
  const priority = getPrioritySeoPage(normalizeRouteSlug(landingSlug));
  if (priority) {
    return createPageMetadata({
      title: priority.metaTitle,
      description: priority.description,
      path: priority.path,
      ogImage: priority.ogImage.src,
      ogImageAlt: priority.ogImage.alt,
      ogImageWidth: priority.ogImage.width,
      ogImageHeight: priority.ogImage.height,
      openGraphType: "website",
    });
  }
  const page = resolveKoreanLandingPageData(normalizeRouteSlug(landingSlug));
  if (!page) return {};
  const recovery = getNaverRecoveryTarget(page.slug);
  if (recovery) {
    const { owner, spec } = recovery;
    return createPageMetadata({
      title: owner.metaTitle,
      description: owner.description,
      path: page.path,
      ogImage: spec.ogImage.src,
      ogImageAlt: spec.ogImage.alt,
      ogImageWidth: spec.ogImage.width,
      ogImageHeight: spec.ogImage.height,
      openGraphType: "website",
    });
  }
  if (page.slug === INHERITANCE_HUB_REGIONAL.slug) {
    const hub = INHERITANCE_HUB_REGIONAL;
    return createPageMetadata({
      title: hub.metaTitle,
      description: hub.metaDescription,
      path: page.path,
      ogImage: hub.ogImage.src,
      ogImageAlt: hub.ogImage.alt,
      ogImageWidth: hub.ogImage.width,
      ogImageHeight: hub.ogImage.height,
      openGraphType: "website",
    });
  }
  return pageDataToMetadata(page);
}

export default async function LocalLandingPage({ params }: PageProps) {
  const { landingSlug } = await params;
  const slug = normalizeRouteSlug(landingSlug);
  setPeerPagePath(`/${slug}`);
  const ship = getShipSeoPage(slug);
  if (ship) {
    return <ShipSeoPageView spec={ship} />;
  }
  const priority = getPrioritySeoPage(slug);
  if (priority) {
    return <PrioritySeoPageView spec={priority} />;
  }
  const page = resolveKoreanLandingPageData(slug);
  if (!page) notFound();

  const recovery = getNaverRecoveryTarget(slug);
  if (recovery) {
    return <NaverRecoveryTargetView page={page} target={recovery} />;
  }

  if (slug === "강의이력") {
    return (
      <PageContainer>
        <Breadcrumb items={page.breadcrumbs} homeLabel={homeBreadcrumbLabel(page.path)} />
        <BreadcrumbJsonLd items={page.breadcrumbs} currentPath={page.path} />
        <PageLeadThumbnail path={page.path} />
        <JsonLd data={buildJsonLdForPageData(page)} />
        <article className="content-stack">
          <PageHero
            h1={page.h1}
            eyebrow="강의 이력"
            intro={page.intro}
            keywords={page.primaryKeywords}
            ctaLabel="강의 문의"
            ctaHref="/강의문의"
          />
          <LectureHistoryHubView />
        </article>
      </PageContainer>
    );
  }

  if (slug === "업무사례") {
    return (
      <PageContainer>
        <CaseRegionsHubView page={page} />
      </PageContainer>
    );
  }

  if (slug === "개인정보처리방침") {
    return (
      <LegalDocumentView
        document={getPrivacyPolicyDocument()}
        counterpart={{ href: LEGAL_PATHS.terms, label: "이용약관" }}
      />
    );
  }

  if (slug === "이용약관") {
    return (
      <LegalDocumentView
        document={getTermsOfUseDocument()}
        counterpart={{ href: LEGAL_PATHS.privacy, label: "개인정보처리방침" }}
      />
    );
  }

  if (slug === "공지사항") {
    return <NoticesPageView />;
  }

  if ((NATIONWIDE_PAGE_SLUGS as readonly string[]).includes(slug)) {
    const noticeType = getNationwidePageType(slug as NationwidePageSlug);
    return (
      <PageContainer>
        <NationwidePageView
          page={applyInheritanceHubRegional(page)}
          noticeType={noticeType}
          showServiceCards={slug === "전국업무"}
          ctaLabel={
            slug === "여러지역상속부동산등기"
              ? "여러 지역 부동산 한 번에 문의하기"
              : slug === "전국법인본점이전등기"
                ? "방문 없이 진행 가능한지 확인하기"
                : slug === "전국공동담보등기"
                  ? "여러 지역 공동담보 가능 여부 확인하기"
                  : undefined
          }
        />
        <LawyerTrustShowcase />
      </PageContainer>
    );
  }

  const diagnosis = getRawDiagnosisBySlug(slug);

  if (diagnosis?.isHub) {
    return (
      <PageContainer>
        <DiagnosisHubView page={page} topics={diagnosisTopicPages} />
      </PageContainer>
    );
  }

  if (diagnosis) {
    return (
      <PageContainer>
        <DiagnosisPageView page={page} diagnosis={diagnosis} />
        <LawyerTrustShowcase />
      </PageContainer>
    );
  }

  const landingConfig = getLocalLandingConfig(slug);
  if (slug === "부산등기법무사") {
    return (
      <PageContainer>
        <RegistryHubPageView page={page} />
        <LawyerTrustShowcase />
      </PageContainer>
    );
  }

  if (slug === "부산법무사") {
    return (
      <PageContainer>
        <BusanLawyerHubPageView page={page} />
        <LawyerTrustShowcase />
      </PageContainer>
    );
  }

  if (landingConfig?.pageType === "preservation-registration") {
    return (
      <PageContainer>
        <PreservationRegistrationPageView page={page} />
        <LawyerTrustShowcase />
      </PageContainer>
    );
  }

  if (landingConfig?.pageType === "public-agency-registration") {
    return (
      <PageContainer>
        <PublicAgencyRegistrationPageView page={page} />
        <LawyerTrustShowcase />
      </PageContainer>
    );
  }

  if (landingConfig?.pageType === "selection-hub") {
    return (
      <PageContainer>
        <SelectionHubPageView page={page} />
        <LawyerTrustShowcase />
      </PageContainer>
    );
  }

  if (landingConfig?.pageType === "consult-landing") {
    return (
      <PageContainer>
        <ConsultLandingPageView
          page={page}
          lead={
            hasPageLeadThumbnail(page.path) ? (
              <PageLeadThumbnail path={page.path} />
            ) : (
              <PageCoverBanner image={getCoverImageForPageData(page)} />
            )
          }
          jsonLd={buildJsonLdForPageData({
            ...page,
            faqs: getConsultLanding(page.slug)?.faqs ?? page.faqs,
            includeFaqSchema: true,
          })}
          breadcrumbJsonLd={<BreadcrumbJsonLd items={page.breadcrumbs} currentPath={page.path} />}
          homeLabel={homeBreadcrumbLabel(page.path)}
          visualAfterIntro={
            <ArticleVisualSlot
              path={page.path}
              slot="after-intro"
              category={page.category}
              title={page.h1}
              serviceSlug={page.serviceSlug}
            />
          }
          visualBeforeProcedures={
            <ArticleVisualSlot
              path={page.path}
              slot="before-procedures"
              category={page.category}
              title={page.h1}
              serviceSlug={page.serviceSlug}
            />
          }
        />
        <LawyerTrustShowcase />
      </PageContainer>
    );
  }

  if (landingConfig?.pageType === "lecture") {
    return (
      <PageContainer>
        <LecturePageView page={page} />
      </PageContainer>
    );
  }

  if (landingConfig?.pageType === "business") {
    return (
      <PageContainer>
        <BusinessPageView page={page} />
        <LawyerTrustShowcase />
      </PageContainer>
    );
  }

  if (landingConfig?.pageType === "counsel-intent") {
    return (
      <PageContainer>
        <CounselIntentPageView page={page} />
        <LawyerTrustShowcase />
      </PageContainer>
    );
  }

  if (landingConfig?.pageType === "corporate-intent") {
    return (
      <PageContainer>
        <CorporateIntentPageView page={page} />
        <LawyerTrustShowcase />
      </PageContainer>
    );
  }

  if (landingConfig?.pageType === "building-intent") {
    return (
      <PageContainer>
        <BuildingIntentPageView page={page} />
        <LawyerTrustShowcase />
      </PageContainer>
    );
  }

  if (landingConfig?.pageType === "special-entity-intent") {
    return (
      <PageContainer>
        <SpecialEntityIntentPageView page={page} />
        <LawyerTrustShowcase />
      </PageContainer>
    );
  }

  if (landingConfig?.pageType === "b2b-collaboration") {
    return (
      <PageContainer>
        <B2BPageView page={page} />
        <LawyerTrustShowcase />
      </PageContainer>
    );
  }

  if (landingConfig?.pageType === "search-intent") {
    const hub = practiceHubDefs[slug];
    if (hub) {
      return (
        <PageContainer>
          <PracticeHubPageView
            page={page}
            intro={hub.intro}
            cards={hub.cards}
            note={hub.note}
          />
        </PageContainer>
      );
    }

    return (
      <PageContainer>
        <SearchIntentPageView page={page} />
        <LawyerTrustShowcase />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <PageDataTemplate
        page={page}
        recommendationSource={recommendationFromPageData(page)}
      />
      <LawyerTrustShowcase />
    </PageContainer>
  );
}
