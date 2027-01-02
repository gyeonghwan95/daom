import { Fragment } from "react";
import Link from "next/link";
import { Breadcrumb } from "@/components/navigation/Breadcrumb";
import { RelatedContentGrid } from "@/components/readability";
import { FAQAccordion } from "@/components/sections/FAQAccordion";
import { BreadcrumbJsonLd } from "@/components/seo/BreadcrumbJsonLd";
import { JsonLd } from "@/components/seo/JsonLd";
import { ConsultationButtons } from "@/components/consultation/ConsultationButtons";
import { InquiryStartButton } from "@/components/consultation/InquiryStartButton";
import { HeroContactButtons } from "@/components/cta/HeroContactButtons";
import { InquiryNaverCtaPair } from "@/components/cta/InquiryNaverCtaPair";
import { consultationInquiryCopy } from "@/lib/consultation-inquiry";
import { ArticleVisualSlot } from "@/components/media/ArticleVisual";
import { getDirectConsultationChannels } from "@/lib/contact";
import { buildJsonLdForPageData } from "@/lib/pageData/json-ld";
import type { PageData } from "@/lib/pageData/types";
import {
  caseRegionPath,
  getChildrenOfDistrict,
  getCaseRegionBySlug,
  type DistrictKey,
} from "@/lib/case-regions";
import { PageLeadThumbnail } from "@/components/media/PageLeadThumbnail";
import { WorkRecordSlot } from "@/components/trust/WorkRecordInline";
import { homeBreadcrumbLabel } from "@/lib/seo/home-breadcrumb-label";

type CaseRegionPageViewProps = {
  page: PageData;
  regionSlug: string;
};

export function CaseRegionPageView({
  page,
  regionSlug,
}: CaseRegionPageViewProps) {
  const entry = getCaseRegionBySlug(regionSlug);
  const channels = getDirectConsultationChannels();
  const children =
    entry?.kind === "district" && entry.parentDistrictKey
      ? getChildrenOfDistrict(entry.parentDistrictKey as DistrictKey).slice(0, 12)
      : [];

  return (
    <article className="content-stack">
      <Breadcrumb items={page.breadcrumbs} homeLabel={homeBreadcrumbLabel(page.path)} />
      <BreadcrumbJsonLd items={page.breadcrumbs} currentPath={page.path} />
      <PageLeadThumbnail path={page.path} />
      <JsonLd data={buildJsonLdForPageData(page)} />

      <header className="space-y-3 border-b border-beige-dark pb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-navy/70">
          Regional case guide
        </p>
        <h1 className="page-title max-w-4xl">{page.h1}</h1>
        <p className="body-text max-w-3xl text-navy/80">{page.intro}</p>
        <HeroContactButtons className="mt-2" placement="case_region" />
      </header>

      <div className="max-w-3xl space-y-4">
        {page.introParagraphs.map((p) => (
          <p key={p.slice(0, 40)} className="body-text text-navy/80">
            {p}
          </p>
        ))}
      </div>

      <ArticleVisualSlot
        path={page.path}
        slot="after-intro"
        category={page.category}
        title={page.h1}
        serviceSlug={page.serviceSlug}
      />

      {page.sections.map((section, sectionIndex, all) => (
        <Fragment key={section.title}>
        <section className="space-y-3">
          <h2 className="section-heading">{section.title}</h2>
          {section.body ? (
            <p className="body-text max-w-3xl text-navy/75">{section.body}</p>
          ) : null}
          {section.items?.length ? (
            <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-navy/80 md:text-[0.9375rem]">
              {section.items.map((item) => (
                <li key={item.slice(0, 48)}>{item}</li>
              ))}
            </ul>
          ) : null}
          {section.links?.length ? (
            <div className="pt-1">
              <RelatedContentGrid links={section.links} />
            </div>
          ) : null}
        </section>
        <WorkRecordSlot path={page.path} index={sectionIndex} total={all.length} />
        </Fragment>
      ))}

      {children.length > 0 ? (
        <section>
          <h2 className="section-heading">이 지역 세부 안내</h2>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {children.map((child) => (
              <li key={child.slug}>
                <Link
                  href={caseRegionPath(child.slug)}
                  className="flex min-h-11 items-center rounded-lg border border-beige-dark bg-white px-3 text-sm font-medium text-navy no-underline hover:bg-beige/40 card-action"
                >
                  {child.displayName}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section>
        <h2 className="section-heading">자주 묻는 질문</h2>
        <div className="mt-4">
          <FAQAccordion items={page.faqs} />
        </div>
      </section>

      <section className="rounded-2xl border border-beige-dark bg-beige/30 p-5 md:p-8">
        <h2 className="text-lg font-semibold text-navy">{page.ctaTitle}</h2>
        <p className="mt-2 text-sm leading-relaxed text-navy/75">{page.ctaText}</p>
        <div className="mt-5">
          <ConsultationButtons
            channels={channels}
            theme="light"
            layout="grid"
            showQrCodes={false}
          />
        </div>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-stretch">
          <InquiryNaverCtaPair
            placement="case_region"
            layout="row"
            size="sm"
            inquiry={
              <InquiryStartButton
                source="landing"
                className="btn-primary min-h-11 px-5 text-sm"
              >
                {consultationInquiryCopy.ctaShort}
              </InquiryStartButton>
            }
          />
          <Link href="/업무사례" className="btn-secondary min-h-11 px-5 text-sm">
            전체 업무 사례
          </Link>
        </div>
      </section>
    </article>
  );
}
