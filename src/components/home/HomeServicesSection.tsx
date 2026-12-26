import Link from "next/link";
import { Container } from "@/components/layout/Container";
import { SiteImage } from "@/components/media/SiteImage";
import { HomeLandingHubLinks } from "@/components/home/HomeLandingHubLinks";
import { HomeServiceAllLinks } from "@/components/home/HomeServiceAllLinks";
import { HomeReviewsMarquee } from "@/components/home/HomeReviewsMarquee";
import { HomeSectionActionLink } from "@/components/home/HomeSectionActionLink";
import { HomeSectionHead } from "@/components/home/HomeSectionHead";
import { Disclosure } from "@/components/ui/Disclosure";
import { animateOrder } from "@/lib/animate-style";
import { homeFeaturedServiceSlugs, homeServicesIntro } from "@/lib/home-content";
import type { NaverPlaceReview } from "@/lib/naver-place-reviews/types";
import { allServiceDetails } from "@/lib/services-data";
import { serviceLinkPath } from "@/lib/seo/service-path";
import { getServiceImage } from "@/lib/site-images";

const services = homeFeaturedServiceSlugs
  .map((slug) => allServiceDetails.find((s) => s.slug === slug))
  .filter((s): s is (typeof allServiceDetails)[number] => Boolean(s));

type HomeServicesSectionProps = {
  reviews: NaverPlaceReview[];
  reviewCount?: number;
};

/**
 * 홈 업무별 안내 — 사진이 있는 업무 카드 4장 + 같은 높이의 후기 흐름.
 * 업무 분야·지역별 칩(36개)은 접어 둔다(HTML에는 남음). 한 화면(데스크톱 820px) 안에 들어가게 맞췄다.
 */
export function HomeServicesSection({ reviews, reviewCount }: HomeServicesSectionProps) {
  return (
    <section className="home-services w-full bg-white py-12 md:py-16 lg:py-8">
      <Container>
        <HomeSectionHead
          label="Services"
          title={homeServicesIntro.title}
          description={homeServicesIntro.description}
          action={
            <>
              <HomeSectionActionLink href="/부산법무사상담" label="부산 전역 상담 안내" />
              <HomeSectionActionLink href="/부산법무사" label="다옴법무사사무소 업무 안내" />
              <HomeSectionActionLink href="/services" label="전체 업무 보기" />
            </>
          }
        />

        <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-6">
          <ul className="grid grid-cols-2 gap-2.5 sm:gap-4">
            {services.map((service, index) => (
              <li key={service.slug} data-animate style={animateOrder(index + 1)}>
                <Link
                  href={serviceLinkPath(service.slug)}
                  className="service-tile spotlight group card-action card-action--media flex h-full flex-col overflow-hidden no-underline"
                >
                  <div className="service-tile__media relative aspect-[2/1] overflow-hidden">
                    <SiteImage
                      {...getServiceImage(service.slug)}
                      fill
                      variant="thumbnail"
                      sizes="(max-width: 1024px) 50vw, 30vw"
                      className="h-full w-full transition-transform duration-[450ms] ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:scale-[1.06]"
                    />
                    <span className="service-tile__index" aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col px-3 py-2.5 sm:px-4 sm:py-3.5">
                    <h3 className="text-base font-bold text-navy sm:text-lg">{service.title}</h3>
                    <p className="mt-0.5 text-[0.8125rem] sm:mt-1 sm:text-sm leading-relaxed text-navy/70">
                      {service.description.split("—")[0]?.trim() ?? service.description}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          <div className="h-[22rem] lg:h-auto" data-animate style={animateOrder(5)}>
            <HomeReviewsMarquee reviews={reviews} reviewCount={reviewCount} fill />
          </div>
        </div>

        <Disclosure summary="업무 분야·지역별 안내 모두 보기" className="mt-5" bodyClassName="home-services__all">
          <HomeServiceAllLinks />
          <HomeLandingHubLinks />
        </Disclosure>
      </Container>
    </section>
  );
}
