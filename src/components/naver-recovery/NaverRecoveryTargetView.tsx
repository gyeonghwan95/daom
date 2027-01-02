import { Fragment } from "react";
import { getEffectiveModified } from "@/lib/seo/lastmod-lookup";
import { AvailabilityPhoneLink } from "@/components/consultation/AvailabilityPhoneLink";
import { CoreLandingEvidence } from "@/components/trust/CoreLandingExtras";
import { ContentWidthFigure } from "@/components/media/ContentWidthFigure";
import { CostInquiryNote } from "@/components/cta/CostInquiryNote";
import Link from "next/link";
import { EvidenceFigure } from "@/components/trust/EvidenceFigure";
import { REVIEW_PAGE_URL } from "@/lib/naver-place-reviews/static-quotes";
import { ActionCard } from "@/components/ui/ActionCard";
import { CardCue } from "@/components/ui/CardCue";
import { EarlyConsultCta } from "@/components/lazy/landing-islands";
import { Breadcrumb } from "@/components/navigation/Breadcrumb";
import { PageContainer } from "@/components/layout/PageContainer";
import { LawyerTrustShowcase } from "@/components/trust/LawyerTrustShowcase";
import { BreadcrumbJsonLd } from "@/components/seo/BreadcrumbJsonLd";
import { JsonLd } from "@/components/seo/JsonLd";
import { FaqJsonLd } from "@/components/seo/FaqJsonLd";
import { FAQAccordion } from "@/components/sections/FAQAccordion";
import { PageTextCardFigure } from "@/components/media/PageTextCard";
import { PageGallery } from "@/components/media/PageGallery";
import { ContentSection } from "@/components/readability";
import { getContactInfo, getPhoneHref } from "@/lib/contact";
import { buildServicePageSchema, buildWebPageSchema } from "@/lib/seo/json-ld";
import { isAnswerFirstPath } from "@/data/seo/answer-first-paths";
import type { NaverRecoveryTarget } from "@/lib/local-landing/naver-recovery-targets";
import type { PageData } from "@/lib/pageData/types";
import type {
  NrBlock,
  NrEvidenceStatus,
  NrInline,
} from "@/lib/naver-recovery/types";
import { HubChildLinks } from "@/components/seo/HubChildLinks";
import { PageSerpCarousel } from "@/components/carousel/PageSerpCarousel";
import { PageLeadThumbnail } from "@/components/media/PageLeadThumbnail";
import { InheritanceDocumentStrip, InheritanceFirstScreen } from "@/components/inheritance/InheritanceFirstScreen";
import { splitSentences } from "@/lib/inheritance/first-screen";
import { ConsultEmpathyLead } from "@/components/consultation/ConsultEmpathyLead";
import { HeroTrustLine } from "@/components/readability/HeroTrustLine";
import { OfficeProfileCard } from "@/components/seo/OfficeProfileCard";
import { QueryAnswerSection } from "@/components/seo/QueryAnswerSection";
import { WorkRecordSlot } from "@/components/trust/WorkRecordInline";
import { ScrollTable } from "@/components/ui/ScrollTable";
import { CaseFileHero, reserveCaseFile } from "@/components/case-file/CaseFileHero";
import { homeBreadcrumbLabel } from "@/lib/seo/home-breadcrumb-label";
type NaverRecoveryTargetViewProps = {
  page: PageData;
  target: NaverRecoveryTarget;
};

const STATUS_LABEL: Record<NrEvidenceStatus, string> = {
  VERIFIED_HANDLED: "처리 사례",
  VERIFIED_CONSULTED: "상담 사례",
  EXAMPLE: "설명용 예시",
};

/**
 * 대상 3개 URL 전용 레이아웃.
 * 본문(main > breadcrumb > article > H1 → 첫 답변)을 DOM 앞에 두고, 좌측 상담 패널은 grid 배치로만 보인다.
 * 본문 안 상담 CTA는 끝에 한 번만 둔다.
 */
/** 본문 섹션에 이미 나온 링크 주소(사례 카드 중복 제거용). 블록 모양과 상관없이 href 문자열을 모은다. */
function collectSectionHrefs(sections: unknown): string[] {
  const out: string[] = [];
  const walk = (v: unknown) => {
    if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") {
      for (const [k, x] of Object.entries(v)) {
        if (k === "href" && typeof x === "string") out.push(x);
        else walk(x);
      }
    }
  };
  walk(sections);
  return out;
}

/** 제목의 첫 부분('｜'·'|' 앞)을 업무 이름으로 쓴다 — 페이지 고유 Service 스키마용 */
function serviceNameOf(metaTitle: string): string {
  return metaTitle.split(/[｜|]/)[0].trim();
}

export function NaverRecoveryTargetView({ page, target }: NaverRecoveryTargetViewProps) {
  const { spec, owner } = target;
  const { phone, kakao } = getContactInfo();
  // 답변 우선 페이지는 정리표·비용 안내를 본문 두 섹션 뒤로, 사무소 카드를 자주 묻는 질문 앞으로 내린다(2026-12-29)
  const answerFirst = isAnswerFirstPath(page.path);
  if (answerFirst) reserveCaseFile(page.path, owner.h1);
  const consultTools = (
    <>
      {/* 첫 화면 부품에 이미 같은 문장이 있다 */}
      {spec.firstScreen ? null : <ConsultEmpathyLead />}
      <CaseFileHero path={page.path} title={owner.h1} />
      {answerFirst ? null : <OfficeProfileCard path={page.path} />}
      {/* 서두 비용 문의 안내 */}
      <CostInquiryNote variant="intro" className="mt-5" eagerPhoto={spec.ownEvidence} />
    </>
  );
  const [firstScreenAnswer = "", ...firstScreenRest] = splitSentences(spec.lead[0] ?? "");
  const webPage = buildWebPageSchema({
    title: owner.metaTitle,
    description: owner.description,
    path: page.path,
    h1: owner.h1,
    image: spec.ogImage.src,
    dateModified: spec.dateModified,
  });

  return (
    <PageContainer articleFirst>
      <Breadcrumb items={page.breadcrumbs} homeLabel={homeBreadcrumbLabel(page.path)} />
      <BreadcrumbJsonLd items={page.breadcrumbs} currentPath={page.path} />
      {spec.firstScreen ? null : <PageLeadThumbnail path={page.path} />}
      <JsonLd data={webPage} />
      <JsonLd data={buildServicePageSchema(serviceNameOf(owner.metaTitle), page.path, owner.description)} />
      <FaqJsonLd faqs={spec.faqs} path={page.path} />
      <article className="content-stack" data-answer-first={answerFirst || undefined}>
        {spec.firstScreen ? (
          <InheritanceFirstScreen
            h1={owner.h1}
            answer={firstScreenAnswer}
            pageSlug={page.slug}
            choices={<InheritanceDocumentStrip items={spec.firstScreen.documents} />}
            photo={<PageLeadThumbnail path={page.path} />}
            rest={[firstScreenRest.join(" "), ...spec.lead.slice(1)].filter(Boolean)}
          />
        ) : (
          <header>
            <p className="readability-hero__eyebrow">{spec.eyebrow}</p>
            <h1 className="page-title">{owner.h1}</h1>
            <div className="readability-prose mt-4 space-y-3 md:mt-5">
              {spec.lead.map((text) => (
                <p key={text.slice(0, 40)} className="body-text">
                  {text}
                </p>
              ))}
            </div>
            <HeroTrustLine />
            {answerFirst ? null : consultTools}
            {spec.keyPoints ? (
              <div className="mt-5 rounded-xl border border-navy/10 bg-cream/50 px-4 py-3">
                <p className="text-sm font-semibold text-navy">{spec.keyPoints.title}</p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-navy/80 md:text-base">
                  {spec.keyPoints.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            {spec.facts?.length ? (
              <dl className="mt-5 grid gap-2 sm:grid-cols-3">
                {spec.facts.map((fact) => (
                  <div
                    key={fact.label}
                    className="rounded-xl border border-navy/10 bg-cream/50 px-3 py-2"
                  >
                    <dt className="text-xs font-semibold text-navy/70">{fact.label}</dt>
                    <dd className="mt-0.5 text-sm font-medium leading-snug text-navy">
                      {fact.value}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : null}
            {/* 실제 서류 사진이 바로 이어지는 페이지에서는 대표 사진과 겹치는 인물 사진을 한 번 더 두지 않는다 */}
            {spec.ownEvidence ? null : (
              <ContentWidthFigure
                className="mt-6"
                src={spec.image.src}
                alt={spec.image.alt}
                width={spec.image.width}
                height={spec.image.height}
                caption={spec.image.caption}
              />
            )}
          </header>
        )}

        {/* 첫 화면 담당자 카드에 문의·전화가 이미 있으면 바로 아래에서 되풀이하지 않는다 */}
        {spec.firstScreen ? null : (
          <EarlyConsultCta slug={page.slug} message={spec.earlyCta?.message} field={spec.earlyCta?.field} />
        )}

        {spec.sections.map((section, sectionIndex, all) => (
          <Fragment key={section.id}>
          <ContentSection id={section.id} title={section.title}>
            <div className="space-y-4">
              {section.blocks.map((block, index) => (
                <BlockView key={`${section.id}-${index}`} block={block} />
              ))}
            </div>
          </ContentSection>
          {spec.ownEvidence ? null : (
            <WorkRecordSlot path={page.path} index={sectionIndex} total={all.length} />
          )}
          {answerFirst && sectionIndex === 1 ? <div>{consultTools}</div> : null}
          </Fragment>
        ))}

        <HubChildLinks path={page.path} />

        <PageSerpCarousel path={page.path} />

        <PageTextCardFigure path={page.path} />
        <PageGallery path={page.path} />

        {answerFirst ? <OfficeProfileCard path={page.path} /> : null}

        {spec.ownEvidence ? null : (
          <CoreLandingEvidence path={page.path} excludeHrefs={collectSectionHrefs(spec.sections)} />
        )}

        <QueryAnswerSection path={page.path} />

        <ContentSection id="faq" title="자주 묻는 질문">
          <FAQAccordion items={[...spec.faqs]} />
        </ContentSection>

        <section
          id="consultation"
          className="section-anchor rounded-2xl border border-navy/15 bg-cream/60 p-5 md:p-6"
        >
          <h2 className="section-heading">{spec.cta.title}</h2>
          <p className="body-text mt-3">{spec.cta.body}</p>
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
            <span className="font-semibold text-navy/80">다른 지역에 계신 경우 · </span>
            {spec.remoteNote}
          </p>
          <p className="mt-2 text-xs text-navy/70">
            {spec.reviewNote} 최종 수정 {getEffectiveModified(page.path, spec.dateModified)}.{" "}
            <Link href="/about">법무사 소개</Link>
          </p>
        </aside>
      </article>
      <LawyerTrustShowcase />
    </PageContainer>
  );
}

export function InlineParts({ parts }: { parts: readonly NrInline[] }) {
  return (
    <>
      {parts.map((part, index) =>
        typeof part === "string" ? (
          <span key={index}>{part}</span>
        ) : (
          <Link
            key={index}
            href={part.href}
            className="font-medium text-navy underline underline-offset-2 hover:text-navy/80"
          >
            {part.label}
          </Link>
        ),
      )}
    </>
  );
}

export function BlockView({ block }: { block: NrBlock }) {
  switch (block.kind) {
    case "p":
      return (
        <p className="body-text">
          <InlineParts parts={block.parts} />
        </p>
      );
    case "list": {
      const ListTag = block.ordered ? "ol" : "ul";
      return (
        <ListTag
          className={`${block.ordered ? "list-decimal" : "list-disc"} space-y-2 pl-5 text-[0.97rem] leading-relaxed text-navy/85 md:text-base`}
        >
          {block.items.map((item, index) => (
            <li key={index}>
              <InlineParts parts={item} />
            </li>
          ))}
        </ListTag>
      );
    }
    case "table":
      return (
        <ScrollTable className={`${block.stack ? "table-stack " : ""}rounded-xl border border-navy/10`}>
          <table
            role={block.stack ? "table" : undefined}
            className={`w-full ${block.stack ? "" : "min-w-[32rem] "}border-collapse text-left text-sm md:text-[0.95rem]`}
          >
            <caption className="sr-only">{block.caption}</caption>
            <thead className="bg-cream/70 text-navy">
              <tr role={block.stack ? "row" : undefined}>
                {block.head.map((cell) => (
                  <th key={cell} role={block.stack ? "columnheader" : undefined} scope="col" className="px-3 py-2 font-semibold">
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row) => (
                <tr key={row.join("|")} role={block.stack ? "row" : undefined} className="border-t border-navy/10 align-top">
                  {row.map((cell, index) =>
                    index === 0 ? (
                      <th key={index} role={block.stack ? "rowheader" : undefined} scope="row" className="px-3 py-2 font-medium text-navy">
                        {cell}
                      </th>
                    ) : (
                      <td
                        key={index}
                        role={block.stack ? "cell" : undefined}
                        data-label={block.stack && block.head.length > 2 ? block.head[index] : undefined}
                        className="px-3 py-2 text-navy/80"
                      >
                        {cell}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollTable>
      );
    case "cards":
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          {block.items.map((card) => (
            card.link ? (
              <ActionCard
                key={card.title}
                href={card.link.href}
                className="card-action--cued flex h-full flex-col p-4"
              >
                <h3 className="font-semibold text-navy">{card.title}</h3>
                <p className="mt-1 flex-1 text-sm leading-relaxed text-navy/75">{card.body}</p>
                <CardCue>{card.link.label}</CardCue>
              </ActionCard>
            ) : (
              <div key={card.title} className="card-static p-4">
                <h3 className="font-semibold text-navy">{card.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-navy/75">{card.body}</p>
              </div>
            )
          ))}
        </div>
      );
    case "records":
      return (
        <ul className="space-y-3">
          {block.items.map((record) => (
            <li key={record.title}>
              <ActionCard
                href={record.link.href}
                className="card-action--cued flex h-full flex-col p-4"
              >
                <span className="text-xs font-semibold tracking-wide text-navy/70">
                  {STATUS_LABEL[record.status]}
                </span>
                <h3 className="mt-0.5 font-semibold text-navy">{record.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-navy/75">{record.body}</p>
                <CardCue>{record.link.label}</CardCue>
              </ActionCard>
            </li>
          ))}
        </ul>
      );
    case "evidence":
      return (
        <ul className="space-y-4">
          {block.items.map((item, index) => (
            <li key={item.src} id={`evidence-${index + 1}`} className="section-anchor scroll-mt-[calc(var(--header-height)+1rem)]">
              <EvidenceFigure src={item.src} alt={item.alt} title={item.title} body={item.body} width={item.width} height={item.height} />
            </li>
          ))}
        </ul>
      );
    case "quotes":
      return (
        <div className="space-y-3">
          {block.items.map((item) => (
            <blockquote key={item.id} className="card-static border-l-4 border-l-[#c9a86a] p-4 md:p-5">
              <p className="text-[0.97rem] leading-relaxed text-navy/85 md:text-base">{item.text}</p>
            </blockquote>
          ))}
          <p className="text-sm text-navy/70">
            네이버 방문자 후기 원문 그대로입니다.{" "}
            <a
              href={REVIEW_PAGE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-navy underline underline-offset-2"
            >
              네이버 지도에서 후기 보기<span className="sr-only"> (새 창)</span>
            </a>
          </p>
        </div>
      );
    default:
      return null;
  }
}
