import { CoreLandingEvidence } from "@/components/trust/CoreLandingExtras";
import {
  InheritanceCostGuide,
  InheritanceJourneyNav,
  RemoteInheritanceProcess,
} from "@/components/inheritance";
import {
  RemoteCostChecklist,
  RemoteLegalProcess,
  RemoteServiceMatrixTable,
} from "@/components/remote";
import { isInheritanceJourneyPage } from "@/lib/inheritance/journey";
import { Breadcrumb } from "@/components/navigation/Breadcrumb";
import { ServiceConversionEnhancements } from "@/components/conversion";
import { resolveConversionKey } from "@/lib/service-conversion";
import { BreadcrumbJsonLd } from "@/components/seo/BreadcrumbJsonLd";
import { JsonLd } from "@/components/seo/JsonLd";
import { FAQAccordion } from "@/components/sections/FAQAccordion";
import { PageCoverBanner } from "@/components/sections/PageCoverBanner";
import { ArticleVisualSlot } from "@/components/media/ArticleVisual";
import { PageTextCardFigure } from "@/components/media/PageTextCard";
import { PageGallery } from "@/components/media/PageGallery";
import { PageSerpCarousel } from "@/components/carousel/PageSerpCarousel";
import { RelatedRecommendations } from "@/components/internal-links/RelatedRecommendations";
import {
  ArticleSummary,
  ChecklistBox,
  ConsultationCTA,
  ContentSection,
  PageHero,
  PageTableOfContents,
  ProseParagraphs,
  RelatedContentGrid,
  StepTimeline,
  WarningBox,
} from "@/components/readability";
import { SectionTable } from "@/components/readability/SectionTable";
import { getServiceDomain } from "@/lib/internal-links/domains";
import { getSearchIntentContent } from "@/lib/local-landing/search-intent";
import { subproxyJurisdictionData } from "@/lib/local-landing/search-intent";
import { MassRegistryB2BAddon } from "@/components/b2b/MassRegistryB2BAddon";
import { getCoverImageForPageData } from "@/lib/pageData/cover-image";
import { NationwideServiceCard } from "@/components/nationwide/NationwideServiceCard";
import {
  getNationwideBannerHeadline,
  shouldShowNationwideRegionChip,
} from "@/lib/nationwide/show-region-chip";
import Link from "next/link";
import { ActionCard } from "@/components/ui/ActionCard";
import { CardCue } from "@/components/ui/CardCue";
import { buildJsonLdForPageData } from "@/lib/pageData/json-ld";
import type { PageData } from "@/lib/pageData/types";
import { dropParagraphsCoveredBy } from "@/lib/pageData/template-helpers";
import { consultationInquiryCopy } from "@/lib/consultation-inquiry";
import { getCostFaqsForSlug } from "@/data/seo/cost-intent-modules";
import { PageLeadThumbnail, hasPageLeadThumbnail } from "@/components/media/PageLeadThumbnail";
import { QueryAnswerSection } from "@/components/seo/QueryAnswerSection";
import { WorkRecordInline } from "@/components/trust/WorkRecordInline";
import { COURT_KIND, buildHowToJsonLd, getKeywordHeading } from "@/lib/seo/keyword-headings";
import { CourtJurisdictionBox } from "@/components/seo/CourtJurisdictionBox";
import { getCanonicalUrl } from "@/lib/seo/metadata";
import { homeBreadcrumbLabel } from "@/lib/seo/home-breadcrumb-label";

type SearchIntentPageViewProps = {
  page: PageData;
};

export function SearchIntentPageView({ page }: SearchIntentPageViewProps) {
  const content = getSearchIntentContent(page.slug);
  if (!content) return null;

  const cover = getCoverImageForPageData(page);
  const conversionKey = resolveConversionKey(page);
  const recommendationSource = content.serviceSlug
    ? {
        kind: "service" as const,
        slug: page.slug,
        path: page.path,
        serviceSlug: content.serviceSlug,
        category: getServiceDomain(content.serviceSlug) ?? page.category,
        relatedServices: [content.serviceSlug],
        tags: content.primaryKeywords,
      }
    : undefined;

  const costFaqs = getCostFaqsForSlug(page.slug).filter(
    (faq) => !content.faqs.some((row) => row.question === faq.question),
  );
  const displayFaqs = [...content.faqs, ...costFaqs];
  const costSections = page.sections.filter((section) =>
    section.id?.startsWith("cost-intent-"),
  );

  // 순위가 약한 담당 페이지만: 소제목에 검색어, 절차는 HowTo 구조화 데이터
  const kw = getKeywordHeading(page.slug);
  const heading = (generic: string) => (kw ? `${kw} ${generic}` : generic);

  const faqSchemaPage: PageData = {
    ...page,
    faqs: displayFaqs,
    includeFaqSchema: true,
  };

  const showJourney =
    content.showInheritanceJourney !== false &&
    isInheritanceJourneyPage(page.slug);

  const isJeonseVictimHub = content.slug === "전세사기피해대응절차";

  const tocItems = [
    ...(showJourney
      ? [{ id: "inheritance-journey", label: "절차 여정" }]
      : []),
    ...(content.situationNav?.length
      ? [{ id: "situation-nav", label: "지금 어떤 상황이신가요?" }]
      : []),
    ...(content.featuredChecklist?.length
      ? [{ id: "first-checks-list", label: `먼저 확인할 ${content.featuredChecklist.length}가지` }]
      : []),
    { id: "article-body", label: "자세히 알아보기" },
    ...(content.proseSections?.map((s) => ({ id: s.id, label: s.title })) ??
      []),
    ...costSections.map((s) => ({
      id: s.id ?? s.title,
      label: s.title,
    })),
    ...(content.officialSources?.length
      ? [{ id: "official-sources", label: "공식 법령·공공 안내" }]
      : []),
    { id: "documents", label: content.documentsTitle ?? "준비서류" },
    { id: "procedures", label: content.proceduresTitle ?? "절차" },
    ...(content.showRemoteInheritance
      ? [{ id: "remote-inheritance", label: "비대면 진행" }]
      : []),
    ...(content.showRemoteLegalProcess
      ? [{ id: "remote-legal-process", label: "방문 전 확인" }]
      : []),
    ...(content.showRemoteServiceMatrix
      ? [{ id: "remote-service-matrix", label: "원격 적합도" }]
      : []),
    ...(content.showInheritanceCostGuide
      ? [{ id: "inheritance-cost-guide", label: "비용 안내" }]
      : []),
    ...(content.showRemoteCostChecklist
      ? [{ id: "remote-cost-checklist", label: "비용 확인 정보" }]
      : []),
    { id: "mistakes", label: "자주 하는 실수" },
    { id: "faq", label: "자주 묻는 질문" },
    ...(content.relatedCaseLinks.length > 0
      ? [{ id: "related-cases", label: "관련 사례" }]
      : []),
    { id: "related-services", label: "관련 서비스" },
    { id: "consultation", label: "상담 문의" },
  ];

  const showNationwide =
    page.slug !== "부산상속전문법무사" &&
    shouldShowNationwideRegionChip(page.path, page.slug, page.serviceSlug);

  const bodyParagraphCandidates = [
    ...content.heroParagraphs.slice(1),
    ...(content.suppressKeywordChips
      ? []
      : [
          content.searchIntents.length > 0
            ? `이런 상담이 많습니다. ${content.searchIntents.slice(0, 3).join(" ")}`
            : "",
          content.whenNeeded.length > 0
            ? `언제 필요한지부터 보면 판단이 쉬워집니다. ${content.whenNeeded.slice(0, 3).join(" ")}`
            : "",
        ]),
  ].filter((p) => p.trim().length > 0);
  // 핵심 요약(결론·확인 사항·상담 상황)에 이미 나온 문장은 '자세히 알아보기'에서 되풀이하지 않는다
  const bodyParagraphs = dropParagraphsCoveredBy(bodyParagraphCandidates, [
    ...content.summaryBullets.slice(0, 2),
    ...content.documents.slice(0, 3),
    ...content.whenNeeded.slice(0, 3),
  ]);
  const visibleToc = tocItems.filter((item) => {
    if (item.id === "article-body") return bodyParagraphs.length > 0;
    if (item.id === "documents") return content.documents.length > 0;
    if (item.id === "procedures") return content.procedures.length > 0;
    if (item.id === "mistakes") return content.commonMistakes.length > 0;
    return true;
  });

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
      {kw && content.procedures.length >= 3 ? (
        <JsonLd data={buildHowToJsonLd(content.proceduresTitle ?? heading("절차"), getCanonicalUrl(page.path), content.procedures)} />
      ) : null}

      {hasPageLeadThumbnail(page.path) ? null : <PageCoverBanner image={cover} />}

      <PageHero
        path={page.path}
        h1={content.h1}
        eyebrow={content.eyebrow}
        intro={content.heroParagraphs[0]}
        keywords={
          content.suppressKeywordChips === false ? content.primaryKeywords : []
        }
        ctaLabel={
          content.showRemoteInheritance ||
          content.showInheritanceCostGuide ||
          content.showRemoteLegalProcess ||
          content.showRemoteCostChecklist
            ? "업무 가능 여부 확인하기"
            : consultationInquiryCopy.ctaShort
        }
        showDiagnosisCta={false}
        showAboutLawyerCta
        showNationwideChip={showNationwide}
      />

      {COURT_KIND[page.slug] ? <CourtJurisdictionBox kind={COURT_KIND[page.slug]} /> : null}

      {content.situationNav?.length ? (
        <ContentSection id="situation-nav" title="지금 어떤 상황이신가요?">
          <div className="grid gap-3 sm:grid-cols-2 sm:[&>*:last-child:nth-child(odd)]:col-span-2">
            {content.situationNav.map((item) => {
              const className =
                "block rounded-xl border border-beige-dark bg-white px-4 py-4 no-underline transition hover:border-navy/30 card-action";
              const inner = (
                <>
                  <strong className="block text-navy">{item.title}</strong>
                  <span className="mt-1 block text-sm text-navy/70">
                    {item.description}
                  </span>
                </>
              );
              return item.href.startsWith("#") ? (
                <a key={item.title} href={item.href} className={className}>
                  {inner}
                </a>
              ) : (
                <Link key={item.title} href={item.href} className={className}>
                  {inner}
                </Link>
              );
            })}
          </div>
        </ContentSection>
      ) : null}

      {content.featuredChecklist?.length ? (
        <ContentSection id="first-checks-list" title={`먼저 확인할 ${content.featuredChecklist.length}가지`}>
          <ChecklistBox items={content.featuredChecklist} />
        </ContentSection>
      ) : (
        <ArticleSummary
          conclusion={
            content.summaryBullets.slice(0, 2).join(" ") ||
            content.heroParagraphs[0]
          }
          checkItems={content.documents.slice(0, 3)}
          consultTriggers={content.whenNeeded.slice(0, 3)}
        />
      )}

      {showJourney ? (
        <InheritanceJourneyNav currentSlug={page.slug} />
      ) : null}

      {bodyParagraphs.length > 0 ? (
        <ContentSection id="article-body" title={kw ? `${kw}, 자세히 알아보기` : "자세히 알아보기"}>
          <div className="article-body">
            {bodyParagraphs.map((paragraph) => (
              <p key={paragraph.slice(0, 40)}>{paragraph}</p>
            ))}
          </div>
        </ContentSection>
      ) : null}

      {content.proseSections?.map((section) => (
        <ContentSection key={section.id} id={section.id} title={section.title}>
          <ProseParagraphs paragraphs={section.paragraphs} />
          {section.table ? <SectionTable table={section.table} /> : null}
        </ContentSection>
      ))}

      {costSections.map((section) => (
        <ContentSection
          key={section.id ?? section.title}
          id={section.id ?? section.title}
          title={section.title}
        >
          <p className="body-text max-w-3xl text-navy/80">{section.body}</p>
          {section.items && section.items.length > 0 ? (
            <div className="mt-4">
              <ChecklistBox items={section.items} />
            </div>
          ) : null}
          {section.links && section.links.length > 0 ? (
            <div className="mt-6">
              <RelatedContentGrid links={section.links} />
            </div>
          ) : null}
        </ContentSection>
      ))}

      {content.officialSources?.length ? (
        <ContentSection id="official-sources" title="공식 법령·공공 안내">
          <p className="mb-3 text-sm text-navy/75">
            {content.officialSourcesNote ??
              "블로그가 아니라 국가법령정보센터·HUG·부산시 공식 안내를 기준으로 합니다."}{" "}
            지원 요건과 연락처는 바뀔 수 있으니 방문 전에 원문을 확인하세요.
          </p>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed md:text-base">
            {content.officialSources.map((source) => (
              <li key={source.href}>
                <a
                  href={source.href}
                  className="font-medium text-navy underline underline-offset-2"
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  {source.label}
                </a>
                {source.note ? (
                  <span className="text-navy/70"> — {source.note}</span>
                ) : null}
              </li>
            ))}
          </ul>
        </ContentSection>
      ) : null}

      <ArticleVisualSlot
        path={page.path}
        slot="after-intro"
        category={page.category}
        title={page.h1}
        serviceSlug={page.serviceSlug}
      />

      {conversionKey ? (
        <ServiceConversionEnhancements
          conversionKey={conversionKey}
          pageSlug={page.slug}
          placement="top"
        />
      ) : null}

      <PageTableOfContents items={visibleToc} />

      {page.slug === "부산등기복대리" ? (
        <ContentSection id="jurisdictions" title="관할별 안내(사전 확인)">
          <p className="mb-4 text-sm text-navy/75">
            가능 여부는 일정·서류에 따라 달라질 수 있습니다. 수행하지 않는 업무를
            가능하다고 표시하지 않습니다.
          </p>
          <div className="space-y-4">
            {subproxyJurisdictionData.map((row) => {
              const officeHref = "officeHref" in row ? row.officeHref : undefined;
              const body = (
                <>
                <h3 className="font-semibold text-navy">{row.officeName}</h3>
                <p className="mt-1 text-sm text-navy/75">{row.jurisdiction}</p>
                <p className="mt-2 text-sm">
                  <span className="font-medium">가능 업무: </span>
                  {row.acceptedWork.join(", ")}
                </p>
                <p className="mt-1 text-sm">
                  <span className="font-medium">제외: </span>
                  {row.excludedWork.join(", ")}
                </p>
                <p className="mt-1 text-sm text-navy/70">{row.contactNotice}</p>
                </>
              );
              return officeHref ? (
                <ActionCard
                  key={row.officeName}
                  href={officeHref}
                  className="card-action--cued block px-4 py-4"
                >
                  {body}
                  <CardCue>{`${row.officeName} 접수 안내`}</CardCue>
                </ActionCard>
              ) : (
                <div key={row.officeName} className="card-static px-4 py-4">
                  {body}
                </div>
              );
            })}
          </div>
        </ContentSection>
      ) : null}

      {content.documents.length > 0 ? (
        <ContentSection id="documents" title={content.documentsTitle ?? heading("준비서류")}>
          <ChecklistBox
            documents
            items={content.documents}
            note={content.documentsNote}
          />
        </ContentSection>
      ) : null}

      {/* 두 번째 사진은 서류와 절차 사이에 둔다 — 서류가 없으면 첫 사진과 붙으므로 쓰지 않는다 */}
      {content.documents.length > 0 ? (
        <ArticleVisualSlot
          path={page.path}
          slot="before-procedures"
          category={page.category}
          title={page.h1}
          serviceSlug={page.serviceSlug}
        />
      ) : null}

      {content.procedures.length > 0 ? (
        <ContentSection id="procedures" title={content.proceduresTitle ?? heading("절차")}>
          <StepTimeline steps={content.procedures} showOutcome />
        </ContentSection>
      ) : null}

      {/* 업무 기록 사진은 다른 사진과 붙지 않게 절차 뒤·실수 모음 뒤에 둔다 */}
      {content.documents.length > 0 || content.procedures.length > 0 ? (
        <WorkRecordInline path={page.path} slot={0} outcomeSteps={content.procedures} />
      ) : null}

      {content.showRemoteInheritance ? (
        <RemoteInheritanceProcess fromPage={page.slug} />
      ) : null}

      {content.showRemoteLegalProcess ? (
        <RemoteLegalProcess
          fromPage={page.slug}
          inquiryField={content.serviceSlug}
        />
      ) : null}

      {content.showRemoteServiceMatrix ? (
        <RemoteServiceMatrixTable />
      ) : null}

      {content.showInheritanceCostGuide ? (
        <InheritanceCostGuide fromPage={page.slug} />
      ) : null}

      {content.showRemoteCostChecklist ? (
        <RemoteCostChecklist
          fromPage={page.slug}
          inquiryField={content.serviceSlug}
          variant={content.remoteCostChecklistVariant ?? "inheritance"}
        />
      ) : null}

      {content.commonMistakes.length > 0 ? (
        <ContentSection id="mistakes" title={kw ? `${kw} 자주 하는 실수` : "자주 하는 실수"}>
          <WarningBox title="상담 전에 자주 놓치는 부분">
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-navy/85 md:text-base">
              {content.commonMistakes.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </WarningBox>
        </ContentSection>
      ) : null}

      {content.commonMistakes.length > 0 ? <WorkRecordInline path={page.path} slot={1} outcomeSteps={content.procedures} /> : null}

      <PageTextCardFigure path={page.path} />
      <PageGallery path={page.path} />

      <CoreLandingEvidence path={page.path} />

      <QueryAnswerSection path={page.path} />

      {/* 전국 의뢰 안내는 본문 뒤에 — H1 옆 '전국 의뢰 가능' 표시가 첫 화면에서 같은 뜻을 전한다(2026-12-12) */}
      {showNationwide ? (
        <NationwideServiceCard headline={getNationwideBannerHeadline(page.slug)} />
      ) : null}

      <ContentSection id="faq" title={heading("자주 묻는 질문")}>
        <FAQAccordion items={displayFaqs} />
      </ContentSection>

      {page.slug === "부산집단등기" ? <MassRegistryB2BAddon /> : null}

      {/* 연결할 사례가 없으면 '관련 사례' 제목 아래 목록 링크 하나만 남아 빈 섹션처럼 보여 숨긴다 */}
      {content.relatedCaseLinks.length > 0 ? (
        <ContentSection id="related-cases" title="관련 사례">
          <RelatedContentGrid links={content.relatedCaseLinks} />
        </ContentSection>
      ) : null}

      <PageSerpCarousel path={page.path} />

      <ContentSection id="related-services" title="관련 서비스">
        <RelatedContentGrid links={content.relatedServiceLinks} />
        <div className="mt-6">
          <RelatedContentGrid links={content.relatedGuideLinks} />
        </div>
      </ContentSection>

      {recommendationSource ? (
        <RelatedRecommendations
          source={recommendationSource}
          title="함께 보면 좋은 안내"
        />
      ) : null}

      <div id="consultation">
        <ConsultationCTA
          title={
            isJeonseVictimHub
              ? "전세사기인지 정확히 판단되지 않아도 괜찮습니다"
              : "현재 상황에 필요한 절차부터 확인해보세요"
          }
          description={content.bottomCtaText}
          buttonLabel={
            isJeonseVictimHub
              ? "전세보증금 문제 문의"
              : content.showRemoteInheritance ||
                  content.showInheritanceCostGuide ||
                  page.slug.includes("증여")
                ? "업무 가능 여부 확인하기"
                : consultationInquiryCopy.ctaPrimary
          }
          inquiryField={content.serviceSlug ?? page.serviceSlug}
          fromPage={page.slug}
          showAboutLawyer={!isJeonseVictimHub}
          intent={
            isJeonseVictimHub
              ? "전세보증금 미반환·피해 대응 순서 확인"
              : page.slug.includes("증여")
                ? "증여등기 서류·비용 구성 확인"
                : content.showInheritanceCostGuide || content.showRemoteInheritance
                  ? "상속 절차·비용 확인"
                  : undefined
          }
        />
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
