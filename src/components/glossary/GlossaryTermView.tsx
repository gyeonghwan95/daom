import Link from "next/link";
import { DiagnosisFAQ } from "@/components/diagnosis/DiagnosisFAQ";
import { Breadcrumb } from "@/components/navigation/Breadcrumb";
import { hasPageLeadThumbnail, PageLeadThumbnail } from "@/components/media/PageLeadThumbnail";
import { PageCoverBanner } from "@/components/sections/PageCoverBanner";
import {
  ChecklistBox,
  ContentSection,
  PageHero,
  RelatedContentGrid,
  WarningBox,
} from "@/components/readability";
import {
  getAllGlossaryTerms,
  getGlossaryGuide,
  getGlossaryPolicy,
  getGlossaryTermBySlug,
  isGlossaryDiscoverable,
  josa,
} from "@/lib/glossary";
import { getCoverImageForPageData } from "@/lib/pageData/cover-image";
import type { PageData } from "@/lib/pageData/types";
import { homeBreadcrumbLabel } from "@/lib/seo/home-breadcrumb-label";

type GlossaryTermViewProps = {
  page: PageData;
  slug: string;
};

export function GlossaryTermView({ page, slug }: GlossaryTermViewProps) {
  const term = getGlossaryTermBySlug(slug);
  const guide = getGlossaryGuide(slug);
  const policy = getGlossaryPolicy(slug);
  const cover = getCoverImageForPageData(page);

  if (!term || !guide || !policy) return null;

  const relatedHrefs = new Set(
    [...term.serviceLinks, ...term.faqLinks, ...term.diagnosisLinks].map(
      (link) => link.href,
    ),
  );
  const relatedTerms = getAllGlossaryTerms()
    .filter(
      (item) =>
        item.slug !== term.slug &&
        item.category === term.category &&
        isGlossaryDiscoverable(item.slug),
    )
    .map((item) => ({
      item,
      overlap: [...item.serviceLinks, ...item.faqLinks, ...item.diagnosisLinks].filter(
        (link) => relatedHrefs.has(link.href),
      ).length,
    }))
    .sort(
      (a, b) =>
        b.overlap - a.overlap || a.item.term.localeCompare(b.item.term, "ko"),
    )
    .slice(0, 6)
    .map(({ item }) => ({ href: item.path, label: item.term }));

  return (
    <article className="content-stack">
      <Breadcrumb items={page.breadcrumbs} homeLabel={homeBreadcrumbLabel(page.path)} />

      <PageLeadThumbnail path={page.path} />
      {hasPageLeadThumbnail(page.path) ? null : <PageCoverBanner image={cover} />}

      <PageHero
        h1={page.h1}
        intro={term.oneLineDefinition}
        keywords={[]}
        eyebrow="용어 확인"
        ctaHref={policy.serviceOwner}
        ctaLabel={`${policy.serviceOwnerLabel} 보기`}
        showDiagnosisCta={false}
        showAboutLawyerCta={false}
        showNationwideChip={false}
      />

      <ContentSection id="glossary-confusions" title={`${term.term}에서 자주 헷갈리는 점`}>
        <p className="body-text mb-4">{guide.answerLead}</p>
        <ChecklistBox items={guide.stuckPoints.slice(0, 3)} />
      </ContentSection>

      <ContentSection id="glossary-scope" title={`${term.term}에서 법무사가 맡는 범위`}>
        <p className="body-text">{guide.scrivenerScope}</p>
        {guide.outOfScope ? (
          <WarningBox title="법무사가 맡지 않는 업무">
            <p>{guide.outOfScope}</p>
          </WarningBox>
        ) : null}
      </ContentSection>

      <ContentSection id="glossary-owner" title={`${term.term} 신청·등기 안내`}>
        <p className="body-text mb-4">
          {josa(term.term, "을/를")} 신청·등기할 때의 기한·서류·비용은 아래 업무 안내에
          자세히 정리했습니다.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link
            href={policy.serviceOwner}
            className="interactive-surface rounded-lg border border-navy/15 bg-navy px-4 py-3 text-sm font-semibold text-white hover:bg-navy/90"
          >
            {policy.serviceOwnerLabel} →
          </Link>
          {term.diagnosisLinks[0] ? (
            <Link
              href={term.diagnosisLinks[0].href}
              className="interactive-surface rounded-lg border border-navy/10 bg-white px-4 py-3 text-sm font-semibold text-navy hover:bg-beige/50"
            >
              {term.diagnosisLinks[0].label}
            </Link>
          ) : null}
        </div>
      </ContentSection>

      {term.serviceLinks.length > 0 ? (
        <ContentSection id="glossary-services" title="관련 업무 안내">
          <RelatedContentGrid links={term.serviceLinks} />
        </ContentSection>
      ) : null}

      {term.faqLinks.length > 0 ? (
        <ContentSection id="glossary-faqs" title="관련 질문">
          <RelatedContentGrid links={term.faqLinks} />
        </ContentSection>
      ) : null}

      {term.caseLinks.length > 0 ? (
        <ContentSection id="glossary-cases" title="관련 업무 사례">
          <RelatedContentGrid links={term.caseLinks} />
        </ContentSection>
      ) : null}

      {relatedTerms.length > 0 ? (
        <ContentSection id="glossary-related-terms" title="함께 보면 좋은 용어">
          <RelatedContentGrid links={relatedTerms} />
        </ContentSection>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Link
          href="/glossary"
          className="interactive-surface rounded-lg border border-navy/10 bg-white px-3 py-2 text-sm font-semibold text-navy hover:bg-beige/50"
        >
          ← 용어 목록
        </Link>
        <Link
          href="/situations"
          className="interactive-surface rounded-lg border border-navy/10 bg-white px-3 py-2 text-sm font-semibold text-navy hover:bg-beige/50"
        >
          상황별 안내
        </Link>
      </div>

      <DiagnosisFAQ items={page.faqs} />
    </article>
  );
}
