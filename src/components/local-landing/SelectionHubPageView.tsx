import { Breadcrumb } from "@/components/navigation/Breadcrumb";
import Link from "next/link";
import { ServiceConversionEnhancements } from "@/components/conversion";
import { resolveConversionKey } from "@/lib/service-conversion";
import { BreadcrumbJsonLd } from "@/components/seo/BreadcrumbJsonLd";
import { JsonLd } from "@/components/seo/JsonLd";
import { FAQAccordion } from "@/components/sections/FAQAccordion";
import { PageCoverBanner } from "@/components/sections/PageCoverBanner";
import {
  ArticleSummary,
  ChecklistBox,
  ComparisonTable,
  ConsultationCTA,
  ContentSection,
  PageHero,
  PageTableOfContents,
  ProseParagraphs,
  RelatedContentGrid,
  WarningBox,
} from "@/components/readability";
import { PageSerpCarousel } from "@/components/carousel/PageSerpCarousel";
import { NationwideServiceCard } from "@/components/nationwide/NationwideServiceCard";
import { ArticleVisualSlot } from "@/components/media/ArticleVisual";
import { shouldShowNationwideRegionChip } from "@/lib/nationwide/show-region-chip";
import { getSelectionHubContent } from "@/lib/local-landing/selection";
import { getCoverImageForPageData } from "@/lib/pageData/cover-image";
import { buildJsonLdForPageData } from "@/lib/pageData/json-ld";
import type { PageData } from "@/lib/pageData/types";
import { consultationInquiryCopy } from "@/lib/consultation-inquiry";
import { ConsultationButtons } from "@/components/consultation/ConsultationButtons";
import { getDirectConsultationChannels } from "@/lib/contact";
import { PageLeadThumbnail, hasPageLeadThumbnail } from "@/components/media/PageLeadThumbnail";
import { QueryAnswerSection } from "@/components/seo/QueryAnswerSection";
import { WorkRecordInline } from "@/components/trust/WorkRecordInline";
import { homeBreadcrumbLabel } from "@/lib/seo/home-breadcrumb-label";

type SelectionHubPageViewProps = {
  page: PageData;
};

export function SelectionHubPageView({ page }: SelectionHubPageViewProps) {
  const content = getSelectionHubContent(page.slug);
  if (!content) return null;

  const isConsultPrep = page.slug === "부산법무사상담";
  const cover = getCoverImageForPageData(page);
  const conversionKey = resolveConversionKey(page);

  const faqSchemaPage: PageData = {
    ...page,
    faqs: content.faqs,
    includeFaqSchema: true,
  };

  const tocItems = isConsultPrep
    ? [
        { id: "service-checkpoints", label: "어떤 문제인가요?" },
        { id: "selection-criteria", label: "처음 알려주실 정보" },
        { id: "lawyer", label: "안윤정 법무사" },
        { id: "channels", label: "상담 방법" },
        { id: "docs-by-work", label: "업무별 기본 자료" },
        { id: "free-scope", label: "초기 안내와 정식 수임" },
        { id: "cost-structure", label: "비용 확인" },
        { id: "faq", label: "자주 묻는 질문" },
      ]
    : [
        { id: "article-body", label: "본문 안내" },
        { id: "selection-criteria", label: "선택 전 확인할 기준" },
        { id: "service-checkpoints", label: "업무별로 확인할 점" },
        ...(content.comparisonRows
          ? [{ id: "comparison", label: content.comparisonTitle ?? "비교" }]
          : []),
        ...content.extraSections.map((s) => ({ id: s.id, label: s.title })),
        { id: "preparation", label: "상담 전 준비서류" },
        { id: "related", label: "관련 페이지" },
        { id: "faq", label: "자주 묻는 질문" },
        { id: "consultation", label: "상담 문의" },
      ];

  // 「부산 법무사 사무소」는 부산에 있는 사무소를 찾는 검색이다. 첫 화면에 '부산이 아니어도 괜찮습니다'·전국 비대면 카드를
  // 먼저 내면 검색 의도와 반대 문장으로 시작한다(2026-11-23). 비대면 안내는 본문 '방문·비대면 이용 흐름'에 그대로 있다.
  const isLocalOfficePage = page.slug === "부산법무사무소";
  const showNationwide =
    !isConsultPrep &&
    !isLocalOfficePage &&
    shouldShowNationwideRegionChip(page.path, page.slug, page.serviceSlug);

  const bodyParagraphs = isConsultPrep
    ? []
    : [
        ...content.heroParagraphs.slice(1),
        content.searchIntents.length > 0
          ? `이런 경우에 많이 찾아오십니다. ${content.searchIntents.slice(0, 3).join(" ")}`
          : "",
        content.selectionCriteria.length > 0
          ? `추천·후기·비용만으로 결정하기 전, ${content.selectionCriteria.slice(0, 2).join(" ")} 같은 기준을 먼저 확인해 보시면 상담이 구체적입니다.`
          : "",
      ].filter((p) => p.trim().length > 0);

  const comparisonColumns = content.comparisonRows
    ? isConsultPrep
      ? [
          { key: "aspect", header: "구분" },
          { key: "left", header: "안내·확인 내용" },
          { key: "right", header: "함께 볼 내용" },
        ]
      : [
          { key: "aspect", header: "항목" },
          { key: "left", header: "흔한 선택" },
          { key: "right", header: "확인할 기준" },
        ]
    : [];

  const inquiryBase = `/contact/inquiry?from=${encodeURIComponent(page.slug)}&field=${encodeURIComponent(page.serviceSlug ?? "inheritance-registration")}`;
  const inquiryCost = `${inquiryBase}&intent=${encodeURIComponent("준비서류와 비용 확인")}`;
  const inquirySituation = `${inquiryBase}&intent=${encodeURIComponent("현재 상황 안내")}`;

  return (
    <article className="content-stack">
      <Breadcrumb items={page.breadcrumbs} homeLabel={homeBreadcrumbLabel(page.path)} />
      <BreadcrumbJsonLd items={page.breadcrumbs} currentPath={page.path} />
      <PageLeadThumbnail
        path={page.path}
        nationwide={showNationwide}
        slug={page.slug}
        serviceSlug={page.serviceSlug}
      />
      <JsonLd data={buildJsonLdForPageData(faqSchemaPage)} />

      {hasPageLeadThumbnail(page.path) ? null : <PageCoverBanner image={cover} />}

      <PageHero
        path={page.path}
        h1={content.h1}
        eyebrow={content.eyebrow}
        introParagraphs={content.heroParagraphs}
        keywords={[]}
        ctaHref={isConsultPrep ? inquiryBase : "/contact/inquiry"}
        ctaLabel={isConsultPrep ? "업무 가능 여부 확인하기" : consultationInquiryCopy.ctaShort}
        secondaryCta={
          page.slug === "부산등기법무사추천"
            ? { href: "/부산등기법무사", label: "부산 등기 법무사" }
            : isConsultPrep
            ? { href: "/about", label: "안윤정 법무사 소개" }
            : { href: "/부산법무사상담", label: "부산 전역 상담 안내" }
        }
        showDiagnosisCta={false}
        showNationwideChip={showNationwide}
        showNaverReservation={isConsultPrep ? true : undefined}
      />

      {isConsultPrep ? (
        <div className="rounded-2xl border border-beige-dark bg-cream/40 px-5 py-5 md:px-6">
          <p className="text-sm font-semibold text-navy md:text-base">
            전화 · 카카오톡 · 네이버톡톡 · 방문 예약
          </p>
          <p className="mt-1 text-sm text-navy/70">
            안윤정 법무사가 직접 상담합니다. 편한 채널 하나만 고르시면 됩니다.
          </p>
          <div className="mt-4">
            <ConsultationButtons
              channels={getDirectConsultationChannels()}
              theme="light"
              layout="grid"
              pageSlug={page.slug}
              naverPlace
              naverPlacement="page_conversion"
            />
          </div>
        </div>
      ) : null}


      {conversionKey ? (
        <ServiceConversionEnhancements
          conversionKey={conversionKey}
          pageSlug={page.slug}
          placement="top"
        />
      ) : null}

      <ArticleSummary
        conclusion={
          content.summaryBullets.slice(0, 2).join(" ") ||
          content.heroParagraphs[0]
        }
        checkItems={content.selectionCriteria.slice(0, 3)}
        consultTriggers={
          isConsultPrep ? [] : content.searchIntents.slice(0, 3)
        }
      />

      {bodyParagraphs.length > 0 ? (
        <ContentSection id="article-body" title="자세히 알아보기">
          <div className="article-body">
            {bodyParagraphs.map((paragraph) => (
              <p key={paragraph.slice(0, 40)}>{paragraph}</p>
            ))}
          </div>
        </ContentSection>
      ) : null}

      <ArticleVisualSlot
        path={page.path}
        slot="after-intro"
        category={page.category}
        title={page.h1}
        serviceSlug={page.serviceSlug}
      />

      <PageTableOfContents items={tocItems} />

      {isConsultPrep ? (
        <ContentSection
          id="service-checkpoints"
          title="어떤 문제로 상담하시나요?"
        >
          <div className="space-y-6">
            {content.serviceCheckpoints.map((block) => (
              <div key={block.title}>
                <h3 className="text-base font-semibold text-navy md:text-lg">
                  {block.title}
                </h3>
                <div className="mt-3">
                  <ChecklistBox items={block.items} />
                </div>
              </div>
            ))}
          </div>
        </ContentSection>
      ) : null}

      <ContentSection
        id="selection-criteria"
        title={isConsultPrep ? "처음 알려주시면 되는 정보" : "선택 전 확인할 기준"}
      >
        <ChecklistBox items={content.selectionCriteria} />
      </ContentSection>

      {isConsultPrep ? null : (
        <ContentSection
          id="service-checkpoints"
          title="업무별로 확인할 점"
        >
          <div className="space-y-6">
            {content.serviceCheckpoints.map((block) => (
              <div key={block.title}>
                <h3 className="text-base font-semibold text-navy md:text-lg">
                  {block.title}
                </h3>
                <div className="mt-3">
                  <ChecklistBox items={block.items} />
                </div>
              </div>
            ))}
          </div>
        </ContentSection>
      )}

      {/* 실제 업무 기록 ① — 선택 기준·확인 항목을 읽은 직후 */}
      <WorkRecordInline path={page.path} slot={0} />

      {!isConsultPrep && content.comparisonRows && content.comparisonRows.length > 0 ? (
        <ContentSection
          id="comparison"
          title={content.comparisonTitle ?? "비교"}
        >
          <ComparisonTable
            columns={comparisonColumns}
            rows={content.comparisonRows}
            caption={content.comparisonTitle}
          />
          {content.comparisonNote ? (
            <WarningBox title="비교 안내">
              <p>{content.comparisonNote}</p>
            </WarningBox>
          ) : null}
        </ContentSection>
      ) : null}

      {content.extraSections.map((section) => (
        <ContentSection key={section.id} id={section.id} title={section.title}>
          <ProseParagraphs paragraphs={section.paragraphs} />
          {section.items && section.items.length > 0 ? (
            <div className="mt-4">
              <ChecklistBox items={section.items} />
            </div>
          ) : null}
          {section.links && section.links.length > 0 ? (
            <div className="mt-4">
              <RelatedContentGrid links={section.links} />
            </div>
          ) : null}
        </ContentSection>
      ))}

      <WorkRecordInline path={page.path} slot={1} />

      <ContentSection id="preparation" title="상담 전 준비서류">
        <ChecklistBox
          documents
          items={content.preparationDocs}
          note={content.preparationNote}
        />
      </ContentSection>

      <PageSerpCarousel path={`/${page.slug}`} />

      {/* 두 번째 사진은 다른 사진(첫 사진·업무 기록·텍스트 카드)과 붙지 않는 자리에 둔다 */}
      <ArticleVisualSlot
        path={page.path}
        slot="before-procedures"
        category={page.category}
        title={page.h1}
        serviceSlug={page.serviceSlug}
      />

      <ContentSection id="related" title="관련 페이지">
        <RelatedContentGrid links={content.relatedLinks} />
      </ContentSection>

      <QueryAnswerSection path={page.path} />

      {/* 전국 의뢰 안내는 본문 뒤, 자주 묻는 질문 앞에(2026-12-12) */}
      {showNationwide ? <NationwideServiceCard /> : null}

      <ContentSection id="faq" title="자주 묻는 질문">
        <FAQAccordion items={content.faqs} />
      </ContentSection>

      <div id="consultation">
        <ConsultationCTA
          title={isConsultPrep ? "업무 가능 여부부터 확인해 보세요" : "상담 문의"}
          description={content.bottomCtaText}
          buttonLabel={
            isConsultPrep ? "업무 가능 여부 확인하기" : consultationInquiryCopy.ctaPrimary
          }
          inquiryField={page.serviceSlug}
          fromPage={page.slug}
          intent={isConsultPrep ? "업무 가능 여부 확인" : undefined}
        />
        {isConsultPrep ? (
          <div className="mt-4 hidden flex-col gap-2 sm:flex-row lg:flex">
            <Link
              href={inquiryCost}
              className="btn-secondary inline-flex min-h-11 flex-1 items-center justify-center px-5 text-sm"
            >
              준비서류와 비용 문의하기
            </Link>
            <Link
              href={inquirySituation}
              className="btn-secondary inline-flex min-h-11 flex-1 items-center justify-center px-5 text-sm"
            >
              현재 상황 남기기
            </Link>
          </div>
        ) : null}
      </div>

      {conversionKey ? (
        <ServiceConversionEnhancements
          conversionKey={conversionKey}
          pageSlug={page.slug}
          placement="footer"
        />
      ) : null}
    </article>
  );
}
