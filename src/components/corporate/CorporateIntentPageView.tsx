import Link from "next/link";
import { Breadcrumb } from "@/components/navigation/Breadcrumb";
import { BreadcrumbJsonLd } from "@/components/seo/BreadcrumbJsonLd";
import { JsonLd } from "@/components/seo/JsonLd";
import { FAQAccordion } from "@/components/sections/FAQAccordion";
import { CTASection } from "@/components/sections/CTASection";
import {
  ArticleSummary,
  ChecklistBox,
  ComparisonTable,
  ContentSection,
  PageHero,
  PageTableOfContents,
  RelatedContentGrid,
  StepTimeline,
  WarningBox,
} from "@/components/readability";
import { ArticleVisualSlot } from "@/components/media/ArticleVisual";
import { PageGallery } from "@/components/media/PageGallery";
import { BusinessCredentialSlot } from "@/components/credentials/BusinessCredentialSlot";
import { NationwideServiceCard } from "@/components/nationwide/NationwideServiceCard";
import { getCorporateContent } from "@/lib/corporate-intent/content";
import { shouldShowNationwideRegionChip } from "@/lib/nationwide/show-region-chip";
import { buildJsonLdForPageData } from "@/lib/pageData/json-ld";
import { getCoverImageForPageData } from "@/lib/pageData/cover-image";
import type { PageData } from "@/lib/pageData/types";
import { HubChildLinks } from "@/components/seo/HubChildLinks";
import { PageSerpCarousel } from "@/components/carousel/PageSerpCarousel";
import { PageLeadThumbnail, hasPageLeadThumbnail } from "@/components/media/PageLeadThumbnail";
import { dropParagraphsCoveredBy } from "@/lib/pageData/template-helpers";
import { QueryAnswerSection } from "@/components/seo/QueryAnswerSection";
import { WorkRecordInline } from "@/components/trust/WorkRecordInline";
import { homeBreadcrumbLabel } from "@/lib/seo/home-breadcrumb-label";

type CorporateIntentPageViewProps = {
  page: PageData;
};

function buildCorporateBody(content: NonNullable<ReturnType<typeof getCorporateContent>>) {
  const paragraphs = [
    content.conclusion,
    ...content.heroParagraphs,
  ];

  if (content.whoNeedsThis.length) {
    paragraphs.push(
      `이런 경우에 자주 확인합니다. ${content.whoNeedsThis.slice(0, 3).join(" ")}`,
    );
  }

  if (content.whenAndDeadline.length) {
    paragraphs.push(
      `등기 시점과 기한을 먼저 보면 우선순위가 분명해집니다. ${content.whenAndDeadline.slice(0, 3).join(" ")}`,
    );
  }

  if (content.decisionBodies.length) {
    paragraphs.push(
      `결의기관과 의사결정 구조를 확인하지 않으면 서류가 어긋나기 쉽습니다. ${content.decisionBodies.slice(0, 3).join(" ")}`,
    );
  }

  if (content.commonConfusions.length) {
    paragraphs.push(
      `비슷해 보이지만 다른 경우도 있습니다. ${content.commonConfusions.slice(0, 3).join(" ")}`,
    );
  }

  if (content.procedures.length) {
    paragraphs.push(
      `실제 진행은 보통 ${content.procedures.join(" → ")} 흐름입니다. 정관·등기부·결의 일자가 맞지 않으면 보정으로 일정이 밀릴 수 있습니다.`,
    );
  }

  if (content.documents.length) {
    paragraphs.push(
      `상담·접수 전에 자주 확인하는 서류로는 ${content.documents.slice(0, 5).join(", ")} 등이 있습니다. 사건마다 추가·생략이 있을 수 있습니다.`,
    );
  }

  if (content.diyErrors.length || content.penaltyRisks.length) {
    paragraphs.push(
      [
        content.diyErrors[0]
          ? `직접 진행할 때 ${content.diyErrors.slice(0, 2).join(", ")} 같은 실수가 생기기 쉽습니다.`
          : null,
        content.penaltyRisks[0]
          ? `지연하거나 누락하면 ${content.penaltyRisks.slice(0, 2).join(", ")} 위험이 있습니다.`
          : null,
      ]
        .filter(Boolean)
        .join(" "),
    );
  }

  if (content.anonymousCase) {
    paragraphs.push(`특정 의뢰인의 사건이 아닌 설명용 예시입니다. ${content.anonymousCase}`);
  }

  if (content.faqs.length > 0) {
    paragraphs.push(
      `자주 묻는 질문도 본문과 함께 확인하면 좋습니다. ${content.faqs
        .slice(0, 2)
        .map((f) => `${f.question} ${f.answer}`)
        .join(" ")}`,
    );
  }

  return paragraphs.filter((p) => p.trim().length > 0);
}

export function CorporateIntentPageView({ page }: CorporateIntentPageViewProps) {
  const content = getCorporateContent(page.slug);
  if (!content) return null;

  const isHub = content.kind === "hub";
  // 핵심 요약(결론·시기·대상)에 이미 나온 문장은 '자세히 알아보기'에서 되풀이하지 않는다
  const bodyParagraphs = dropParagraphsCoveredBy(buildCorporateBody(content), [
    content.conclusion,
    ...content.whenAndDeadline.slice(0, 3),
    ...content.whoNeedsThis.slice(0, 3),
  ]);
  const showNationwide =
    isHub ||
    shouldShowNationwideRegionChip(page.path, page.slug, page.serviceSlug);

  const hasInfoTables = Boolean(content.infoTables?.length);
  const hasTopicClusters = Boolean(content.topicClusters?.length);
  const tocItems = [
    { id: "article-body", label: "본문 안내" },
    ...(content.notaryBoundaryNote
      ? [{ id: "notary-boundary", label: "공증·등기 구분" }]
      : []),
    ...(hasInfoTables ? [{ id: "info-tables", label: "표·체크리스트" }] : []),
    ...(hasTopicClusters ? [{ id: "clusters", label: "업무별 안내" }] : []),
    { id: "deadline", label: "시점·기한" },
    { id: "decision", label: "결의·의사결정" },
    { id: "documents", label: "준비서류" },
    { id: "process", label: "진행 절차" },
    { id: "cost", label: "비용 요인" },
    ...(content.anonymousCase ? [{ id: "case", label: "예시" }] : []),
    { id: "related", label: "관련 페이지" },
    { id: "faq", label: "FAQ" },
  ];

  const faqSchemaPage: PageData = {
    ...page,
    faqs: content.faqs,
    includeFaqSchema: true,
  };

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

      <PageHero
        path={page.path}
        h1={content.h1}
        eyebrow={content.eyebrow}
        intro={content.heroIntro}
        keywords={[content.primaryKeyword, ...content.secondaryKeywords.slice(0, 4)]}
        ctaLabel={content.ctaTitle}
        ctaHref={`/contact/inquiry?field=${encodeURIComponent("corporate-registration")}&from=${encodeURIComponent(content.slug)}`}
        secondaryCta={{ href: "/법인변경등기", label: "변경등기 안내 보기" }}
        showDiagnosisCta={false}
        showAboutLawyerCta={false}
        showNationwideChip={showNationwide}
        sideImage={hasPageLeadThumbnail(page.path) ? undefined : getCoverImageForPageData(page)}
      />


      <p className="text-sm font-medium text-navy">{content.officeLine}</p>

      <WarningBox title="업무범위 안내">
        <p>{content.scopeNotice}</p>
      </WarningBox>

      {content.notaryBoundaryNote ? (
        <WarningBox title="공증과 법인등기 구분">
          <p>{content.notaryBoundaryNote}</p>
        </WarningBox>
      ) : null}

      {content.reviewedAt ? (
        <p className="text-sm text-navy/70">
          작성·확인: 안윤정 법무사(다옴법무사사무소) · 최종 확인일 {content.reviewedAt}
        </p>
      ) : null}

      <ArticleSummary
        conclusion={content.conclusion}
        checkItems={content.whenAndDeadline.slice(0, 3)}
        consultTriggers={content.whoNeedsThis.slice(0, 3)}
      />

      <BusinessCredentialSlot path={page.path} slug={page.slug} />

      <ArticleVisualSlot
        path={page.path}
        slot="after-intro"
        category={page.category}
        title={page.h1}
        serviceSlug={page.serviceSlug ?? "corporate-registration"}
      />

      <PageGallery path={page.path} />

      <PageTableOfContents items={tocItems} />

      <ContentSection id="article-body" title="자세히 알아보기">
        <div className="article-body">
          {bodyParagraphs.map((paragraph) => (
            <p key={paragraph.slice(0, 40)}>{paragraph}</p>
          ))}
        </div>
      </ContentSection>

      {content.notaryBoundaryNote ? (
        <ContentSection id="notary-boundary" title="공증과 법인등기를 구분하는 이유">
          <p className="text-[1.015rem] leading-[1.85] text-navy/80">
            {content.notaryBoundaryNote}
          </p>
        </ContentSection>
      ) : null}

      {hasInfoTables && content.infoTables ? (
        <ContentSection id="info-tables" title="표·체크리스트">
          <div className="grid gap-8">
            {content.infoTables.map((table) => (
              <div key={table.title}>
                <h3 className="mb-3 text-lg font-semibold text-navy">{table.title}</h3>
                {table.caption ? (
                  <p className="mb-3 text-sm text-navy/70">{table.caption}</p>
                ) : null}
                <ComparisonTable
                  caption={table.caption ?? table.title}
                  columns={table.headers.map((header, index) => ({
                    key: `c${index}`,
                    header,
                  }))}
                  rows={table.rows.map((row) =>
                    Object.fromEntries(
                      row.map((cell, index) => [`c${index}`, cell]),
                    ),
                  )}
                />
              </div>
            ))}
          </div>
        </ContentSection>
      ) : null}

      {hasTopicClusters && content.topicClusters ? (
        <ContentSection
          id="clusters"
          title={isHub ? "변경 종류별 등기 안내" : "이어지는 안내"}
        >
          <div className="grid gap-6">
            {content.topicClusters.map((cluster) => (
              <div
                key={cluster.title}
                className="card-static rounded-2xl p-5"
              >
                <h3 className="text-lg font-semibold text-navy">{cluster.title}</h3>
                <p className="mt-1 text-sm text-navy/70">{cluster.intro}</p>
                <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                  {cluster.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="block rounded-xl border border-beige-dark/80 bg-cream/30 p-3 no-underline hover:bg-cream/60 card-action"
                      >
                        <span className="font-medium text-navy">{link.label}</span>
                        <p className="mt-1 text-xs text-navy/70">{link.description}</p>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </ContentSection>
      ) : null}

      <ContentSection id="deadline" title="등기 시점과 기한">
        <ChecklistBox items={content.whenAndDeadline} />
      </ContentSection>

      <ContentSection id="decision" title="결의기관과 의사결정 구조">
        <ChecklistBox items={content.decisionBodies} />
      </ContentSection>

      <WorkRecordInline path={page.path} slot={0} outcomeSteps={content.procedures} />
      <ContentSection id="documents" title="준비서류">
        <ChecklistBox documents items={content.documents} />
      </ContentSection>

      <ArticleVisualSlot
        path={page.path}
        slot="before-procedures"
        category={page.category}
        title={page.h1}
        serviceSlug={page.serviceSlug ?? "corporate-registration"}
      />

      <ContentSection id="process" title="진행 절차">
        <StepTimeline steps={content.procedures} showOutcome />
      </ContentSection>

      <WorkRecordInline path={page.path} slot={1} outcomeSteps={content.procedures} />
      <ContentSection id="cost" title="기간·비용에 영향을 주는 요소">
        <ChecklistBox items={content.costFactors} />
      </ContentSection>

      {content.anonymousCase ? (
        <ContentSection id="case" title="이해를 돕는 예시">
          <p className="text-[1.015rem] leading-[1.85] text-navy/80">
            {content.anonymousCase}
          </p>
        </ContentSection>
      ) : null}

      <PageSerpCarousel path={page.path} />

      <ContentSection id="related" title="관련 업무 페이지">
        <RelatedContentGrid links={content.relatedLinks} />
      </ContentSection>

      <HubChildLinks path={page.path} />

      <QueryAnswerSection path={page.path} />


      {/* 전국 의뢰 안내는 본문 뒤, 자주 묻는 질문 앞에(2026-12-12) */}
      {showNationwide ? (
        <NationwideServiceCard headline="타 지역 법인도 비대면으로 등기 상담이 가능합니다" />
      ) : null}

      <ContentSection id="faq" title="자주 묻는 질문">
        <FAQAccordion items={content.faqs} />
      </ContentSection>

      <CTASection
        title={content.ctaTitle}
        description={content.ctaText}
        pageSlug={content.slug}
        serviceSlug="corporate-registration"
      />
    </article>
  );
}
