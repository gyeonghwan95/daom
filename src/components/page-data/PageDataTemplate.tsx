import { CaseFileHero, reserveCaseFile } from "@/components/case-file/CaseFileHero";
import { HeroContactButtons } from "@/components/cta/HeroContactButtons";
import { OfficeProfileCard } from "@/components/seo/OfficeProfileCard";
import { CoreLandingEvidence } from "@/components/trust/CoreLandingExtras";
import { EvidenceFigure } from "@/components/trust/EvidenceFigure";
import { isAnswerFirstPath } from "@/data/seo/answer-first-paths";
import { Fragment, type ReactNode } from "react";
import Image from "next/image";
import { encodePublicSrc } from "@/lib/encode-public-src";
import { RelatedRecommendations } from "@/components/internal-links/RelatedRecommendations";
import { ServiceConversionEnhancements } from "@/components/conversion";
import {
  getConversionFaqsForPage,
  resolveConversionKey,
} from "@/lib/service-conversion";
import { Breadcrumb } from "@/components/navigation/Breadcrumb";
import { BreadcrumbJsonLd } from "@/components/seo/BreadcrumbJsonLd";
import { JsonLd } from "@/components/seo/JsonLd";
import { CTASection } from "@/components/sections/CTASection";
import { FAQAccordion } from "@/components/sections/FAQAccordion";
import { PageCoverBanner } from "@/components/sections/PageCoverBanner";
import { PageRepresentativeFigure } from "@/components/media/PageRepresentativeFigure";
import { ArticleVisualSlot } from "@/components/media/ArticleVisual";
import { BusinessCredentialSlot } from "@/components/credentials/BusinessCredentialSlot";
import { InheritanceFirstScreen, InheritanceSituationChoices } from "@/components/inheritance/InheritanceFirstScreen";
import { splitSentences } from "@/lib/inheritance/first-screen";
import {
  InheritanceChoiceCards,
  InheritanceCostGuide,
  InheritanceJourneyNav,
  RemoteInheritanceProcess,
} from "@/components/inheritance";
import {
  CorporateRegistrationChoiceCards,
  RealEstateRegistrationChoiceCards,
} from "@/components/registration/RegistrationChoiceCards";
import {
  isBusanInheritanceLocalOwner,
  isInheritanceFlagshipPage,
  isInheritanceJourneyPage,
} from "@/lib/inheritance/journey";
import { getChampionArticleSummary } from "@/lib/local-landing/champion-article-summaries";
import {
  buildPageTocItems,
  sectionHasVisibleContent,
  ArticleSummary,
  ChecklistBox,
  ContentSection,
  InfoCard,
  PageHero,
  PageTableOfContents,
  ProseParagraphs,
  RelatedContentGrid,
  StepTimeline,
  WarningBox,
} from "@/components/readability";
import type { RecommendationSource } from "@/lib/internal-links";
import { getCoverImageForPageData } from "@/lib/pageData/cover-image";
import { buildJsonLdForPageData } from "@/lib/pageData/json-ld";
import {
  distinctConsultationPoints,
  dropParagraphsCoveredBy,
  partitionPageIntro,
  uniqueParagraphs,
} from "@/lib/pageData/template-helpers";
import type { PageData, PageSection } from "@/lib/pageData/types";
import { resolveSerpImage } from "@/lib/seo/page-visuals";
import { PageSerpCarousel } from "@/components/carousel/PageSerpCarousel";
import { PageTextCardFigure } from "@/components/media/PageTextCard";
import { PageGallery } from "@/components/media/PageGallery";
import { SectionTable } from "@/components/readability/SectionTable";
import { NeighborhoodJurisdiction } from "@/components/seo/RegionCoverageSection";
import { NationwideServiceCard } from "@/components/nationwide/NationwideServiceCard";
import {
  getNationwideBannerHeadline,
  NATIONWIDE_SERVICE_SLUGS,
  shouldShowNationwideRegionChip,
} from "@/lib/nationwide/show-region-chip";
import { consultationInquiryCopy } from "@/lib/consultation-inquiry";
import { CorporateLegalOperationsModules } from "@/components/local-landing/CorporateLegalOperationsModules";
import {
  CORPORATE_LEGAL_OPERATIONS_SLUG,
  corporateLegalHeroCta,
  corporateLegalInquiryHref,
} from "@/lib/local-landing/corporate-legal-operations-modules";
import { shouldShowNaverBlogMoreCta } from "@/lib/naver-blog/more-posts-cta";
import { PageLeadThumbnail, hasPageLeadThumbnail } from "@/components/media/PageLeadThumbnail";
import { QueryAnswerSection } from "@/components/seo/QueryAnswerSection";
import { WorkRecordInline } from "@/components/trust/WorkRecordInline";
import { CostEstimator } from "@/components/lazy/landing-islands";
import { CostEstimatorTeaser } from "@/components/tools/CostEstimatorTeaser";
import { CostExampleSection } from "@/components/tools/CostExampleSection";
import { getCostEstimatorKinds } from "@/lib/tools/cost-estimators";
import { homeBreadcrumbLabel } from "@/lib/seo/home-breadcrumb-label";

/** thin/long-tail SEO 랜딩 — 키워드 chip 도배 억제 (meta keywords는 유지) */
const KEYWORD_CHIP_SUPPRESS_CATEGORIES = new Set<PageData["category"]>([
  "local",
  "cost",
  "court",
  "businessDistrict",
  "realEstate",
  "situation",
  "diagnosis",
  "tool",
  "glossary",
]);

type PageDataTemplateProps = {
  page: PageData;
  children?: ReactNode;
  /** H1·인트로 바로 아래(첫 화면)에 붙는 안내 — 전국 수임 배지 등 */
  heroAddon?: ReactNode;
  /** heroAddon에 전국 의뢰 패널(NationwideServiceNotice)이 있으면 배너 카드를 생략 */
  hasRemoteNotice?: boolean;
  showCover?: boolean;
  recommendationSource?: RecommendationSource;
};

/** 부산지방법원 동부지원 이름판 앞에서 찍은 실제 서류 — 설명은 사진에서 읽히는 글자만 옮긴다 */
const DONGBU_CERTIFICATE = {
  src: "/image/article/inheritance-cert-dongbu.jpg",
  width: 1920,
  height: 1080,
  title: "부산지방법원 동부지원 앞에서 찍은 상속등기 등기필정보",
  alt: "부산지방법원 동부지원 이름판 앞에서 든 등기필정보 및 등기완료통지서 — 대리인 법무사 안윤정, 협의분할에 의한 상속(개인정보 가림)",
  body: "대리인 칸에 ‘법무사 안윤정’, 등기원인 칸에 ‘협의분할에 의한 상속’이라고 적혀 있습니다. 의뢰인 정보는 가렸습니다. 사진을 누르면 크게 보입니다.",
};

/** lead 섹션은 답변 우선 페이지에서 도입 바로 뒤에 따로 그린다. id의 순번은 전체 목록 기준이라 목차와 어긋나지 않는다 */
function ExtraSections({
  sections,
  lead = false,
  stackTables = false,
  afterSection,
}: {
  sections: PageSection[];
  lead?: boolean;
  /** 휴대폰에서 표를 옆으로 밀지 않고 행별로 쌓는다 */
  stackTables?: boolean;
  /** 섹션 id 바로 뒤에 넣을 화면(예: 역할 설명 뒤의 실제 서류 사진) */
  afterSection?: Record<string, ReactNode>;
}) {
  if (sections.length === 0) return null;

  return (
    <>
      {sections.map((section, index) => Boolean(section.lead) !== lead || !sectionHasVisibleContent(section) ? null : (
        <Fragment key={`${section.title}-${index}`}>
          <ContentSection
            id={section.id ?? `section-${index}`}
            title={section.title}
          >
            {section.body?.trim() ? <ProseParagraphs paragraphs={[section.body]} /> : null}
            {section.table ? <SectionTable table={section.table} stack={stackTables} /> : null}
            {section.items && section.items.length > 0 ? (
              <div className="mt-4">
                <ChecklistBox items={section.items} />
              </div>
            ) : null}
            {section.images && section.images.length > 0 ? (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {section.images.map((img) => (
                  <figure key={img.src} className="overflow-hidden rounded-xl border border-beige-dark bg-white">
                    <div className="relative aspect-[4/3] w-full">
                      <Image
                        src={encodePublicSrc(img.src)}
                        alt={img.alt}
                        fill
                        sizes="(max-width: 640px) 100vw, 400px"
                        className="object-cover"
                        loading="lazy"
                        quality={72}
                      />
                    </div>
                    <figcaption className="px-3 py-2 text-sm leading-relaxed text-navy/75">{img.caption}</figcaption>
                  </figure>
                ))}
              </div>
            ) : null}
            {section.links && section.links.length > 0 ? (
              <div className="mt-4">
                <RelatedContentGrid links={section.links} />
              </div>
            ) : null}
          </ContentSection>
          {section.id ? afterSection?.[section.id] : null}
        </Fragment>
      ))}
    </>
  );
}

export function PageDataTemplate({
  page,
  children,
  heroAddon,
  hasRemoteNotice = false,
  showCover = true,
  recommendationSource,
}: PageDataTemplateProps) {
  const cover = getCoverImageForPageData(page);
  const hasLead = hasPageLeadThumbnail(page.path);
  const coverShown = showCover && !hasLead && !resolveSerpImage(page.path);
  const conversionKey = resolveConversionKey(page);
  const isInheritanceSurgeryTarget =
    page.slug === "부산상속법무사" ||
    page.slug === "부산상속포기" ||
    page.slug === "부산상속전문법무사";
  /**
   * '부산 상속 법무사' 담당 페이지(2026-12-31): 같은 말을 한 번만 한다.
   * 핵심 요약 상자(도입과 같은 말), 공용 '맡기신 뒤 이렇게 진행합니다'(핵심 절차와 같은 말), 공용 사례 카드(바로 위 사례와 같은 글)를 빼고,
   * 실제 업무 서류 사진을 앞으로, 사건 정리표 도구는 본문 가운데로 옮긴다. 모바일 40화면 분량이었다.
   */
  const isInheritanceLawyerPage = page.slug === "부산상속법무사";
  // 부산 업무 대표 안내에서는 첫 화면을 지역·업무별 정보에 사용한다.
  // 전국/비대면 안내는 전용 허브와 상세 문맥에서 계속 제공한다.
  const isBusanServiceChampion =
    isInheritanceSurgeryTarget ||
    page.slug === "부산상속등기" ||
    page.slug === "부산법인설립등기" ||
    page.slug === "부산법인법무사";
  const showNationwide =
    !isBusanServiceChampion &&
    shouldShowNationwideRegionChip(
      page.path,
      page.slug,
      page.serviceSlug,
    );
  const isDedicatedNationwideHub =
    page.path.startsWith("/전국") ||
    page.path === "/여러지역상속부동산등기" ||
    page.slug === "전국업무";
  /** 업무안내·전국허브는 NationwideServiceNotice가 있어 배너 중복 생략 */
  const showRemoteBanner =
    showNationwide &&
    !hasRemoteNotice &&
    !isDedicatedNationwideHub &&
    !(page.category === "service" && NATIONWIDE_SERVICE_SLUGS.has(page.slug));
  const showInheritanceJourney =
    isInheritanceJourneyPage(page.slug) && !isInheritanceSurgeryTarget;
  const showInheritanceExtras = isInheritanceFlagshipPage(page.slug);
  const championSummary = getChampionArticleSummary(page.slug);
  const introSlots = partitionPageIntro(page.introParagraphs, {
    dedicatedConclusion: championSummary?.conclusion,
    h1: page.h1,
    path: page.path,
  });
  // '가장 먼저 확인할 사항'에는 확인 항목 성격인 상담 포인트를 쓴다. 예전에는 절차 1~3단계를 그대로 써서
  // 바로 아래 '핵심 절차'와 같은 문장이 두 번 보였다(2026-12-01). 상담 포인트가 모자라면 이 목록은 비운다.
  // 권유 문구·중복 문장은 '상담이 필요한 상황'에서 뺀다.
  const summaryFromPoints = !championSummary && page.consultationPoints.length >= 4;
  const summaryCheckItems = summaryFromPoints ? page.consultationPoints.slice(0, 3) : [];
  const triggerCandidates = page.consultationPoints.filter(
    (point) =>
      !summaryCheckItems.includes(point) &&
      !/(시작해 보세요|문의하세요|남겨 주세요|연락 주세요)\.?$/.test(point.trim()),
  );
  const summaryConsultTriggers = triggerCandidates.length >= 2 ? triggerCandidates.slice(0, 3) : [];
  // 핵심 요약 상자에 이미 보인 항목은 '상담 포인트'에서 다시 쓰지 않는다(같은 문장이 두 번 보였다)
  const shownSummaryTriggers = new Set([
    ...(championSummary?.consultTriggers ?? summaryConsultTriggers),
    ...(summaryFromPoints ? summaryCheckItems : []),
  ]);
  const remainingConsultationPoints = distinctConsultationPoints(page).filter(
    (point) => !shownSummaryTriggers.has(point),
  );
  // 한 줄만 남으면 섹션이 비어 보여 숨긴다
  const consultationPointItems =
    remainingConsultationPoints.length >= 2 ? remainingConsultationPoints : [];
  // 핵심 요약에 이미 나온 문장이 대부분인 문단은 '자세히 알아보기'에서 되풀이하지 않는다
  const articleBodyParagraphs = dropParagraphsCoveredBy(introSlots.bodyParagraphs, [
    introSlots.summaryConclusion,
    ...introSlots.heroParagraphs,
    ...(championSummary?.checkItems ?? summaryCheckItems),
    ...(championSummary?.consultTriggers ?? summaryConsultTriggers),
  ]);
  const showArticleBody =
    page.slug !== "부산상속법무사" &&
    page.slug !== "부산상속포기" &&
    articleBodyParagraphs.length > 0;
  const answerFirst = isAnswerFirstPath(page.path);
  if (answerFirst) reserveCaseFile(page.path, page.h1);
  const costEstimatorKinds = getCostEstimatorKinds(page.path);
  const tocItems = buildPageTocItems(page, {
    hasDetailContent: Boolean(children),
    hasArticleBody: showArticleBody,
    // 상속 대표 안내 3곳은 상담 포인트 섹션을 그리지 않는다 — 목차에도 넣지 않는다
    hideConsultationPoints: isInheritanceSurgeryTarget || consultationPointItems.length === 0,
  });
  const isCorporateLegalOps = page.slug === CORPORATE_LEGAL_OPERATIONS_SLUG;
  const conversionFaqs = conversionKey
    ? getConversionFaqsForPage(page.slug, page.path)
    : [];
  const displayFaqs = page.faqs;
  const inheritanceOwnerIntroRemainder =
    page.slug === "부산상속법무사" || page.slug === "부산상속포기"
      ? uniqueParagraphs(page.introParagraphs).slice(2)
      : [];

  const secondVisual = (
    <ArticleVisualSlot
      path={page.path}
      slot="before-procedures"
      category={page.category}
      title={page.h1}
      serviceSlug={page.serviceSlug}
      avoidSrc={coverShown ? [cover.src] : undefined}
    />
  );

  const conversionBlock = (placement: Parameters<typeof ServiceConversionEnhancements>[0]["placement"]) =>
    conversionKey ? (
      <ServiceConversionEnhancements
        conversionKey={conversionKey}
        pageSlug={page.slug}
        serviceSlug={page.category === "service" ? page.slug : undefined}
        placement={placement}
        hasDocumentsSection={page.documents.length > 0}
      />
    ) : null;

  const leadThumbnail = (
    <PageLeadThumbnail
      path={page.path}
      nationwide={showNationwide}
      slug={page.slug}
      serviceSlug={page.serviceSlug}
    />
  );
  // 첫 화면: 도입 첫 문장은 제목 바로 아래, 나머지 문장은 사진 뒤(InheritanceFirstScreen, 2026-12-31)
  const [firstScreenAnswer = "", ...firstScreenRest] = splitSentences(introSlots.heroParagraphs[0] ?? "");

  return (
    <article className="content-stack" data-answer-first={answerFirst || undefined}>
      <Breadcrumb items={page.breadcrumbs} homeLabel={homeBreadcrumbLabel(page.path)} />
      <BreadcrumbJsonLd items={page.breadcrumbs} currentPath={page.path} />
      {isInheritanceLawyerPage ? null : leadThumbnail}
      <JsonLd
        data={buildJsonLdForPageData(page, { extraFaqs: conversionFaqs })}
      />

      {coverShown ? (
        <PageCoverBanner image={cover} />
      ) : null}

      {isInheritanceLawyerPage ? (
        <InheritanceFirstScreen
          h1={page.h1}
          answer={firstScreenAnswer}
          pageSlug={page.slug}
          choices={<InheritanceSituationChoices />}
          photo={leadThumbnail}
          rest={[firstScreenRest.join(" "), ...introSlots.heroParagraphs.slice(1)].filter(Boolean)}
        />
      ) : (
        <PageHero
          path={page.path}
          h1={page.h1}
          introParagraphs={introSlots.heroParagraphs}
          keywords={
            KEYWORD_CHIP_SUPPRESS_CATEGORIES.has(page.category)
              ? []
              : page.primaryKeywords
          }
          ctaLabel={
            page.slug === "상속"
              ? "등기·포기·한정승인 중 무엇이 필요한지 확인"
              : page.slug === "부산상속포기"
                ? "3개월 기한·후순위 먼저 확인"
                : showInheritanceExtras
                  ? "업무 가능 여부 확인하기"
                  : isCorporateLegalOps
                    ? corporateLegalHeroCta
                    : consultationInquiryCopy.ctaShort
          }
          ctaHref={isCorporateLegalOps ? corporateLegalInquiryHref : "/contact/inquiry"}
          showDiagnosisCta={false}
          showAboutLawyerCta={!isBusanInheritanceLocalOwner(page.slug)}
          showNaverBlogCta={shouldShowNaverBlogMoreCta(page.path)}
          showNationwideChip={showNationwide && !isBusanInheritanceLocalOwner(page.slug)}
        />
      )}

      {(() => {
        const serp = hasLead ? undefined : resolveSerpImage(page.path);
        if (!serp) return null;
        return (
          <PageRepresentativeFigure
            image={{
              src: serp.src,
              alt: serp.alt,
              width: serp.width,
              height: serp.height,
            }}
            caption={serp.caption}
          />
        );
      })()}

      {/* 답변 우선 페이지: 도입 → 검색한 질문의 답 → 상담 카드·정리표(2026-12-29) */}
      {answerFirst ? (
        <>
          <ExtraSections
            sections={page.sections}
            lead
            stackTables={isInheritanceLawyerPage}
            afterSection={isInheritanceLawyerPage ? { "who-does-what": <EvidenceFigure {...DONGBU_CERTIFICATE} titleAs="p" /> } : undefined}
          />
          <HeroContactButtons placement="page_hero" pageSlug={page.slug} eagerPhoto={isInheritanceLawyerPage} />
          {isInheritanceLawyerPage ? null : <CaseFileHero path={page.path} title={page.h1} />}
        </>
      ) : null}

      {heroAddon}

      {page.slug === "상속" ? (
        <InheritanceChoiceCards variant="national" />
      ) : null}
      {page.slug === "부산상속법무사" ? <InheritanceChoiceCards /> : null}
      {page.path === "/부산부동산등기" ? (
        <RealEstateRegistrationChoiceCards />
      ) : null}
      {page.path === "/부산법인법무사" ? (
        <CorporateRegistrationChoiceCards />
      ) : null}

      {showInheritanceJourney ? (
        <InheritanceJourneyNav currentSlug={page.slug} />
      ) : null}

      {isInheritanceSurgeryTarget ? null : conversionBlock("top")}

      {isInheritanceLawyerPage ? null : (
        <ArticleSummary
          conclusion={introSlots.summaryConclusion}
          checkItems={championSummary?.checkItems ?? summaryCheckItems}
          consultTriggers={championSummary?.consultTriggers ?? summaryConsultTriggers}
        />
      )}

      {isCorporateLegalOps ? <CorporateLegalOperationsModules /> : null}

      <BusinessCredentialSlot path={page.path} slug={page.slug} />

      {costEstimatorKinds.length > 0 ? (
        <>
          <CostEstimator kinds={costEstimatorKinds} pageSlug={page.slug} />
          <CostExampleSection path={page.path} />
        </>
      ) : (
        <CostEstimatorTeaser path={page.path} serviceSlug={page.serviceSlug} />
      )}

      {inheritanceOwnerIntroRemainder.length > 0 ? (
        <ContentSection
          id="inheritance-owner-guidance"
          title={
            page.slug === "부산상속포기"
              ? "상속포기 판단 전에 확인할 내용"
              : "상속 절차를 정하기 전에"
          }
        >
          <ProseParagraphs paragraphs={inheritanceOwnerIntroRemainder} />
        </ContentSection>
      ) : null}

      {showArticleBody ? (
        <ContentSection id="article-body" title="자세히 알아보기">
          <ProseParagraphs paragraphs={articleBodyParagraphs} />
        </ContentSection>
      ) : null}

      {/* 상속 법무사 페이지는 같은 등기필정보 사진을 역할 설명 뒤에 문구 없이 보여 준다(EvidenceFigure) */}
      {isInheritanceLawyerPage ? null : (
        <ArticleVisualSlot
          path={page.path}
          slot="after-intro"
          category={page.category}
          title={page.h1}
          serviceSlug={page.serviceSlug}
          avoidSrc={coverShown ? [cover.src] : undefined}
        />
      )}

      <PageTableOfContents items={tocItems} />

      {page.procedures.length > 0 ? (
        <ContentSection id="procedures" title={page.proceduresTitle ?? "핵심 절차"}>
          <StepTimeline steps={page.procedures} showOutcome />
          <WarningBox title="절차 안내">
            <p>
              {(page.proceduresTitle ?? "").includes("견적")
                ? "위 순서는 견적을 나누는 일반적인 흐름입니다. 함께 진행할 업무가 늘면 나눠 적는 항목도 늘어납니다."
                : "위 순서는 일반적인 흐름입니다. 내 사건의 단계와 예상 기간은 서류를 보고 상담에서 구체적으로 알려 드립니다."}
            </p>
          </WarningBox>
        </ContentSection>
      ) : null}

      {/* 두 번째 사진은 절차와 서류 사이에 둔다 — 절차 앞이면 PC에서 첫 사진과, 서류가 없으면 업무 기록 사진과 붙는다 */}
      {page.procedures.length > 0 && page.documents.length > 0 && !isInheritanceLawyerPage ? secondVisual : null}

      {page.documents.length > 0 ? (
        <ContentSection id="documents" title={page.documentsTitle ?? "필요 서류"}>
          {page.documentsLead ? (
            <div className="mb-5 md:mb-6">
              <ProseParagraphs paragraphs={[page.documentsLead]} />
            </div>
          ) : null}
          <ChecklistBox
            documents={!(page.documentsTitle ?? "").includes("알려주")}
            items={page.documents}
            note={
              (page.documentsTitle ?? "").includes("알려주")
                ? "서류가 아직 없어도 됩니다. 알고 계신 내용만 알려 주셔도 어떤 항목을 나눌지 먼저 안내합니다."
                : "사건마다 추가 서류가 필요할 수 있습니다. 상담 전에 위 목록을 확인해 두시면 준비가 수월합니다."
            }
          />
        </ContentSection>
      ) : null}

      {showInheritanceExtras && !isInheritanceSurgeryTarget ? (
        <>
          <RemoteInheritanceProcess fromPage={page.slug} />
          <InheritanceCostGuide fromPage={page.slug} />
        </>
      ) : null}

      {/* 실제 업무 기록 ① — 절차·서류를 읽은 직후 */}
      <WorkRecordInline
        path={page.path}
        slot={isInheritanceLawyerPage ? 1 : 0}
        outcomeSteps={page.procedures}
        eager={isInheritanceLawyerPage}
      />

      {!isInheritanceSurgeryTarget && consultationPointItems.length > 0 ? (
        <ContentSection id="consultation-points" title="상담 포인트">
          <ChecklistBox items={consultationPointItems} />
        </ContentSection>
      ) : null}

      <ArticleVisualSlot
        path={page.path}
        slot="before-example"
        category={page.category}
        title={page.h1}
        serviceSlug={page.serviceSlug}
        avoidSrc={coverShown ? [cover.src] : undefined}
      />

      <PageTextCardFigure path={page.path} />
      <PageGallery path={page.path} />
      {/* 부산 구 지역 페이지의 행정동·역별 관할 표. /업무사례 페이지는 RegionCoverageSection에서 이미 보여 준다. */}
      {page.path.startsWith("/업무사례/") ? null : <NeighborhoodJurisdiction path={page.path} />}

      <ContentSection
        id="consultation-example"
        title={
          isInheritanceLawyerPage
            ? "부산 상속 상담에서 자주 만나는 상황"
            : page.consultationExamples
              ? "이해를 돕는 예시"
              : "상담이 필요한 대표 상황"
        }
      >
        {page.consultationExamples ? (
          <p className="body-text mb-4 max-w-3xl">
            개인정보를 빼고 요약한 상담 유형입니다. 내 사건은 서류를 보고 따로
            안내해 드립니다.
          </p>
        ) : null}
        <div
          className={
            // 카드가 하나뿐이면 2열 그리드의 반쪽에 갇히지 않고 한 줄을 모두 쓴다
            page.consultationExamples && page.consultationExamples.length > 1
              ? "grid gap-4 md:grid-cols-2"
              : "grid gap-4"
          }
        >
          {(page.consultationExamples ?? [page.consultationExample]).map(
            (example) => (
              <InfoCard
                key={example.title}
                variant="plain"
                href={
                  example.href && example.href !== page.path
                    ? example.href
                    : undefined
                }
                cue={
                  example.href?.startsWith("/services/cases/") ||
                  example.href?.startsWith("/업무사례/")
                    ? "사례 자세히 보기"
                    : "자세히 보기"
                }
              >
                <h3 className="section-subheading">{example.title}</h3>
                <p className="body-text mt-3">{example.body}</p>
              </InfoCard>
            ),
          )}
        </div>
      </ContentSection>

      {isInheritanceSurgeryTarget ? null : conversionBlock("detail")}

      {isInheritanceLawyerPage ? <CaseFileHero path={page.path} title={page.h1} /> : null}

      <ExtraSections sections={page.sections} stackTables={isInheritanceLawyerPage} />

      {children ? (
        <ContentSection id="detail-content" title="상세 안내">
          <div className="mdx-content prose-measure">{children}</div>
        </ContentSection>
      ) : null}

      {answerFirst ? <OfficeProfileCard path={page.path} /> : null}

      {isInheritanceLawyerPage ? null : (
        <>
          <CoreLandingEvidence path={page.path} />

          {/* 실제 업무 기록 ② — 상세 안내를 다 읽고 FAQ로 넘어가기 전 */}
          <WorkRecordInline path={page.path} slot={1} outcomeSteps={page.procedures} />
        </>
      )}

      <QueryAnswerSection path={page.path} />

      {/* 전국 의뢰 안내는 본문 뒤, 자주 묻는 질문 앞에 — 첫 화면은 제목·요약·본문이 먼저 보이게(2026-12-12) */}
      {showRemoteBanner ? (
        <NationwideServiceCard
          headline={getNationwideBannerHeadline(page.slug)}
        />
      ) : null}

      {displayFaqs.length > 0 ? (
        <ContentSection id="faq" title="자주 묻는 질문">
          <FAQAccordion items={displayFaqs} />
        </ContentSection>
      ) : null}

      {conversionBlock("post-faq")}

      {page.path === "/부산법인법무사" || page.path === "/부산부동산등기" ? null : (
        <PageSerpCarousel path={page.path} />
      )}

      <ContentSection id="related" title="관련 페이지">
        <RelatedContentGrid links={page.internalLinks} />
      </ContentSection>

      {conversionBlock("footer")}

      {recommendationSource ? (
        <RelatedRecommendations source={recommendationSource} />
      ) : null}

      <div id="consultation" className="space-y-6">
        <CTASection
          pageType="faq"
          title={isCorporateLegalOps ? corporateLegalHeroCta : page.ctaTitle}
          description={
            isCorporateLegalOps
              ? "대표·임원·본점·목적·자본 등 변경 사실과 등기부만 알려 주시면, 필요한 등기와 준비서류부터 확인합니다."
              : page.ctaText
          }
          pageSlug={page.slug}
        />
      </div>
    </article>
  );
}
