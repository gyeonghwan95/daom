"use client";

import type { ReactNode } from "react";
import { Breadcrumb } from "@/components/navigation/Breadcrumb";
import { JsonLd } from "@/components/seo/JsonLd";
import { FAQAccordion } from "@/components/sections/FAQAccordion";
import { ChecklistBox } from "@/components/readability/ChecklistBox";
import { ContentSection } from "@/components/readability/ContentSection";
import { PageHeroBase as PageHero } from "@/components/readability/PageHeroBase";
import { PageTableOfContents } from "@/components/readability/PageTableOfContents";
import { ProseParagraphs } from "@/components/readability/ProseParagraphs";
import { RelatedContentGrid } from "@/components/readability/RelatedContentGrid";
import { SummaryBox } from "@/components/readability/SummaryBox";
import { WarningBox } from "@/components/readability/WarningBox";
import { ConsultSituationPicker } from "@/components/consult-wizard/ConsultSituationPicker";
import { ConsultStartButton } from "@/components/consult-wizard/ConsultStartButton";
import { getConsultLanding } from "@/lib/consult-wizard/landings";
import type { PageData } from "@/lib/pageData/types";

type ConsultLandingPageViewProps = {
  page: PageData;
  /** 서버에서 만든 본문 시작 이미지(대표 썸네일 또는 표지) — 페이지별 이미지 맵·크기 표를 클라이언트 번들에 싣지 않는다 */
  lead?: ReactNode;
  /** 서버에서 만든 구조화데이터(FAQ 포함) */
  jsonLd: Parameters<typeof JsonLd>[0]["data"];
  /** 서버에서 고른 본문 사진(소개 뒤·진행 방식 앞) — 사진 배치표를 클라이언트 번들에 싣지 않는다 */
  /** 서버에서 만든 경로 구조화데이터 — json-ld 빌더(서버 모듈)를 클라이언트 번들에 싣지 않는다 */
  breadcrumbJsonLd?: ReactNode;
  /** 서버에서 정한 이동 경로 첫 칸 이름 — 순위 잠금 목록을 클라이언트 번들에 싣지 않는다 */
  homeLabel?: string;
  visualAfterIntro?: ReactNode;
  visualBeforeProcedures?: ReactNode;
};

export function ConsultLandingPageView({
  page,
  lead,
  jsonLd,
  breadcrumbJsonLd,
  homeLabel,
  visualAfterIntro,
  visualBeforeProcedures,
}: ConsultLandingPageViewProps) {
  const content = getConsultLanding(page.slug);
  if (!content) return null;

  const tocItems = [
    { id: "summary", label: "핵심 안내" },
    { id: "how", label: "상담 진행 방식" },
    { id: "preparation", label: "있으면 좋은 준비" },
    { id: "related", label: "관련 안내" },
    { id: "faq", label: "자주 묻는 질문" },
    { id: "start", label: "상담 시작" },
  ];

  return (
    <article className="content-stack consult-landing">
      <Breadcrumb items={page.breadcrumbs} homeLabel={homeLabel} />
      {breadcrumbJsonLd}
      {/* 휴대폰에서는 표지 이미지(약 270px) 때문에 첫 질문이 첫 화면 밖(807px)으로 밀렸다 — 상담 페이지는 질문이 먼저다(2026-11-15) */}
      {lead ? <div className="max-md:hidden">{lead}</div> : null}
      <JsonLd data={jsonLd} />

      <PageHero
        h1={content.h1}
        eyebrow={content.eyebrow}
        introParagraphs={content.paragraphs}
        keywords={[content.title, "법무사 상담", "간편 상담"]}
        ctaLabel=""
        showDiagnosisCta={false}
        showAboutLawyerCta={false}
      >
        <ConsultSituationPicker pageTitle={content.metaTitle} className="mt-5 md:mt-6" />
      </PageHero>

      <div id="summary">
        <SummaryBox title="이런 분께 맞춰 두었습니다" items={content.bullets} />
      </div>

      {visualAfterIntro}

      <PageTableOfContents items={tocItems} />

      <ContentSection id="how" title="상담은 이렇게 진행됩니다">
        <ProseParagraphs
          paragraphs={[
            "긴 문의 글을 쓰지 않아도 됩니다. 해당하는 상황을 고르고 연락처만 남겨 주시면 됩니다. 서류는 나중에 보내셔도 됩니다.",
            "필요한 절차와 준비자료를 확인한 뒤, 남겨주신 방법으로 안내드립니다.",
          ]}
        />
      </ContentSection>

      {/* 두 번째 사진은 첫 사진과 붙지 않게 진행 안내 뒤에 둔다 */}
      {visualBeforeProcedures}

      <ContentSection id="preparation" title="상담 전에 있으면 좋은 것">
        <ChecklistBox items={content.prepItems} />
        <WarningBox title="서류가 없어도 괜찮습니다">
          <p>
            준비되지 않은 항목이 있어도 상담 문의를 남길 수 있습니다. 상담 후
            필요한 목록을 안내드립니다.
          </p>
        </WarningBox>
      </ContentSection>

      <ContentSection id="related" title="관련 안내">
        <RelatedContentGrid
          links={content.relatedLinks.map((link) => ({
            href: link.href,
            label: link.label,
          }))}
        />
      </ContentSection>

      <ContentSection id="faq" title="자주 묻는 질문">
        <FAQAccordion items={content.faqs} />
      </ContentSection>

      <section id="start" className="consult-landing__start" aria-labelledby="consult-start-heading">
        <p className="consult-landing__start-eyebrow">간편 상담</p>
        <h2 id="consult-start-heading" className="consult-landing__start-title">
          상담 시작하기
        </h2>
        <p className="consult-landing__start-lead">
          업무명을 몰라도, 서류가 없어도 현재 상황만 선택해 주세요.
        </p>
        <div className="consult-landing__start-actions">
          <ConsultStartButton
            pageTitle={content.metaTitle}
            pageUrl={page.path}
            presetSituationIds={content.presetSituationIds}
            className="btn-primary consult-landing__start-btn"
          />
        </div>
      </section>
    </article>
  );
}
