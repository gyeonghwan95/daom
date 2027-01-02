import Link from "next/link";
import { Breadcrumb } from "@/components/navigation/Breadcrumb";
import { BreadcrumbJsonLd } from "@/components/seo/BreadcrumbJsonLd";
import { JsonLd } from "@/components/seo/JsonLd";
import { FAQAccordion } from "@/components/sections/FAQAccordion";
import { CTASection } from "@/components/sections/CTASection";
import { IntentSelector } from "@/components/lazy/landing-islands";
import {
  ArticleSummary,
  ChecklistBox,
  ContentSection,
  PageHero,
  PageTableOfContents,
  RelatedContentGrid,
  StepTimeline,
  WarningBox,
} from "@/components/readability";
import { ArticleVisualSlot } from "@/components/media/ArticleVisual";
import { NationwideServiceCard } from "@/components/nationwide/NationwideServiceCard";
import { getCounselContent } from "@/lib/counsel-intent/content";
import { buildJsonLdForPageData } from "@/lib/pageData/json-ld";
import type { PageData } from "@/lib/pageData/types";
import { consultationInquiryCopy } from "@/lib/consultation-inquiry";
import type { CounselScopeLevel } from "@/lib/counsel-intent/types";
import { siteImages } from "@/lib/site-images";
import { PageSerpCarousel } from "@/components/carousel/PageSerpCarousel";
import { PageLeadThumbnail, hasPageLeadThumbnail } from "@/components/media/PageLeadThumbnail";
import { QueryAnswerSection } from "@/components/seo/QueryAnswerSection";
import { WorkRecordInline } from "@/components/trust/WorkRecordInline";
import { ScrollTable } from "@/components/ui/ScrollTable";
import { homeBreadcrumbLabel } from "@/lib/seo/home-breadcrumb-label";

const SCOPE_LABELS: Record<CounselScopeLevel, string> = {
  "direct-support": "직접 지원",
  "procedure-guide": "관련 절차 안내",
  "expert-review": "별도 검토 필요",
};

type CounselIntentPageViewProps = {
  page: PageData;
};

function buildCounselBody(
  content: NonNullable<ReturnType<typeof getCounselContent>>,
): string[] {
  const paragraphs = [...content.heroParagraphs];

  if (content.situationCards.length > 0) {
    paragraphs.push(
      `이런 상황으로 상담을 찾는 경우가 많습니다. ${content.situationCards
        .slice(0, 3)
        .map((c) => c.description)
        .join(" ")}`,
    );
  }

  if (content.supportItems.length > 0) {
    paragraphs.push(
      `법무사가 직접 지원할 수 있는 범위는 사안마다 다르지만, 대표적으로는 ${content.supportItems
        .slice(0, 3)
        .join(", ")} 등을 먼저 확인합니다.`,
    );
  }

  if (content.commonMistakes.length > 0) {
    paragraphs.push(
      `준비가 덜 된 상태에서 진행하면 ${content.commonMistakes
        .slice(0, 2)
        .join(", ")} 같은 실수를 하기 쉽습니다. 업무명을 몰라도 현재 상황만 정리해 두시면 필요한 절차부터 안내드릴 수 있습니다.`,
    );
  }

  return paragraphs.filter((p) => p.trim().length > 0);
}

export function CounselIntentPageView({ page }: CounselIntentPageViewProps) {
  const content = getCounselContent(page.slug);
  if (!content) return null;

  const bodyParagraphs = buildCounselBody(content);
  const showNationwide =
    page.slug.includes("상담") ||
    page.slug.includes("전국") ||
    page.path.includes("상담");

  const tocItems = [
    { id: "article-body", label: "본문 안내" },
    { id: "scope", label: "업무범위" },
    { id: "selector", label: "업무 선택기" },
    { id: "documents", label: "준비자료" },
    { id: "process", label: "진행 절차" },
    { id: "cost", label: "비용 요인" },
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
      <PageLeadThumbnail path={page.path} slug={page.slug} />
      <JsonLd data={buildJsonLdForPageData(faqSchemaPage)} />

      <PageHero
        path={page.path}
        h1={content.h1}
        eyebrow={content.eyebrow}
        intro={content.heroIntro}
        keywords={content.primaryKeywords}
        ctaLabel={consultationInquiryCopy.ctaPrimary}
        ctaHref="/contact/inquiry"
        secondaryCta={{ href: "#selector", label: "필요한 업무 확인하기" }}
        showDiagnosisCta={false}
        showAboutLawyerCta={false}
        showNationwideChip={showNationwide}
        sideImage={hasPageLeadThumbnail(page.path) ? undefined : siteImages.home.trust}
      />


      <p className="text-sm font-medium text-navy">{content.officeLine}</p>

      <WarningBox title="업무범위 안내">
        <p>{content.scopeNotice}</p>
      </WarningBox>

      <ArticleSummary
        conclusion={
          content.summaryItems.map((item) => `${item.label}: ${item.value}`).join(" ") ||
          content.heroIntro
        }
        checkItems={content.documents.slice(0, 3)}
        consultTriggers={content.situationCards.slice(0, 3).map((c) => c.title)}
      />

      <ArticleVisualSlot
        path={page.path}
        slot="after-intro"
        category={page.category}
        title={page.h1}
        serviceSlug={page.serviceSlug}
      />

      <PageTableOfContents items={tocItems} />

      <ContentSection id="article-body" title="자세히 알아보기">
        <div className="article-body">
          {bodyParagraphs.map((paragraph) => (
            <p key={paragraph.slice(0, 40)}>{paragraph}</p>
          ))}
        </div>
        {page.slug === "부산법률상담" ? (
          <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy/85">
            <p>
              공공 무료상담은 대상·시간·예약이 있는 공식 창구입니다. 이 사무소가 그 서비스를
              대체하지 않습니다. 상담 뒤 서류 작성과 등기소·법원 접수가 필요하면{" "}
              <Link href="/부산법무사상담" className="font-medium text-navy underline underline-offset-4">
                부산 법무사 상담
              </Link>
              에서 이어집니다. 일정은 기관 사정으로 바뀔 수 있으니 방문 전 각 원문을 확인하세요.
            </p>
            <ul className="space-y-2">
              <li>
                <a
                  href="https://www.klac.or.kr/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-navy underline underline-offset-4"
                >
                  대한법률구조공단
                </a>
                . 전화상담은 국번 없이 132입니다. 지부 주소·운영시간은 공단 페이지가 기준입니다.
              </li>
              <li>
                <a
                  href="https://busan.scourt.go.kr/bsgodung/civil/civil_03/lawadvice_01/index.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-navy underline underline-offset-4"
                >
                  부산고등법원 법률상담안내
                </a>
                . 연제구 법원로 31, 2층 211·212호(일부 안내는 213호). 평일 10:00–12:00 법무사,
                13:00–15:00 변호사. 번호표 순서이며 전화 예약은 없습니다. 안내 전화
                051-590-1547·1548. 상담 결과에 법원 책임은 없다는 안내가 원문에 있습니다.
              </li>
              <li>
                <a
                  href="https://bsb.scourt.go.kr/bsb/civil/civil_02/index.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-navy underline underline-offset-4"
                >
                  부산회생법원 법률상담안내
                </a>
                . 같은 법원종합청사 상담을 가리키는 경우가 많습니다. 장소와 시간은 원문이
                기준입니다.
              </li>
              <li>
                <a
                  href="https://www.busan.go.kr/depart/freelegaladvice"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-navy underline underline-offset-4"
                >
                  부산시 무료 법률상담
                </a>
                . 시청 1층. 부산에 주소·거소가 있는 시민. 화·목 10:00–12:00, 14:00–16:00.
                사전예약 필수. 법무담당관실 051-888-2297 등은 예약 전용이며 그 번호로 상담하지
                않습니다.
              </li>
            </ul>
          </div>
        ) : null}
      </ContentSection>

      <ContentSection id="scope" title="지원 가능한 업무와 별도 검토가 필요한 업무">
        <ScrollTable>
          <table className="min-w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-beige-dark bg-cream/50">
                <th className="px-3 py-2 font-semibold text-navy">항목</th>
                <th className="px-3 py-2 font-semibold text-navy">구분</th>
                <th className="px-3 py-2 font-semibold text-navy">안내</th>
              </tr>
            </thead>
            <tbody>
              {content.scopeRows.map((row) => (
                <tr key={row.label} className="border-b border-beige-dark/70">
                  <td className="px-3 py-2 text-navy">{row.label}</td>
                  <td className="px-3 py-2 font-medium text-navy">
                    {SCOPE_LABELS[row.level]}
                  </td>
                  <td className="px-3 py-2 text-navy/70">{row.note ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollTable>
        <p className="mt-3 text-sm text-navy/70">
          소송대리·형사변호·협상대리는 이 사무소가 수행하지 않습니다. 법원
          제출서류 작성과 등기·회생파산 신청 대리는 위 표의 범위에서 진행합니다.
        </p>
      </ContentSection>

      <ContentSection id="selector" title="업무 선택기">
        <p className="mb-3 text-sm text-navy/70">
          어떤 절차가 필요한지 아직 모르시겠다면, 가장 가까운 상황을 골라
          관련 안내를 확인해 보세요.
        </p>
        <IntentSelector variant="counsel" />
      </ContentSection>

      <WorkRecordInline path={page.path} slot={0} outcomeSteps={content.procedures} />
      <ContentSection id="documents" title="준비자료">
        <ChecklistBox documents items={content.documents} />
      </ContentSection>

      <ArticleVisualSlot
        path={page.path}
        slot="before-procedures"
        category={page.category}
        title={page.h1}
        serviceSlug={page.serviceSlug}
      />

      <ContentSection id="process" title="일반적인 진행절차">
        <StepTimeline steps={content.procedures} showOutcome />
      </ContentSection>

      <WorkRecordInline path={page.path} slot={1} outcomeSteps={content.procedures} />
      <ContentSection id="cost" title="비용이 달라지는 요소">
        <ChecklistBox items={content.costFactors} />
        {content.commonMistakes.length > 0 ? (
          <div className="mt-4">
            <WarningBox title="자주 하는 실수">
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-navy/85">
                {content.commonMistakes.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </WarningBox>
          </div>
        ) : null}
      </ContentSection>

      <PageSerpCarousel path={page.path} />

      <ContentSection id="related" title="관련 기존 페이지">
        <RelatedContentGrid links={content.relatedLinks} />
      </ContentSection>

      <QueryAnswerSection path={page.path} />


      {/* 전국 의뢰 안내는 본문 뒤, 자주 묻는 질문 앞에(2026-12-12) */}
      {showNationwide ? (
        <NationwideServiceCard headline="부산에 방문하지 않아도 상담과 진행이 가능합니다" />
      ) : null}

      <ContentSection id="faq" title="자주 묻는 질문">
        <FAQAccordion items={content.faqs} />
      </ContentSection>

      <CTASection
        title="현재 상황에 필요한 절차부터 확인해보세요"
        description={content.ctaText}
        pageSlug={page.slug}
      />
    </article>
  );
}
