import type { Metadata } from "next";
import { HomeMediaShowcase } from "@/components/home/HomeMediaShowcase";
import { SpotlightTracker } from "@/components/motion/SpotlightTracker";
import { HomeContactClosing } from "@/components/home/HomeContactClosing";
import { HomePlaceGuide } from "@/components/home/HomePlaceGuide";
import { HomeFaqTeaser } from "@/components/home/HomeFaqTeaser";
import { HomeFullpageSwiper } from "@/components/home/HomeFullpageSwiper";
import { HomeHero } from "@/components/home/HomeHero";
import { SiteIntro } from "@/components/home/SiteIntro";
import { PageTransition } from "@/components/motion/PageTransition";
import { HeroActivityPulse } from "@/components/home/HeroActivityPulse";
import { HomeFeaturedCases } from "@/components/home/HomeFeaturedCases";
import { HomePopularSearches } from "@/components/home/HomePopularSearches";
import { HomeServices } from "@/components/home/HomeServices";
import { HomeBusanGuide } from "@/components/home/HomeBusanGuide";
import { HomeB2BSection } from "@/components/home/HomeB2BSection";
import { HomeLawyerEeat } from "@/components/home/HomeLawyerEeat";
import { HomeTrust } from "@/components/home/HomeTrust";
import { HomeYoutube } from "@/components/home/HomeYoutube";
import { SiteChromeAfterMain } from "@/components/layout/SiteChromeAfterMain";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildFullServiceCatalogSchema } from "@/lib/seo/json-ld";
import { buildFaqPageSchema, buildWebPageSchema } from "@/lib/seo/json-ld";
import { homeFaqs, homeModifiedOn } from "@/lib/home-content";
import {
  HOME_H1,
  HOME_METADATA_DESCRIPTION,
  HOME_METADATA_TITLE,
  homeMetadata,
} from "@/lib/seo/metadata";
import { siteImages } from "@/lib/site-images";

export const metadata: Metadata = homeMetadata;

export default function Home() {
  return (
    <>
      <PageTransition>
      <main id="main-content" className="home-page flex min-h-0 flex-1 flex-col overflow-x-hidden">
        <JsonLd data={buildFullServiceCatalogSchema()} />
        <JsonLd
          data={[
            buildWebPageSchema({
              title: HOME_METADATA_TITLE,
              description: HOME_METADATA_DESCRIPTION,
              path: "/",
              h1: HOME_H1,
              image: siteImages.home.hero.src,
              dateModified: homeModifiedOn,
              keywords: "부산 법무사, 부산법무사, 부산 법무사 사무소, 부산 법인 법무사",
              aboutName: "부산 법무사",
            }),
            buildFaqPageSchema([...homeFaqs], "/"),
          ]}
        />
        {/* 첫 방문 오프닝(html[data-intro]가 붙을 때만 보임) */}
        <SiteIntro />
        {/* 순서는 src/lib/home-scroll.ts의 HOME_SECTIONS와 같아야 한다(12화면) */}
        <HomeFullpageSwiper>
          <HomeHero activity={<HeroActivityPulse />} />
          <HomeTrust />
          <HomeServices />
          <HomeFeaturedCases />
          <HomeBusanGuide />
          <HomeMediaShowcase />
          <HomeLawyerEeat />
          <HomeYoutube />
          <HomePopularSearches />
          <HomeFaqTeaser />
          <HomePlaceGuide />
          <HomeContactClosing>
            <HomeB2BSection />
          </HomeContactClosing>
        </HomeFullpageSwiper>
        <SpotlightTracker />
      </main>
      </PageTransition>
      <SiteChromeAfterMain />
    </>
  );
}
