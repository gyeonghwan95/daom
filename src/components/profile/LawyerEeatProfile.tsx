import type { ReactNode } from "react";
import Link from "next/link";
import { Container } from "@/components/layout/Container";
import { getNaverBlogUrl } from "@/lib/contact";
import {
  getLawyerAppointments,
  getLawyerAwards,
  getLawyerQualifications,
  lawyerExperience,
  lawyerLectures,
  lawyerProfileMeta,
} from "@/lib/lawyer-profile";
import { getBestLectureHistoryHrefForInstitution } from "@/lib/lectures/history-helpers";
import { getAllPressArticles, getPressArticleHref } from "@/lib/press-articles";
import {
  eeatAppointmentThumbs,
  eeatAwardThumbs,
  eeatExperienceThumbs,
  eeatLectureThumbs,
  eeatPressExtraThumbs,
  type EeatThumbImage,
} from "@/lib/lawyer-eeat-images";
import { homeReviewedOn } from "@/lib/home-content";
import { EeatFactThumb } from "@/components/profile/EeatFactThumb";
import { Disclosure } from "@/components/ui/Disclosure";
import { animateOrder } from "@/lib/animate-style";
import { resolveEeatThumb } from "@/lib/lawyer-eeat-images-server";

type EeatFact = {
  term: string;
  description: string;
  meta?: string;
  href?: string;
  /** 링크 CTA 문구 (기본: 자세히 보기) */
  ctaLabel?: string;
  image?: EeatThumbImage;
};

type LawyerEeatProfileProps = {
  variant?: "full" | "compact";
};

function isExternalHref(href: string): boolean {
  return /^https?:\/\//i.test(href);
}

const EEAT_CARD_HOVER =
  "interactive-surface no-underline transition-all duration-[260ms] hover:-translate-y-1 hover:border-navy/20 hover:shadow-lg hover:shadow-navy/5";

function EeatFactCard({
  item,
  stacked,
}: {
  item: EeatFact;
  stacked: boolean;
}) {
  const clickable = Boolean(item.href);
  const hasTextCue = clickable && item.ctaLabel !== "";
  const thumb = resolveEeatThumb(item.image);
  const actionClass = hasTextCue ? "card-action card-action--cued" : "card-action";
  // 사진이 있는 카드는 사진을 카드 위쪽에 넓게(16:10) 보여 준다 — 작은 정사각 썸네일로는 위촉장·MOU·강의 장면을 알아보기 어렵다
  const shellClass = thumb
    ? `eeat-fact eeat-fact--media group flex h-full flex-col overflow-hidden rounded-xl border border-beige-dark bg-white ${
        clickable ? `${EEAT_CARD_HOVER} ${actionClass} card-action--media` : "card-static"
      }`
    : stacked
      ? `eeat-stacked-fact group flex h-full flex-col rounded-xl border border-beige-dark bg-white px-3.5 py-3.5 md:px-5 md:py-4 ${
          clickable ? `${EEAT_CARD_HOVER} ${actionClass}` : "card-static"
        }`
      : `eeat-fact group flex h-full items-start gap-3 rounded-xl border border-beige-dark bg-white px-3.5 py-3.5 md:gap-4 md:px-5 md:py-4 ${
          clickable ? `${EEAT_CARD_HOVER} ${actionClass}` : "card-static"
        }`;

  const titleClass = clickable
    ? "text-base font-semibold leading-snug text-navy group-hover:text-navy-light md:text-lg"
    : "text-base font-semibold leading-snug text-navy md:text-lg";

  const cta = clickable && item.ctaLabel !== "" ? (
    <span className="mt-3 inline-flex min-h-10 items-center text-sm font-medium text-navy-light group-hover:text-navy">
      {item.ctaLabel ?? "자세히 보기 →"}
    </span>
  ) : null;

  const inner = thumb ? (
    <>
      <EeatFactThumb image={thumb} layout="banner" />
      <div className="flex min-w-0 flex-1 flex-col px-3.5 py-3.5 md:px-5 md:py-4">
        <p className={titleClass}>{item.term}</p>
        {item.meta ? (
          <p className="mt-1 text-xs font-medium text-navy-light md:text-sm">
            {item.meta}
          </p>
        ) : null}
        <p className="mt-2 text-sm leading-relaxed text-navy/75 md:text-base">
          {item.description}
        </p>
        {cta}
      </div>
    </>
  ) : stacked ? (
    <>
      <p className={`w-full ${titleClass}`}>{item.term}</p>
      <div className="eeat-stacked-fact__body mt-2 flex min-h-0 flex-1 items-center gap-3 md:gap-4">
        <div className="min-w-0 flex-1">
          {item.meta ? (
            <p className="text-xs font-medium text-navy-light md:text-sm">
              {item.meta}
            </p>
          ) : null}
          <p
            className={
              item.meta
                ? "mt-2 text-sm leading-relaxed text-navy/75 md:text-base"
                : "text-sm leading-relaxed text-navy/75 md:text-base"
            }
          >
            {item.description}
          </p>
          {cta}
        </div>
        <EeatFactThumb image={resolveEeatThumb(item.image)} />
      </div>
    </>
  ) : (
    <>
      <div className="min-w-0 flex-1">
        <p className={titleClass}>{item.term}</p>
        {item.meta ? (
          <p className="mt-1 text-xs font-medium text-navy-light md:text-sm">
            {item.meta}
          </p>
        ) : null}
        <p className="mt-2 text-sm leading-relaxed text-navy/75 md:text-base">
          {item.description}
        </p>
        {cta}
      </div>
      <EeatFactThumb image={resolveEeatThumb(item.image)} />
    </>
  );

  if (item.href && isExternalHref(item.href)) {
    return (
      <a
        href={item.href}
        target="_blank"
        rel="noopener noreferrer"
        className={shellClass}
      >
        {inner}
        <span className="sr-only"> (새 창)</span>
      </a>
    );
  }

  if (item.href) {
    return (
      <Link href={item.href} className={shellClass}>
        {inner}
      </Link>
    );
  }

  return <div className={shellClass}>{inner}</div>;
}

function EeatFactGrid({ items, stacked }: { items: EeatFact[]; stacked: boolean }) {
  return (
    <ul
      className={
        stacked
          ? "eeat-stacked-fact-list profile-card-grid mt-4"
          : "eeat-fact-list profile-card-grid mt-4"
      }
    >
      {items.map((item) => (
        <li key={`${item.term}-${item.meta ?? ""}`} className="h-full">
          <EeatFactCard item={item} stacked={stacked} />
        </li>
      ))}
    </ul>
  );
}

/**
 * 카드 목록. limit을 넘는 카드는 "더 보기"에 접어 둔다 — 소개 페이지가 한 분야만으로 화면 여러 장을 차지하지 않게.
 * 접힌 카드도 HTML에 그대로 있다.
 */
function EeatProfileFactList({
  items,
  stacked,
  limit,
  moreLabel,
}: {
  items: EeatFact[];
  stacked: boolean;
  limit?: number;
  moreLabel?: string;
}) {
  if (!limit || items.length <= limit) {
    return <EeatFactGrid items={items} stacked={stacked} />;
  }
  const rest = items.slice(limit);
  return (
    <>
      <EeatFactGrid items={items.slice(0, limit)} stacked={stacked} />
      <Disclosure summary={moreLabel ?? "나머지 기록 보기"} count={rest.length} className="mt-4">
        <EeatFactGrid items={rest} stacked={stacked} />
      </Disclosure>
    </>
  );
}

function EeatSection({
  id,
  title,
  children,
  moreHref,
  showMore = false,
}: {
  id: string;
  title: string;
  children: ReactNode;
  moreHref?: string;
  showMore?: boolean;
}) {
  const headingId = `${id}-heading`;
  const more = Boolean(showMore && moreHref);

  return (
    <section
      id={id}
      className="section-anchor scroll-mt-[calc(var(--header-height)+1rem)]"
      aria-labelledby={headingId}
    >
      <div className="eeat-section-head">
        <h3 id={headingId} className="eeat-section-title">
          {title}
        </h3>
        {more ? (
          <Link
            href={moreHref!}
            className="eeat-section-more"
            aria-label={`${title} 더보기`}
          >
            <span className="eeat-section-more__label">더보기</span>
            <span className="eeat-section-more__chevron" aria-hidden="true">
              ›
            </span>
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function sliceItems<T>(items: T[], compact: boolean, limit = 2): T[] {
  return compact ? items.slice(0, limit) : items;
}

function hasMoreItems(total: number, compact: boolean, limit = 2): boolean {
  return compact && total > limit;
}

export function LawyerEeatProfile({ variant = "full" }: LawyerEeatProfileProps) {
  if (variant === "compact") return <LawyerEeatCompact />;
  const compact = false as boolean;
  const pressArticles = getAllPressArticles();
  const naverBlog = getNaverBlogUrl();

  const pressFromArticles: EeatFact[] = pressArticles.map((article) => ({
    term: article.title,
    meta: [
      article.source,
      article.publishedAtDisplay,
      article.topic,
    ]
      .filter(Boolean)
      .join(" · "),
    description: article.seoDescription ?? article.paragraphs[0] ?? "",
    href: getPressArticleHref(article.slug),
    ctaLabel: "기사 보기 →",
    image: {
      src: article.image.src,
      alt: article.image.alt,
    },
  }));

  const pressExtras: EeatFact[] = [
    {
      term: "법률 칼럼·실무 사례",
      meta: "다옴법무사사무소 네이버 블로그",
      description: "상속·부동산·법인·회생 관련 법률 정보와 실무 사례를 게시합니다.",
      href: "/blog",
      ctaLabel: "블로그 보기 →",
      image: eeatPressExtraThumbs["법률 칼럼·실무 사례"],
    },
    {
      term: "네이버 블로그",
      meta: "안윤정 법무사",
      description: "부산 지역 법률 실무와 생활 법률 정보를 정기적으로 기고합니다.",
      href: naverBlog,
      ctaLabel: "네이버 블로그 보기 →",
      image: eeatPressExtraThumbs["네이버 블로그"],
    },
  ];

  // 메인(compact)에서는 등록된 언론 기사 전체를 노출하고, 소개 페이지에서는 기고까지 포함
  const pressItems: EeatFact[] = compact
    ? pressFromArticles
    : [...pressFromArticles, ...pressExtras];

  return (
    <section
      id="lawyer-eeat"
      className={
        compact
          ? "section-anchor scroll-mt-[calc(var(--header-height)+1rem)] w-full border-t border-beige-dark bg-cream/40 py-14 md:py-20"
          : "section-anchor scroll-mt-[calc(var(--header-height)+1rem)]"
      }
      aria-labelledby="lawyer-eeat-heading"
      itemScope
      itemType="https://schema.org/Person"
    >
      <meta itemProp="name" content={lawyerProfileMeta.name} />
      <meta itemProp="jobTitle" content={lawyerProfileMeta.jobTitle} />
      <meta itemProp="worksFor" content={lawyerProfileMeta.organization} />
      <link itemProp="url" href={lawyerProfileMeta.canonicalUrl} />

      <ProfileFrame compact={compact}>
        <div className={compact ? "flex flex-col gap-4" : undefined}>
          <div>
            <p className={compact ? "home-section-label text-navy-light" : "about-kicker"}>
              {compact ? "Expert Profile" : "검증 기록"}
            </p>
            <h2 id="lawyer-eeat-heading" className={compact ? "mt-2 text-2xl font-bold text-navy md:text-3xl" : "section-heading"}>
              {compact ? `대표 ${lawyerProfileMeta.fullTitle}` : "출처가 확인된 이력"}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-navy/75 md:text-base">
              {compact
                ? `${lawyerProfileMeta.organization} 대표로 ${lawyerProfileMeta.officeArea}에서 법무사 업무를 수행합니다. 어떤 사람이 내 일을 맡는지 궁금하실 분들을 위해 자격·수상·위촉 이력을 아래에 모았습니다. 전체 이력은 프로필에서 이어집니다.`
                : `${lawyerProfileMeta.organization} 대표로 ${lawyerProfileMeta.officeArea}에서 법무사 업무를 수행합니다. 실무경력, 자격, 수상, 위원 위촉, 강의, 언론을 출처가 확인된 기록만 모았습니다. 날짜별 위원회·강의 표는 바로 아래에서 이어집니다.`}
            </p>
            {compact ? (
              <p className="mt-2 text-xs font-medium text-navy/70">
                프로필·안내 최종 확인: {homeReviewedOn}
              </p>
            ) : (
              <nav aria-label="기록 분야 바로가기" className="eeat-jumps">
                {[
                  { id: "experience", label: "실무경력", count: lawyerExperience.length },
                  { id: "qualifications", label: "자격", count: getLawyerQualifications().length },
                  { id: "awards", label: "수상", count: getLawyerAwards().length },
                  { id: "appointments", label: "위원 위촉", count: getLawyerAppointments().length },
                  { id: "lectures", label: "강의", count: lawyerLectures.length },
                  { id: "press", label: "언론·기고", count: pressItems.length },
                ].map((jump) => (
                  <a key={jump.id} href={`#${jump.id}`} className="eeat-jump">
                    {jump.label}
                    <span className="eeat-jump__count">{jump.count}</span>
                  </a>
                ))}
              </nav>
            )}
          </div>
          {compact ? (
            <Link href="/about" className="btn-secondary shrink-0">
              전체 프로필 보기
            </Link>
          ) : null}
        </div>

        <div className={`space-y-8 ${compact ? "mt-10" : "mt-8"}`}>
          {compact ? (
            <>
              <EeatSection
                id="credentials"
                title="자격사항"
                moreHref="/about#credentials"
                showMore
              >
                <EeatProfileFactList
                  stacked={false}
                  items={sliceItems(getLawyerQualifications(), compact, 2).map(
                    (item) => ({
                      term: item.name,
                      meta: [item.year, item.category]
                        .filter(Boolean)
                        .join(" · "),
                      description: item.detail ?? item.name,
                      href: "/about#credentials",
                      ctaLabel: "",
                    }),
                  )}
                />
              </EeatSection>
              <EeatSection
                id="awards"
                title="수상"
                moreHref="/about#awards"
                showMore
              >
                <EeatProfileFactList
                  stacked={false}
                  items={sliceItems(getLawyerAwards(), compact).map((item) => ({
                    term: item.name,
                    meta: [item.year, item.category].filter(Boolean).join(" · "),
                    description: item.detail ?? "",
                    image: eeatAwardThumbs[item.name],
                    href: "/about#awards",
                    ctaLabel: "",
                  }))}
                />
              </EeatSection>
              <EeatSection
                id="appointments"
                title="위원 위촉"
                moreHref="/about#appointments"
                showMore
              >
                <EeatProfileFactList
                  stacked={false}
                  items={sliceItems(getLawyerAppointments(), compact, 2).map(
                    (item) => ({
                      term: item.title,
                      meta: [item.organization, item.period]
                        .filter(Boolean)
                        .join(" · "),
                      description: item.summary,
                      image: eeatAppointmentThumbs[item.title],
                      href: "/about#appointments",
                      ctaLabel: "",
                    }),
                  )}
                />
              </EeatSection>
              <EeatSection id="practice-areas" title="주요 업무">
                <ul className="mt-4 flex flex-wrap gap-2">
                  {lawyerProfileMeta.practiceAreas.map((area) => (
                    <li
                      key={area}
                      className="rounded-full bg-beige px-3 py-1.5 text-sm font-medium text-navy"
                    >
                      {area}
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-sm leading-relaxed text-navy/70">
                  방송·신문 인터뷰와 강의 현장 사진은 프로필과 언론 페이지에서 보실 수 있습니다.
                </p>
              </EeatSection>
            </>
          ) : (
            <>
          <EeatSection
            id="experience"
            title="실무경력"
            moreHref="/about#experience"
            showMore={hasMoreItems(lawyerExperience.length, compact)}
          >
            <EeatProfileFactList
              stacked={!compact}
              limit={3}
              moreLabel="실무경력 더 보기"
              items={sliceItems(lawyerExperience, compact).map((item) => ({
                term: item.title,
                meta: item.period,
                description: item.description,
                image: eeatExperienceThumbs[item.title],
              }))}
            />
          </EeatSection>

          {/* 다른 페이지의 /about#qualifications 링크가 이 자리로 온다 */}
          <div id="qualifications" className="section-anchor scroll-mt-[calc(var(--header-height)+1rem)]">
          <EeatSection
            id="credentials"
            title="자격사항"
            moreHref="/about#credentials"
            showMore={hasMoreItems(getLawyerQualifications().length, compact, 6)}
          >
            <EeatProfileFactList
              stacked={false}
              items={sliceItems(getLawyerQualifications(), compact, 6).map(
                (item) => ({
                  term: item.name,
                  meta: [item.year, item.category].filter(Boolean).join(" · "),
                  description: item.detail ?? item.name,
                }),
              )}
            />
          </EeatSection>
          </div>

          <EeatSection
            id="awards"
            title="수상내역"
            moreHref="/about#awards"
            showMore={hasMoreItems(getLawyerAwards().length, compact)}
          >
            <EeatProfileFactList
              stacked={false}
              items={sliceItems(getLawyerAwards(), compact).map((item) => ({
                term: item.name,
                meta: [item.year, item.category].filter(Boolean).join(" · "),
                description: item.detail ?? "",
                image: eeatAwardThumbs[item.name],
              }))}
            />
          </EeatSection>

          <EeatSection
            id="appointments"
            title="위원 위촉"
            moreHref="/about#appointments"
            showMore={hasMoreItems(getLawyerAppointments().length, compact)}
          >
            <EeatProfileFactList
              stacked={!compact}
              limit={3}
              moreLabel="위원 위촉 기록 더 보기"
              items={sliceItems(getLawyerAppointments(), compact).map((item) => ({
                term: item.title,
                meta: [item.organization, item.period].filter(Boolean).join(" · "),
                description: item.summary,
                image: eeatAppointmentThumbs[item.title],
              }))}
            />
          </EeatSection>

          <EeatSection
            id="lectures"
            title="강의활동"
            moreHref="/강의이력"
            showMore={hasMoreItems(lawyerLectures.length, compact)}
          >
            <EeatProfileFactList
              stacked={!compact}
              limit={3}
              moreLabel="강의 기관 더 보기"
              items={sliceItems(lawyerLectures, compact).map((item) => ({
                term: item.venue,
                meta: [item.topic, item.period, item.audience && `대상: ${item.audience}`]
                  .filter(Boolean)
                  .join(" · "),
                description: item.summary,
                href:
                  getBestLectureHistoryHrefForInstitution(item.venue) ??
                  "/강의이력",
                ctaLabel: "",
                image: eeatLectureThumbs[item.venue],
              }))}
            />
          </EeatSection>

          <EeatSection
            id="press"
            title="언론 및 기고"
            moreHref="/media#press"
            showMore={false}
          >
            <EeatProfileFactList
              stacked={!compact}
              limit={3}
              moreLabel="언론·기고 더 보기"
              items={pressItems}
            />
          </EeatSection>

            </>
          )}
        </div>
      </ProfileFrame>
    </section>
  );
}

function ProfileFrame({
  compact,
  children,
}: {
  compact: boolean;
  children: ReactNode;
}) {
  if (compact) return <Container>{children}</Container>;
  return <div>{children}</div>;
}

/**
 * 홈 '대표 안윤정 법무사' — 자격·수상·위원 위촉을 한 화면 3열로 압축(2026-12-20, 예전 1,666px → 한 화면).
 * 목록은 설명용 베이지 상자, 누르는 곳은 머리의 '더보기'와 표창 카드뿐이다(card-click-distinction).
 */
function LawyerEeatCompact() {
  const qualifications = getLawyerQualifications().filter((item) => item.category !== "학력·교육");
  const awards = getLawyerAwards();
  const appointments = getLawyerAppointments();

  return (
    <section
      id="lawyer-eeat"
      className="home-eeat section-anchor scroll-mt-[calc(var(--header-height)+1rem)] w-full border-t border-beige-dark bg-cream/40 py-12 md:py-16 lg:py-8"
      aria-labelledby="lawyer-eeat-heading"
      itemScope
      itemType="https://schema.org/Person"
    >
      <meta itemProp="name" content={lawyerProfileMeta.name} />
      <meta itemProp="jobTitle" content={lawyerProfileMeta.jobTitle} />
      <meta itemProp="worksFor" content={lawyerProfileMeta.organization} />
      <link itemProp="url" href={lawyerProfileMeta.canonicalUrl} />
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-3xl" data-animate>
            <p className="home-head__label">Expert Profile</p>
            <h2 id="lawyer-eeat-heading" className="home-head__title">
              대표 {lawyerProfileMeta.fullTitle}
            </h2>
            <p className="home-head__desc">
              {lawyerProfileMeta.organization} 대표로 {lawyerProfileMeta.officeArea}에서 법무사 업무를 수행합니다. 어떤 사람이 내
              일을 맡는지 궁금하실 분들을 위해 자격·수상·위촉 이력을 모았습니다.
            </p>
            <p className="mt-1.5 text-xs font-medium text-navy/70">프로필·안내 최종 확인: {homeReviewedOn}</p>
          </div>
          <Link href="/about" className="btn-secondary shrink-0" data-animate>
            전체 프로필 보기
          </Link>
        </div>

        <div className="m-swipe mt-6 grid gap-4 lg:grid-cols-12 lg:gap-5">
          <section
            id="credentials"
            aria-labelledby="credentials-heading"
            className="home-eeat__panel lg:col-span-4"
            data-animate
            style={animateOrder(1)}
          >
            <div className="home-eeat__head">
              <h3 id="credentials-heading">자격사항</h3>
              <Link href="/about#credentials" aria-label="자격사항 더보기">
                더보기 ›
              </Link>
            </div>
            <ul className="home-eeat__rows">
              {qualifications.map((item) => (
                <li key={item.name}>
                  <span className="home-eeat__row-title">{item.name}</span>
                  <span className="home-eeat__row-meta">{[item.year, item.category].filter(Boolean).join(" · ")}</span>
                  {item.detail ? <span className="home-eeat__row-detail">{item.detail}</span> : null}
                </li>
              ))}
            </ul>
          </section>

          <section
            id="awards"
            aria-labelledby="awards-heading"
            className="lg:col-span-3"
            data-animate
            style={animateOrder(2)}
          >
            <h3 id="awards-heading" className="sr-only">
              수상
            </h3>
            {awards.slice(0, 1).map((item) => (
              <Link
                key={item.name}
                href="/about#awards"
                className="home-eeat__award spotlight group card-action card-action--media flex h-full flex-col overflow-hidden no-underline"
              >
                <EeatFactThumb image={resolveEeatThumb(eeatAwardThumbs[item.name])} layout="banner" />
                <div className="flex flex-1 flex-col px-4 py-3.5">
                  <span className="text-xs font-bold text-navy-light">수상 · {item.year}</span>
                  <span className="mt-1 text-base font-bold leading-snug text-navy">{item.name}</span>
                  <span className="mt-1 text-sm leading-relaxed text-navy/70">{item.detail}</span>
                </div>
              </Link>
            ))}
          </section>

          <section
            id="appointments"
            aria-labelledby="appointments-heading"
            className="home-eeat__panel lg:col-span-5"
            data-animate
            style={animateOrder(3)}
          >
            <div className="home-eeat__head">
              <h3 id="appointments-heading">위원 위촉 {appointments.length}건</h3>
              <Link href="/about#appointments" aria-label="위원 위촉 더보기">
                더보기 ›
              </Link>
            </div>
            <ul className="home-eeat__rows">
              {appointments.map((item) => (
                <li key={item.title}>
                  <span className="home-eeat__row-title">{item.title}</span>
                  <span className="home-eeat__row-meta">{[item.organization, item.period].filter(Boolean).join(" · ")}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section
          id="practice-areas"
          aria-labelledby="practice-areas-heading"
          className="mt-5 flex flex-wrap items-center gap-2"
          data-animate
          style={animateOrder(4)}
        >
          <h3 id="practice-areas-heading" className="mr-1 text-sm font-bold text-navy">
            주요 업무
          </h3>
          {lawyerProfileMeta.practiceAreas.map((area) => (
            <span key={area} className="rounded-full bg-beige px-3 py-1.5 text-sm font-medium text-navy">
              {area}
            </span>
          ))}
        </section>
      </Container>
    </section>
  );
}
