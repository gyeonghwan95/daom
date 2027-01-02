import { getEffectiveModified } from "@/lib/seo/lastmod-lookup";
import { AvailabilityPhoneLink } from "@/components/consultation/AvailabilityPhoneLink";
import { CoreLandingEvidence } from "@/components/trust/CoreLandingExtras";
import { ContentWidthFigure } from "@/components/media/ContentWidthFigure";
import { CostInquiryNote } from "@/components/cta/CostInquiryNote";
import Link from "next/link";
import { PageContainer } from "@/components/layout/PageContainer";
import { LawyerTrustShowcase } from "@/components/trust/LawyerTrustShowcase";
import { BlockView } from "@/components/naver-recovery/NaverRecoveryTargetView";
import { Breadcrumb } from "@/components/navigation/Breadcrumb";
import { ContentSection } from "@/components/readability";
import { FAQAccordion } from "@/components/sections/FAQAccordion";
import { PageTextCardFigure } from "@/components/media/PageTextCard";
import { PageGallery } from "@/components/media/PageGallery";
import { BreadcrumbJsonLd } from "@/components/seo/BreadcrumbJsonLd";
import { JsonLd } from "@/components/seo/JsonLd";
import { FaqJsonLd } from "@/components/seo/FaqJsonLd";
import { getContactInfo, getPhoneHref } from "@/lib/contact";
import { getPriorityBreadcrumbs } from "@/lib/priority-seo";
import type { PrioritySeoSpec } from "@/lib/priority-seo/types";
import { buildServicePageSchema, buildWebPageSchema } from "@/lib/seo/json-ld";
import { HubChildLinks } from "@/components/seo/HubChildLinks";
import { PageSerpCarousel } from "@/components/carousel/PageSerpCarousel";
import { PageLeadThumbnail } from "@/components/media/PageLeadThumbnail";
import { ConsultEmpathyLead } from "@/components/consultation/ConsultEmpathyLead";
import { HeroTrustLine } from "@/components/readability/HeroTrustLine";
import { OfficeProfileCard } from "@/components/seo/OfficeProfileCard";
import { QueryAnswerSection } from "@/components/seo/QueryAnswerSection";
import { WorkRecordSlot } from "@/components/trust/WorkRecordInline";
import { RegistryMap } from "@/components/trust/RegistryMap";
import { CaseFileHero } from "@/components/case-file/CaseFileHero";
import { homeBreadcrumbLabel } from "@/lib/seo/home-breadcrumb-label";

/** 관할 지도(구·군 → 등기소)를 붙이는 섹션 — "경로#섹션 id" */
const REGISTRY_MAP_SECTIONS = new Set(["/부산법무사#where"]);
type PrioritySeoPageViewProps = {
  spec: PrioritySeoSpec;
};

/**
 * H1 → 직접 답변 → 먼저 확인할 것 → (작은 문의 버튼) → 본문 → FAQ → 관련 안내 → CTA.
 * 사진은 첫 본문 섹션 뒤에 둬서 첫 화면을 답변에 쓴다. 전화 버튼은 하단 CTA에만 둔다.
 */
/** 제목의 첫 부분('｜'·'|' 앞)을 업무 이름으로 쓴다 — 페이지 고유 Service 스키마용 */
function serviceNameOf(metaTitle: string): string {
  return metaTitle.split(/[｜|]/)[0].trim();
}

/** 업무가 아닌 안내(추천 기준) 페이지는 Service를 내지 않는다 */
const NON_SERVICE_PATHS = new Set(["/부산법무사추천"]);

export function PrioritySeoPageView({ spec }: PrioritySeoPageViewProps) {
  const { phone, kakao } = getContactInfo();
  const breadcrumbs = getPriorityBreadcrumbs(spec);
  const webPage = buildWebPageSchema({
    title: spec.metaTitle,
    description: spec.description,
    path: spec.path,
    h1: spec.h1,
    image: spec.ogImage.src,
    dateModified: spec.dateModified,
  });

  const figure = (
    <ContentWidthFigure
      src={spec.image.src}
      alt={spec.image.alt}
      width={spec.image.width}
      height={spec.image.height}
      caption={spec.image.caption}
    />
  );

  return (
    <PageContainer articleFirst>
      <Breadcrumb items={breadcrumbs} homeLabel={homeBreadcrumbLabel(spec.path)} />
      <BreadcrumbJsonLd items={breadcrumbs} currentPath={spec.path} />
      <PageLeadThumbnail path={spec.path} />
      <JsonLd data={webPage} />
      {NON_SERVICE_PATHS.has(spec.path) ? null : (
        <JsonLd data={buildServicePageSchema(serviceNameOf(spec.metaTitle), spec.path, spec.description)} />
      )}
      <FaqJsonLd faqs={spec.faqs} path={spec.path} />
      <article className="content-stack break-keep">
        <header>
          <p className="readability-hero__eyebrow">{spec.eyebrow}</p>
          <h1 className="page-title">{spec.h1}</h1>
          <div className="readability-prose mt-4 space-y-3 md:mt-5">
            {spec.lead.map((text) => (
              <p key={text.slice(0, 40)} className="body-text">
                {text}
              </p>
            ))}
          </div>
          <HeroTrustLine />
          <ConsultEmpathyLead />
          <CaseFileHero path={spec.path} title={spec.h1} />
          <OfficeProfileCard path={spec.path} />
          {/* 서두 비용 문의 안내 */}
          <CostInquiryNote variant="intro" className="mt-5" />
          <div className="mt-5 rounded-xl border border-navy/10 bg-cream/50 px-4 py-3">
            <p className="text-sm font-semibold text-navy">{spec.checkFirst.title}</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-navy/80 md:text-base">
              {spec.checkFirst.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          {spec.topCta ? (
            <div className="mt-4">
              <Link
                href={spec.topCta.href}
                className="btn-secondary inline-flex min-h-11 items-center justify-center px-5 text-sm md:text-base"
              >
                {spec.topCta.label}
              </Link>
            </div>
          ) : null}
        </header>

        {spec.sections.map((section, sectionIndex, all) => (
          <div key={section.id} className="content-stack">
            <ContentSection id={section.id} title={section.title}>
              <div className="space-y-4">
                {section.blocks.map((block, index) => (
                  <BlockView key={`${section.id}-${index}`} block={block} />
                ))}
              </div>
              {REGISTRY_MAP_SECTIONS.has(`${spec.path}#${section.id}`) ? <RegistryMap /> : null}
            </ContentSection>
            {sectionIndex === 0 ? figure : null}
            {sectionIndex === 1 ? <PageTextCardFigure path={spec.path} className="my-0 md:my-0" /> : null}
            <WorkRecordSlot path={spec.path} index={sectionIndex} total={all.length} start={2} />
            {sectionIndex === 1 ? <PageGallery path={spec.path} className="my-0 md:my-0" /> : null}
          </div>
        ))}

        <HubChildLinks path={spec.path} />

        <PageSerpCarousel path={spec.path} />

        <CoreLandingEvidence path={spec.path} />

        <QueryAnswerSection path={spec.path} />

        <ContentSection id="faq" title={spec.faqTitle}>
          <FAQAccordion items={[...spec.faqs]} />
        </ContentSection>

        <nav
          aria-label={spec.related.title}
          className="rounded-2xl border border-navy/10 bg-white/80 p-5 md:p-6"
        >
          <h2 className="section-heading">{spec.related.title}</h2>
          <ul className="mt-3 space-y-2">
            {spec.related.links.map((link) => (
              <li key={link.href} className="text-[0.97rem] leading-relaxed md:text-base">
                <Link
                  href={link.href}
                  className="font-medium text-navy underline underline-offset-2 hover:text-navy/80"
                >
                  {link.label}
                </Link>
                <span className="text-navy/70"> — {link.note}</span>
              </li>
            ))}
          </ul>
        </nav>

        <section
          id="consultation"
          className="section-anchor rounded-2xl border border-navy/15 bg-cream/60 p-5 md:p-6"
        >
          <h2 className="section-heading">{spec.cta.title}</h2>
          <p className="body-text mt-3">{spec.cta.body}</p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm leading-relaxed text-navy/80 md:text-base">
            {spec.cta.checklist.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Link
              href={spec.cta.href}
              className="btn-primary inline-flex min-h-12 items-center justify-center px-6"
            >
              {spec.cta.label}
            </Link>
            <AvailabilityPhoneLink
              href={getPhoneHref(phone)}
              className="btn-secondary inline-flex min-h-12 items-center justify-center px-6"
              fallback={
                kakao ? (
                  <a
                    href={kakao}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary inline-flex min-h-12 items-center justify-center px-6"
                  >
                    카카오톡 상담<span className="sr-only"> (새 창)</span>
                  </a>
                ) : null
              }
            >
              전화 {phone}
            </AvailabilityPhoneLink>
          </div>
        </section>

        <aside className="card-static rounded-xl px-4 py-3 text-sm leading-relaxed text-navy/70">
          <p>
            <span className="font-semibold text-navy/80">사무소 위치 · </span>
            {spec.officeNote}{" "}
            <Link href="/location">오시는 길</Link>
          </p>
          <p className="mt-2 text-xs text-navy/70">
            {spec.reviewNote} 최종 수정 {getEffectiveModified(spec.path, spec.dateModified)}.{" "}
            <Link href="/about">법무사 소개</Link>
          </p>
        </aside>
      </article>
      <LawyerTrustShowcase />
    </PageContainer>
  );
}
