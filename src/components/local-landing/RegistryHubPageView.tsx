import Link from "next/link";
import { Breadcrumb } from "@/components/navigation/Breadcrumb";
import { BreadcrumbJsonLd } from "@/components/seo/BreadcrumbJsonLd";
import { JsonLd } from "@/components/seo/JsonLd";
import { FAQAccordion } from "@/components/sections/FAQAccordion";
import { PageCoverBanner } from "@/components/sections/PageCoverBanner";
import { ArticleVisualSlot } from "@/components/media/ArticleVisual";
import { PageTextCardFigure } from "@/components/media/PageTextCard";
import { PageGallery } from "@/components/media/PageGallery";
import { PageSerpCarousel } from "@/components/carousel/PageSerpCarousel";
import { HubLawyerPortrait } from "@/components/local-landing/HubLawyerPortrait";
import {
  ChecklistBox,
  ConsultationCTA,
  ContentSection,
  InfoCard,
  PageHero,
  PageTableOfContents,
  ProseParagraphs,
  RelatedContentGrid,
} from "@/components/readability";
import {
  registryHubCases,
  registryHubFaqs,
  registryHubHeroParagraphs,
  registryHubIntake,
  registryHubInternalLinks,
  registryHubMidCtas,
  registryHubProcess,
  registryHubSituations,
  registryHubTopic,
  registryHubWorkAreas,
  registryHubEyebrow,
} from "@/lib/local-landing/registry-hub-content";
import { consultationInquiryCopy } from "@/lib/consultation-inquiry";
import { getCoverImageForPageData } from "@/lib/pageData/cover-image";
import { buildJsonLdForPageData } from "@/lib/pageData/json-ld";
import type { PageData } from "@/lib/pageData/types";
import { PageLeadThumbnail, hasPageLeadThumbnail } from "@/components/media/PageLeadThumbnail";
import { QueryAnswerSection } from "@/components/seo/QueryAnswerSection";
import { WorkRecordInline } from "@/components/trust/WorkRecordInline";
import { RegistryMap } from "@/components/trust/RegistryMap";
import { homeBreadcrumbLabel } from "@/lib/seo/home-breadcrumb-label";

type RegistryHubPageViewProps = {
  page: PageData;
};

const INQUIRY_HREF =
  "/contact/inquiry?from=부산등기법무사&intent=등기업무 확인";

export function RegistryHubPageView({ page }: RegistryHubPageViewProps) {
  const cover = {
    ...getCoverImageForPageData(page),
    alt: "부동산 소유권이전등기 서류 확인",
  };

  const faqSchemaPage: PageData = {
    ...page,
    faqs: registryHubFaqs.map((f) => ({
      question: f.question,
      answer: f.answer,
    })),
    includeFaqSchema: true,
  };

  const tocItems = [
    { id: "situations", label: "어떤 등기가 필요하신가요?" },
    { id: "work-areas", label: "많이 맡기는 업무" },
    { id: "process", label: "어떻게 진행하나요" },
    { id: "intake", label: "상담 전 알려주시면 되는 것" },
    { id: "cases", label: "등기 사례" },
    { id: "lawyer", label: "누가 검토하나요" },
    { id: "jurisdiction", label: "부산 등기업무와 관할" },
    { id: "cost", label: "비용이 달라지는 이유" },
    { id: "faq", label: "자주 묻는 질문" },
    { id: "related", label: "관련 안내" },
    { id: "consultation", label: "상담 문의" },
  ];

  return (
    <article className="content-stack">
      <Breadcrumb items={page.breadcrumbs} homeLabel={homeBreadcrumbLabel(page.path)} />
      <BreadcrumbJsonLd items={page.breadcrumbs} currentPath={page.path} />
      <PageLeadThumbnail path={page.path} />
      <JsonLd data={buildJsonLdForPageData(faqSchemaPage)} />

      {hasPageLeadThumbnail(page.path) ? null : <PageCoverBanner image={cover} />}

      <PageHero
        path={page.path}
        h1={registryHubTopic.h1}
        eyebrow={registryHubEyebrow}
        introParagraphs={registryHubHeroParagraphs}
        keywords={[]}
        ctaLabel={consultationInquiryCopy.ctaShort}
        ctaHref={INQUIRY_HREF}
        showDiagnosisCta={false}
        showAboutLawyerCta
        showNaverReservation
      >
        <div className="mt-4 md:mt-5">
          <ChecklistBox
            items={[
              "아파트 매매 잔금일 소유권이전",
              "부모님 부동산 상속",
              "가족 간 증여",
              "대출에 따른 근저당 설정·말소",
              "회사 설립 또는 임원변경",
              "신축건물 보존등기",
            ]}
          />
        </div>
      </PageHero>

      <ArticleVisualSlot
        path={page.path}
        slot="after-intro"
        category={page.category}
        title={page.h1}
        serviceSlug={page.serviceSlug}
      />

      <PageTableOfContents items={tocItems} />

      <ContentSection id="situations" title="어떤 등기가 필요하신가요?">
        <p className="body-text mb-5">
          지금 상황에 가까운 항목을 고르시면 필요한 등기 안내를 확인하실 수 있습니다.
        </p>
        <div className="grid items-stretch gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {registryHubSituations.map((card) => (
            <InfoCard
              key={card.title}
              variant="highlight"
              // 갈 곳이 하나면 카드 전체가 그 안내로 이동한다
              href={card.links.length === 1 ? card.links[0].href : undefined}
              cue={card.links[0]?.label}
            >
              <h3 className="text-base font-semibold text-navy md:text-lg">
                {card.title}
              </h3>
              {card.links.length === 1 ? null : (
                <ul className="mt-3 space-y-2">
                  {card.links.map((link) => (
                    <li key={link.href + link.label}>
                      <Link
                        href={link.href}
                        className="text-sm font-medium text-navy underline-offset-2 hover:underline md:text-base"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </InfoCard>
          ))}
        </div>
      </ContentSection>

      <ContentSection
        id="work-areas"
        title="부산 등기 법무사에게 많이 맡기는 업무"
      >
        <div className="grid items-stretch gap-4 md:grid-cols-3">
          {registryHubWorkAreas.map((area) => (
            <InfoCard key={area.title}>
              <h3 className="text-base font-semibold text-navy md:text-lg">
                {area.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-navy/80">
                {area.items.join(" · ")}
              </p>
              <ul className="mt-3 space-y-2">
                {area.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm font-medium text-navy underline-offset-2 hover:underline"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </InfoCard>
          ))}
        </div>
      </ContentSection>

      <PageTextCardFigure path={page.path} />
      <PageGallery path={page.path} />

      <WorkRecordInline path={page.path} slot={0} />
      <ContentSection id="process" title="어떻게 진행하나요">
        <div className="grid items-stretch gap-4 md:grid-cols-2">
          {registryHubProcess.map((step) => (
            <InfoCard key={step.title}>
              <h3 className="text-base font-semibold text-navy md:text-lg">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-navy/85 md:text-base">
                {step.body}
              </p>
            </InfoCard>
          ))}
        </div>
      </ContentSection>

      {/* 두 번째 사진은 다른 사진(첫 사진·업무 기록·텍스트 카드)과 붙지 않는 자리에 둔다 */}
      <ArticleVisualSlot
        path={page.path}
        slot="before-procedures"
        category={page.category}
        title={page.h1}
        serviceSlug={page.serviceSlug}
      />

      <ContentSection id="intake" title="등기 상담 전 이것만 알려주시면 됩니다">
        <p className="body-text mb-5">
          처음부터 모든 서류를 준비할 필요는 없습니다. 아래 항목만 알려 주셔도
          필요한 등기와 다음 자료를 구분할 수 있습니다.
        </p>
        <div className="grid items-stretch gap-3 sm:grid-cols-2">
          {registryHubIntake.map((group) => (
            <InfoCard key={group.title} title={group.title}>
              <ul className="list-disc space-y-1 pl-5 text-sm text-navy/80">
                {group.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </InfoCard>
          ))}
        </div>
      </ContentSection>

      <div className="grid items-stretch gap-4 md:grid-cols-3">
        {registryHubMidCtas.map((cta) => (
          <ConsultationCTA
            key={cta.title}
            title={cta.title}
            description={cta.body}
            href={cta.href}
            buttonLabel={cta.buttonLabel}
            fromPage="부산등기법무사"
            showAboutLawyer={false}
            showNaverReservation={false}
          />
        ))}
      </div>

      <ContentSection id="cases" title="상담·업무 사례">
        <p className="body-text mb-5 max-w-3xl">
          사이트에 공개된 실제 등기 사례입니다. 개별 사건의 결과나 완료 시점을
          보장하지는 않습니다.
        </p>
        <div className="grid items-stretch gap-4 md:grid-cols-3">
          {registryHubCases.map((item) => (
            <InfoCard key={item.href} href={item.href} cue="사례 자세히 보기">
              <h3 className="text-base font-semibold text-navy md:text-lg">
                {item.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-navy/85">
                <span className="font-medium text-navy">상황. </span>
                {item.situation}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-navy/85">
                <span className="font-medium text-navy">확인. </span>
                {item.checked}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-navy/85">
                <span className="font-medium text-navy">진행. </span>
                {item.registration}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-navy/85">
                <span className="font-medium text-navy">서류. </span>
                {item.documents}
              </p>
            </InfoCard>
          ))}
        </div>
      </ContentSection>

      <ContentSection id="lawyer" title="누가 이 등기를 검토하나요">
        <HubLawyerPortrait
          alt="부산 등기업무 상담을 진행하는 안윤정 법무사"
          paragraphs={[
            "다옴법무사사무소 대표 법무사입니다. 부동산·상속·법인등기 상담과 진행을 직접 맡습니다.",
            "등기 종류만 듣고 서류를 먼저 나열하기보다, 등기부와 현재 상황을 보고 지금 필요한 등기부터 구분합니다. 대한법무사협회장 표창 수상 이력과 공공·정책 활동은 소개에서 이어서 확인하실 수 있습니다.",
          ]}
        />
      </ContentSection>

      <ContentSection id="jurisdiction" title="부산 등기업무와 관할">
        <ProseParagraphs
          paragraphs={[
            "다옴법무사사무소는 해운대·센텀에 있습니다. 부동산 소재지나 법인 본점이 부산 어디에 있든 상담은 가능하며, 실제 접수는 관할 등기소를 확인한 뒤 진행합니다.",
            "등기소 위치와 접수 창구가 궁금한 것과, 등기업무 자체를 맡길 곳을 고르는 것은 다른 문제입니다. 관할·방문 동선은 아래 안내에서, 업무 종류와 서류는 위의 업무 안내에서 확인하시면 됩니다.",
          ]}
        />
        <RegistryMap />
        <ul className="mt-4 flex flex-wrap gap-3">
          <li>
            <Link
              href="/부산지방법원등기국"
              className="text-sm font-medium text-navy underline-offset-2 hover:underline"
            >
              부산지방법원 등기국
            </Link>
          </li>
          <li>
            <Link
              href="/남부산등기소법무사"
              className="text-sm font-medium text-navy underline-offset-2 hover:underline"
            >
              남부산등기소
            </Link>
          </li>
          <li>
            <Link
              href="/부산진등기소법무사"
              className="text-sm font-medium text-navy underline-offset-2 hover:underline"
            >
              부산진등기소
            </Link>
          </li>
          <li>
            <Link
              href="/등기소근처법무사"
              className="text-sm font-medium text-navy underline-offset-2 hover:underline"
            >
              등기소 근처 법무사
            </Link>
          </li>
        </ul>
      </ContentSection>

      <WorkRecordInline path={page.path} slot={1} />
      <ContentSection id="cost" title="등기비용은 어떻게 정해지나요">
        <ProseParagraphs
          paragraphs={[
            registryHubTopic.costGuide,
            "견적은 등기부나 계약 조건을 본 뒤에 구체화됩니다. 비용 항목을 먼저 보고 싶으시면 등기비용 안내를 참고하세요.",
          ]}
        />
        <p className="mt-3">
          <Link
            href="/등기비용"
            className="text-sm font-medium text-navy underline-offset-2 hover:underline"
          >
            등기비용 항목 보기
          </Link>
        </p>
      </ContentSection>

      <QueryAnswerSection path={page.path} />

      <ContentSection id="faq" title="자주 묻는 질문">
        <FAQAccordion items={registryHubFaqs} />
      </ContentSection>

      <PageSerpCarousel path={page.path} />

      <ContentSection id="related" title="등기 종류별 안내">
        <RelatedContentGrid links={registryHubInternalLinks} columns={2} />
      </ContentSection>

      <div id="consultation">
        <ConsultationCTA
          title="어떤 등기인지 정확히 몰라도 괜찮습니다"
          description="등기부, 계약서 또는 현재 상황을 확인하면 먼저 해야 할 등기와 준비서류를 구분할 수 있습니다. 안윤정 법무사가 직접 확인합니다."
          href="/contact/inquiry?from=부산등기법무사"
          buttonLabel="간편 상담 문의"
          fromPage="부산등기법무사"
        />
      </div>
    </article>
  );
}
