import Link from "next/link";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageContentSection } from "@/components/page/PageContentSection";
import { ServiceCard } from "@/components/cards/ServiceCard";
import { CaseCard } from "@/components/cards/CaseCard";
import { ServiceDetailContent } from "@/components/services/ServiceDetailContent";
import { getFeaturedDiagnosisLinks } from "@/lib/diagnosis/result-links";
import { RelatedLinks } from "@/components/page/RelatedLinks";
import { getAllServiceLinks, getAllTopicHubLinks, getMainLandingHubLinks, serviceHubLinks } from "@/lib/seo/internal-links";
import { SERVICE_HUB_SECTIONS } from "@/lib/hub/home-sections";
import { JsonLd } from "@/components/seo/JsonLd";
import { isHandledCase } from "@/lib/cases/handled";
import { getAllContent } from "@/lib/content/loader";
import { createPageMetadata } from "@/lib/metadata";
import { buildSeoTitle } from "@/lib/seo/metadata";
import { buildArticleListSchema } from "@/lib/seo/json-ld";
import { serviceSeoMap, staticPageSeo } from "@/lib/seo/page-seo";
import { getCaseImage, getServiceImage } from "@/lib/site-images";
import { allServiceDetails } from "@/lib/services-data";
import type { ServiceDetail } from "@/types/service";
import { RelatedContentCarousel } from "@/components/carousel/RelatedContentCarousel";
import { SeoCarouselJsonLd } from "@/components/carousel/SeoCarouselJsonLd";
import {
  getApprovedCarouselHubData,
  resolveCarouselOgImage,
} from "@/lib/seo/carousel-images";
import { getRelatedContentCarousel } from "@/lib/seo/page-visuals";
import { isNoIndexPath } from "@/lib/seo/index-policy";
import { serviceLinkPath } from "@/lib/seo/service-path";
import { cardSummary } from "@/lib/text/card-summary";

type ServiceDetailTemplateProps = {
  service: ServiceDetail;
};

export function ServiceDetailTemplate({ service }: ServiceDetailTemplateProps) {
  return (
    <PageContainer>
      <ServiceDetailContent service={service} />
    </PageContainer>
  );
}

export function ServicesIndexTemplate() {
  const cases = getAllContent("cases");
  // 화면 카드와 ItemList(JSON-LD)는 색인되는 주소만 싣는다.
  // 예: /services/inheritance-renunciation 은 noindex(canonical → /부산상속포기)라 목록에서 뺀다.
  const related = getRelatedContentCarousel("/services", 8);
  const indexable = related
    ? { ...related, items: related.items.filter((item) => !isNoIndexPath(item.href)).slice(0, 7) }
    : null;
  const seoCarousel =
    (indexable && indexable.items.length >= 4 ? indexable : null) ??
    getApprovedCarouselHubData("/services");

  return (
    <PageContainer>
      <JsonLd data={buildArticleListSchema(cases)} />
      {seoCarousel ? (
        <SeoCarouselJsonLd items={seoCarousel.items} pagePath="/services" name={seoCarousel.heading} />
      ) : null}
      <PageContentSection
        h1="부산 등기·상속·법인·회생 업무안내"
        intro="다옴법무사사무소 안윤정 법무사는 상속등기, 부동산등기, 법인등기, 개인회생·파산 등 법무사 업무 전반을 수행합니다. 해운대·센텀·재송동을 중심으로 부산 전역의 의뢰인을 맞이하며, 사건별 맞춤 상담을 제공합니다. 방문이 어렵다면 전화·카카오톡으로 전국 비대면 상담도 가능합니다."
        breadcrumbs={[
          { label: "홈", href: "/" },
          { label: "업무안내" },
        ]}
        currentPath="/services"
        relatedLinks={[
          ...getFeaturedDiagnosisLinks(),
          ...getMainLandingHubLinks().slice(0, 10),
          { href: "/about", label: "법무사 소개" },
          { href: "/location", label: "오시는 길" },
          { href: "/faq", label: "자주 묻는 질문" },
          { href: "/contact", label: "상담 신청" },
        ]}
        relatedTitle="관련 페이지"
      >
        <section
          id="services-list"
          className="section-anchor scroll-mt-[calc(var(--header-height)+1rem)]"
        >
          <h2 className="section-heading">주요 업무 분야</h2>
          <ul className="listing-card-grid mt-4">
            {allServiceDetails.map((service) => (
              <li key={service.slug}>
                <ServiceCard
                  title={service.title}
                  // description은 "부산 ○○ — …" 검색용 문장이라 카드에서 앞부분만 잘려 보였다 — 사람이 읽는 소개 문장으로
                  description={service.cardDescription ?? cardSummary(service.intro, 80)}
                  href={serviceLinkPath(service.slug)}
                  image={getServiceImage(service.slug)}
                />
              </li>
            ))}
          </ul>
        </section>

        {seoCarousel ? (
          <RelatedContentCarousel
            heading={seoCarousel.heading}
            description="상황과 가까운 업무를 대표이미지와 함께 확인하세요."
            items={seoCarousel.items}
          />
        ) : null}

        <section
          id="preservation-registration"
          className="section-anchor scroll-mt-[calc(var(--header-height)+1rem)]"
        >
          <h2 className="section-heading">신축건물 보존등기</h2>
          <p className="body-text mt-3 max-w-3xl">
            사용승인 후 처음 등기부를 만드는 보존등기 안내입니다. 건축주·건축사사무소·시행사·상가·오피스텔 소유자에게 링크로 전달하기 좋습니다.
          </p>
          <ul className="listing-card-grid mt-4">
            <li>
              <ServiceCard
                title="신축건물 보존등기"
                description="부산 신축건물·집합건물·상가·오피스텔 보존등기 절차와 건축주 준비서류 안내"
                href="/부산신축건물보존등기"
                image={getServiceImage("real-estate-registration")}
              />
            </li>
          </ul>
        </section>

        <section
          id="collaboration"
          className="section-anchor scroll-mt-[calc(var(--header-height)+1rem)]"
        >
          <h2 className="section-heading">협업·프로젝트</h2>
          <p className="body-text mt-3 max-w-3xl">
            복대리·부동산 협업·집단등기·기관업무는 일반 상담과 구분해 업무 범위부터
            확인합니다. 전문직·기업·기관 담당자용 안내입니다.
          </p>
          <ul className="listing-card-grid mt-4">
            <li>
              <ServiceCard
                title="협업 안내"
                description="법무사·중개사·건축·시행·기업·기관 협업의 중심 안내"
                href="/partners"
                image={getServiceImage("real-estate-registration")}
              />
            </li>
            <li>
              <ServiceCard
                title="부산 법무사 복대리"
                description="타지역 법무사·법무법인을 위한 부산 현지 등기 협업"
                href="/부산법무사복대리"
                image={getServiceImage("real-estate-registration")}
              />
            </li>
            <li>
              <ServiceCard
                title="집단·대량등기"
                description="여러 호실·필지 프로젝트의 일정·자료 검토 안내"
                href="/부산집단등기"
                image={getServiceImage("ownership-transfer")}
              />
            </li>
          </ul>
        </section>

        <section
          id="public-agency-registration"
          className="section-anchor scroll-mt-[calc(var(--header-height)+1rem)]"
        >
          <h2 className="section-heading">공공기관 등기업무</h2>
          <p className="body-text mt-3 max-w-3xl">
            공기업·지방공기업·출자·출연기관·공사·공단 담당자를 위한 법인등기·부동산등기·촉탁등기 안내입니다. 나라장터·조달청 검토 전 내부 검토용으로도 활용할 수 있습니다.
          </p>
          <ul className="listing-card-grid mt-4">
            <li>
              <ServiceCard
                title="공공기관 등기업무"
                description="공공기관·공기업 법인등기·부동산등기·촉탁등기 절차와 담당자 체크리스트"
                href="/공공기관등기업무"
                image={getServiceImage("corporate-registration")}
              />
            </li>
          </ul>
        </section>

        <section
          id="popular-first-visit"
          className="section-anchor scroll-mt-[calc(var(--header-height)+1rem)]"
        >
          <h2 className="section-heading">처음 방문자가 많이 찾는 업무</h2>
          <p className="body-text mt-3 max-w-3xl">
            법무사를 고를 때 보는 기준, 비용이 정해지는 방식, 상담 전에 준비할 것을 모았습니다.
            어느 사무소에 맡기시든 상담 전에 체크리스트로 활용해 보세요.
          </p>
          <ul className="listing-card-grid mt-4">
            <li>
              <ServiceCard
                title="부산 법무사 추천 기준"
                description="상담 전 확인할 7가지 선택 기준·업무별로 확인할 점"
                href="/부산법무사추천"
                image={getServiceImage("inheritance-registration")}
              />
            </li>
            <li>
              <ServiceCard
                title="부산 등기 법무사 선택"
                description="부동산·상속·법인등기별 확인 기준과 서류 안내"
                href="/부산등기법무사추천"
                image={getServiceImage("real-estate-registration")}
              />
            </li>
            <li>
              <ServiceCard
                title="부산 상속등기 상담"
                description="상속포기·한정승인·공동상속인 체크리스트"
                href="/부산상속등기전문"
                image={getServiceImage("inheritance-registration")}
              />
            </li>
            <li>
              <ServiceCard
                title="부산 부동산등기 상담"
                description="매매·말소·전세권·보존등기 절차 확인"
                href="/부산부동산등기전문"
                image={getServiceImage("ownership-transfer")}
              />
            </li>
            <li>
              <ServiceCard
                title="부산 법인등기 상담"
                description="설립·임원변경·본점이전·과태료 기한"
                href="/부산법인등기전문"
                image={getServiceImage("corporate-registration")}
              />
            </li>
            <li>
              <ServiceCard
                title="부산 전역 상담 안내"
                description="전화·카카오톡·네이버톡톡·예약 방문"
                href="/부산법무사상담"
                image={getServiceImage("personal-rehabilitation")}
              />
            </li>
          </ul>
        </section>

        <section
          id="cases"
          className="section-anchor scroll-mt-[calc(var(--header-height)+1rem)]"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="section-heading">업무 사례</h2>
              <p className="body-text mt-3 max-w-3xl">
                다옴법무사사무소 안윤정 법무사가 처리한 사례를 소개합니다. 개인정보
                보호를 위해 구체적 의뢰인 정보는 비공개하며, 사건 유형과 처리 과정
                위주로 안내합니다.
              </p>
            </div>
            <Link
              href="/업무사례"
              className="interactive-surface shrink-0 rounded-xl border border-navy/15 bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-beige/40"
            >
              사례 탐색기 →
            </Link>
          </div>
          <ul className="listing-card-grid mt-4">
            {cases.filter(isHandledCase).slice(0, 4).map((item) => (
              <li key={item.slug}>
                <CaseCard
                  title={item.title}
                  summary={item.description}
                  category={item.category}
                  href={item.href}
                  image={getCaseImage(item.slug)}
                />
              </li>
            ))}
          </ul>
        </section>

        <section
          id="service-hubs"
          className="section-anchor scroll-mt-[calc(var(--header-height)+1rem)]"
        >
          <h2 className="section-heading">업무 안내</h2>
          <p className="body-text mt-3 max-w-3xl">
            상속·부동산·법인·개인회생 등 업무별로 비용·서류·기간·지역 안내를 확인하실 수
            있습니다.
          </p>
          <div className="mt-6 space-y-8">
            {SERVICE_HUB_SECTIONS.map((section, index) => (
              <RelatedLinks
                key={section.title}
                id={`service-hub-${index + 1}`}
                title={section.title}
                links={section.links}
              />
            ))}
          </div>
        </section>

        <section
          id="diagnosis"
          className="section-anchor scroll-mt-[calc(var(--header-height)+1rem)]"
        >
          <h2 className="section-heading">업무별 자가진단</h2>
          <p className="body-text mt-3 max-w-3xl">
            상속·법인·부동산·회생·전세 등 업무별로 현재 상황을 점검할 수 있습니다.
            질문에 답하면 절차·서류·비용·기한 방향을 안내받을 수 있습니다.
          </p>
          <div className="mt-4">
            <RelatedLinks
              id="diagnosis-links"
              title="자가진단"
              links={getFeaturedDiagnosisLinks()}
            />
          </div>
        </section>

        <section
          id="topic-hubs"
          className="section-anchor scroll-mt-[calc(var(--header-height)+1rem)]"
        >
          <h2 className="section-heading">업무별 안내</h2>
          <p className="body-text mt-3 max-w-3xl">
            상속·법인등기·부동산등기·개인회생·민사소송·임대차·창업 등 업무별로
            관련 절차·서류·비용·지역 안내를 모았습니다.
          </p>
          <div className="mt-4">
            <RelatedLinks
              id="topic-hub-links"
              title="토픽 안내"
              links={getAllTopicHubLinks()}
            />
          </div>
        </section>

        <div className="space-y-8">
          <RelatedLinks
            id="service-links"
            title="업무 분야"
            links={getAllServiceLinks()}
          />
          <RelatedLinks
            id="office-links"
            title="사무소 안내"
            links={serviceHubLinks}
          />
        </div>
      </PageContentSection>
    </PageContainer>
  );
}

// 승인된 캐러셀 대표이미지가 있으면 OG로 사용, 없으면 기존 로직 유지
export const servicesIndexMetadata = createPageMetadata({
  ...staticPageSeo.services,
  ogImage: resolveCarouselOgImage("/services")?.src,
});

export function getServicePageMetadata(service: ServiceDetail) {
  const seo = serviceSeoMap[service.slug];
  const primary = seo?.primaryKeyword ?? service.title;
  const carouselOg = resolveCarouselOgImage(`/services/${service.slug}`);

  return createPageMetadata({
    title: buildSeoTitle(primary),
    description: service.description,
    path: `/services/${service.slug}`,
    keywords: seo?.keywords ?? [primary, "부산 법무사", "다옴법무사사무소"],
    ogImage: carouselOg?.src ?? getServiceImage(service.slug).src,
  });
}
