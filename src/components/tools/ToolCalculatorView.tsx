"use client";

import { Fragment } from "react";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { DiagnosisFAQ } from "@/components/diagnosis/DiagnosisFAQ";
import { Breadcrumb } from "@/components/navigation/Breadcrumb";
import { RelatedRecommendationsDisplay } from "@/components/internal-links/RelatedRecommendationsDisplay";
import { ReadabilityCTA as ConsultationCTA } from "@/components/readability/ReadabilityCTA";
import { ContentSection } from "@/components/readability/ContentSection";
import { HeroContactButtons } from "@/components/cta/HeroContactButtons";
import { PageHeroBase as PageHero } from "@/components/readability/PageHeroBase";
import { PageTableOfContents } from "@/components/readability/PageTableOfContents";
import { SummaryBox } from "@/components/readability/SummaryBox";
import { consultationInquiryCopy } from "@/lib/consultation-inquiry";
import type { RecommendationGroups } from "@/lib/internal-links";
import type { PageData } from "@/lib/pageData/types";
import { trackToolUsed } from "@/lib/admin-ops/track-client";
import {
  getToolBySlug,
  runToolCalculator,
  type ToolCalculatorInput,
} from "@/lib/tools";
import { ToolCalculatorForm } from "./ToolCalculatorForm";
import { ToolCalculatorResultView } from "./ToolCalculatorResult";
import { ToolDisclaimer } from "./ToolDisclaimer";
import { WorkRecordSlot } from "@/components/trust/WorkRecordInline";

type ToolCalculatorViewProps = {
  page: PageData;
  slug: string;
  recommendationGroups: RecommendationGroups;
  /** 서버에서 렌더한 본문 시작 이미지(대표 썸네일 또는 표지) — 페이지별 이미지 맵·크기 표를 클라이언트 번들에 싣지 않는다 */
  lead?: ReactNode;
  /** 서버에서 정한 이동 경로 첫 칸 이름 — 순위 잠금 목록을 클라이언트 번들에 싣지 않는다 */
  homeLabel?: string;
};

export function ToolCalculatorView({
  page,
  slug,
  recommendationGroups,
  lead,
  homeLabel,
}: ToolCalculatorViewProps) {
  const tool = getToolBySlug(slug);
  const [input, setInput] = useState<ToolCalculatorInput>({});
  const [result, setResult] = useState<ReturnType<typeof runToolCalculator> | null>(
    null,
  );
  const [inputError, setInputError] = useState("");

  if (!tool) return null;

  const calculatorType = tool.calculatorType;

  const summaryBullets = [
    page.intro,
    "일반적인 기한·비용·서류 방향을 빠르게 점검할 수 있습니다.",
    "관할·서류·당사자 상황에 따라 실제 결과는 달라질 수 있습니다.",
    "자가진단·업무안내·상담으로 이어서 확인하는 것이 좋습니다.",
  ].slice(0, 5);

  const guideSections = tool.guideSections ?? [];

  const tocItems = [
    { id: "calculator", label: "대략 검토하기" },
    ...guideSections.map((section) => ({ id: section.id, label: section.title })),
    { id: "tool-info", label: "이 계산기로 알 수 있는 것" },
    { id: "faq", label: "자주 묻는 질문" },
    { id: "consultation", label: "상담 문의" },
  ];

  function handleCalculate() {
    const next = runToolCalculator(calculatorType, input);
    // 입력 오류는 결과·우선도 없이 폼 위에 안내하고 입력값을 그대로 둔다
    if (next.invalid) {
      setInputError(next.summary);
      return;
    }
    setInputError("");
    setResult(next);
    trackToolUsed(slug);
  }

  function handleReset() {
    setResult(null);
    setInputError("");
    setInput({});
  }

  return (
    <article className="content-stack">
      <Breadcrumb items={page.breadcrumbs} homeLabel={homeLabel} />
      {lead}

      <PageHero
        h1={page.h1}
        intro={page.intro}
        keywords={page.primaryKeywords}
        eyebrow="법률 계산기"
        ctaLabel={consultationInquiryCopy.ctaShort}
        showDiagnosisCta={false}
        showAboutLawyerCta
        showConsultCtas={false}
      />

      <ContentSection id="calculator" title="대략 검토하기">
        <p className="text-sm text-navy/70 md:text-base">
          아래 정보를 입력하면 참고용 결과를 안내합니다. 확정 산출이 아닙니다.
        </p>
        <div className="rounded-2xl border border-navy/10 bg-gradient-to-br from-white via-cream/20 to-beige/30 p-5 sm:p-6">
          <ToolDisclaimer />
          <div className="mt-5">
            {result ? (
              <ToolCalculatorResultView
                tool={tool}
                result={result}
                baseDates={Object.values(input).filter((v): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v))}
                onReset={handleReset}
                recommendationGroups={recommendationGroups}
              />
            ) : (
              <>
              {inputError ? (
                <p role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-900">
                  {inputError}
                </p>
              ) : null}
              <ToolCalculatorForm
                calculatorType={tool.calculatorType}
                input={input}
                onChange={setInput}
                onSubmit={handleCalculate}
              />
              </>
            )}
          </div>
        </div>
      </ContentSection>

      {/* 상담 카드는 계산기 뒤에 — 계산기 페이지는 도구가 본론이라 H1 바로 아래에 둔다(2026-12-12) */}
      <HeroContactButtons placement="page_hero" />

      <SummaryBox items={summaryBullets} />

      <PageTableOfContents items={tocItems} />


      {guideSections.map((section, sectionIndex, all) => (
        <Fragment key={section.id}>
        <ContentSection id={section.id} title={section.title}>
          {section.body ? (
            <p className="text-sm leading-relaxed text-navy/75 md:text-base">{section.body}</p>
          ) : null}
          <ul className="mt-3 space-y-2.5">
            {section.items.map((item) => (
              <li
                key={item}
                className="card-static px-4 py-3.5 text-sm leading-relaxed text-navy/80 md:text-base"
              >
                {item}
              </li>
            ))}
          </ul>
          {section.links && section.links.length > 0 ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {section.links.map((link) =>
                link.href.startsWith("http") ? (
                  <a
                    key={link.href}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="interactive-surface rounded-lg border border-navy/10 bg-white px-3 py-2 text-sm font-semibold text-navy hover:bg-beige/50"
                  >
                    {link.label}
                  </a>
                ) : (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="interactive-surface rounded-lg border border-navy/10 bg-white px-3 py-2 text-sm font-semibold text-navy hover:bg-beige/50"
                  >
                    {link.label}
                  </Link>
                ),
              )}
            </div>
          ) : null}
        </ContentSection>
        <WorkRecordSlot path={page.path} index={sectionIndex} total={all.length} />
        </Fragment>
      ))}

      <ContentSection id="tool-info" title="이 계산기로 알 수 있는 것">
        <ul className="space-y-3">
          {summaryBullets.slice(1).map((item) => (
            <li
              key={item}
              className="card-static px-4 py-3.5 text-sm leading-relaxed text-navy/80 md:text-base"
            >
              {item}
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/tools"
            className="interactive-surface rounded-lg border border-navy/10 bg-white px-3 py-2 text-sm font-semibold text-navy hover:bg-beige/50"
          >
            ← 법률 계산기 목록
          </Link>
        </div>
      </ContentSection>

      <DiagnosisFAQ items={page.faqs} />

      <RelatedRecommendationsDisplay groups={recommendationGroups} />
      <div id="consultation">
        <ConsultationCTA
          title="계산 결과를 바탕으로 상담해 보세요"
          description={page.ctaText}
          buttonLabel={consultationInquiryCopy.ctaPrimary}
          intent={result?.summary}
          fromPage={slug}
        />
      </div>
    </article>
  );
}
