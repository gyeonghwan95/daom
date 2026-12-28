import Link from "next/link";
import { Container } from "@/components/layout/Container";
import { SiteImage } from "@/components/media/SiteImage";
import { HomeSectionActionLink } from "@/components/home/HomeSectionActionLink";
import { HomeSectionHead } from "@/components/home/HomeSectionHead";
import { animateOrder } from "@/lib/animate-style";
import { formatContentDate, getAllContent, getContentMeta } from "@/lib/content/loader";
import { getNaverBlogUrl } from "@/lib/contact";
import { homeInsightsIntro } from "@/lib/home-content";
import { isHandledCase } from "@/lib/cases/handled";
import { getCaseImage } from "@/lib/site-images";
import { cardSummary } from "@/lib/text/card-summary";

/** 메인 대표 사례 — 공개된 실제 처리 사례(slug가 -case) 중 업무별 1건. 사건 사실은 사례 본문에서만 가져온다. */
const FEATURED_CASE_SLUGS = [
  "haeundae-inheritance-registration-case",
  "centum-ownership-transfer-case",
  "yeonje-director-change-case",
] as const;

/**
 * 홈 사례·칼럼 — 예전 '대표 사례'와 '먼저 읽어보셔도 좋습니다' 두 화면을 한 화면으로 합쳤다(2026-12-20).
 * 큰 대표 사례 1장 + 작은 사례 2장 + 최근 사례·칼럼 목록.
 */
export function HomeFeaturedCases() {
  const cases = FEATURED_CASE_SLUGS.map((slug) => getContentMeta("cases", slug)).filter(
    (c): c is NonNullable<typeof c> => Boolean(c),
  );
  if (cases.length < 2) return null;

  const featuredSlugs = new Set<string>(FEATURED_CASE_SLUGS);
  const recentCases = getAllContent("cases")
    .filter((c) => isHandledCase(c) && !featuredSlugs.has(c.slug))
    .slice(0, 2)
    .map((c) => ({ type: "사례", title: c.title, href: c.href, meta: c.category }));
  const recentPosts = getAllContent("blog")
    .slice(0, 3)
    .map((p) => ({ type: "칼럼", title: p.title, href: p.href, meta: formatContentDate(p.date) }));
  const reading = [...recentCases, ...recentPosts];

  const [lead, ...rest] = cases;

  return (
    <section className="home-cases w-full bg-white py-12 md:py-16 lg:py-8">
      <Container>
        <HomeSectionHead
          label="Cases & Insights"
          title="비슷한 일을 이렇게 진행했습니다"
          description="사무소에서 실제로 처리한 사건을 개인정보를 빼고 정리했습니다. 어떤 조건을 확인했고 무엇을 맡았는지 볼 수 있습니다."
          action={
            <>
              <HomeSectionActionLink href="/업무사례#case-list" label="사례 전체 보기" />
              <HomeSectionActionLink href="/blog" label="블로그 안내" />
              <HomeSectionActionLink href={getNaverBlogUrl()} label="네이버 블로그" />
            </>
          }
        />

        <div className="mt-6 grid gap-4 lg:grid-cols-12 lg:gap-5">
          {/* 대표 사례 — 크게 */}
          <div className="lg:col-span-5" data-animate style={animateOrder(1)}>
            <Link
              href={lead.href}
              className="case-feature spotlight group card-action card-action--media card-action--cued flex h-full flex-col overflow-hidden no-underline"
              data-home-case={lead.slug}
            >
              <div className="relative aspect-[16/10] overflow-hidden lg:aspect-auto lg:min-h-[15rem] lg:flex-1">
                <SiteImage
                  {...getCaseImage(lead.slug)}
                  /* 카드 제목이 링크 이름이다('업무 사례 썸네일'이 되풀이되던 것을 뺌) */
                  alt=""
                  fill
                  variant="thumbnail"
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="h-full w-full transition-transform duration-[450ms] ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:scale-105"
                />
                <span className="case-feature__badge">실제 처리 사례 · {lead.category}</span>
              </div>
              <div className="p-5">
                <h3 className="text-lg font-bold leading-snug text-navy md:text-xl">{lead.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-navy/70">{cardSummary(lead.description, 80)}</p>
                <span className="mt-3 inline-block text-sm font-semibold text-navy-light">사례 자세히 보기 →</span>
              </div>
            </Link>
          </div>

          {/* 다른 대표 사례 — 가로형 */}
          <ul className="home-cases__side grid gap-4 lg:col-span-4">
            {rest.map((c, index) => (
              <li key={c.slug} data-animate style={animateOrder(index + 2)}>
                <Link
                  href={c.href}
                  className="spotlight group card-action card-action--media grid h-full grid-cols-[42%_1fr] overflow-hidden no-underline"
                  data-home-case={c.slug}
                >
                  <div className="relative min-h-[8.5rem] overflow-hidden">
                    <SiteImage
                      {...getCaseImage(c.slug)}
                      alt=""
                      fill
                      variant="thumbnail"
                      sizes="(max-width: 1024px) 40vw, 14vw"
                      className="h-full w-full transition-transform duration-[450ms] ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-col py-3.5 pl-4 pr-8">
                    <span className="text-xs font-semibold text-navy-light">실제 처리 사례 · {c.category}</span>
                    <h3 className="mt-1 text-[0.95rem] font-bold leading-snug text-navy">{c.title}</h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-navy/70">
                      {cardSummary(c.description, 50)}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          {/* 최근 사례·칼럼 */}
          <div className="lg:col-span-3" data-animate style={animateOrder(4)}>
            <div className="home-reading h-full">
              <h3 className="home-reading__title">{homeInsightsIntro.title}</h3>
              <ul className="home-reading__list">
                {reading.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className="home-reading__link group">
                      <span className="home-reading__type">{item.type}</span>
                      <span className="home-reading__text">{item.title}</span>
                      <span className="home-reading__meta">{item.meta}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
