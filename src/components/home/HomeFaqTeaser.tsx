import Link from "next/link";
import { Container } from "@/components/layout/Container";
import { HomeSectionActionLink } from "@/components/home/HomeSectionActionLink";
import { homeFaqIntro, homeFaqs } from "@/lib/home-content";
import { ResourceCard } from "@/components/resources/ResourceHubView";
import { getResourceGuide } from "@/data/resources/guides";
import { Disclosure } from "@/components/ui/Disclosure";
import { animateOrder } from "@/lib/animate-style";

const HOME_FAQ_VISIBLE = 4;

/** 의뢰 전 준비자료 중 대표 3개(상속·법인·부동산). 파일·내용은 /resources 원본 그대로 */
const FEATURED_RESOURCE_SLUGS = ["inheritance-family", "company-change", "property-closing"] as const;

const HOME_FAQ_LINKS: Record<string, { href: string; label: string }[]> = {
  "부산 법무사는 어떤 일을 하나요?": [
    { href: "/services", label: "업무안내" },
    { href: "/부산법무사", label: "부산 법무사 업무 안내" },
  ],
  "부산에서 부모님이 돌아가셨을 때, 상속 법무사에게 무엇부터 맡기나요?": [
    { href: "/부산상속법무사", label: "부산 상속 법무사 안내" },
    { href: "/부산상속포기", label: "부산 상속포기" },
  ],
  "법원·시청 무료 법률상담과 법무사 사무소 상담은 무엇이 다른가요?": [
    { href: "/#busan-guide", label: "부산 상담 창구 안내" },
  ],
  "해운대 센텀에 있는데 부산 다른 구 사건도 맡길 수 있나요?": [
    { href: "/busan-legal-map", label: "부산 법률지도" },
    { href: "/등기관할과사무소위치", label: "등기 관할과 사무소 위치" },
  ],
  "법무사와 변호사는 어떻게 다른가요?": [
    { href: "/services", label: "업무안내" },
  ],
  "부산에서 법무사 무료 상담은 어디서 받을 수 있나요?": [
    { href: "/#busan-guide", label: "부산 상담 창구 안내" },
  ],
  "부산 법무사 상담은 어떤 절차로 진행되나요?": [
    { href: "/contact", label: "상담 문의" },
    { href: "/location", label: "오시는 길" },
  ],
  "부산 법무사 상담 때 준비할 서류는 무엇인가요?": [
    { href: "/부산법무사서류준비", label: "서류 준비 안내" },
    { href: "/resources", label: "의뢰 전 준비자료" },
  ],
};

function HomeFaqItem({ faq }: { faq: (typeof homeFaqs)[number] }) {
  const links = HOME_FAQ_LINKS[faq.question] ?? [];
  return (
    <details className="home-faq-teaser__item group">
      <summary className="block cursor-pointer list-none py-4 font-semibold text-navy marker:content-none lg:py-3.5 [&::-webkit-details-marker]:hidden">
        <span className="flex items-start justify-between gap-3">
          <span>{faq.question}</span>
          <span
            className="mt-0.5 shrink-0 text-navy/70 transition-transform duration-[260ms] ease-[cubic-bezier(0.2,0.8,0.2,1)] group-open:rotate-180"
            aria-hidden
          >
            ▾
          </span>
        </span>
      </summary>
      <p className="-mt-2 text-sm leading-relaxed text-navy/70 md:text-base">{faq.answer}</p>
      {links.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-2 pb-4">
          {links.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="interactive-surface inline-flex min-h-10 items-center rounded-full border border-beige-dark bg-white px-3 py-1.5 text-sm font-medium text-navy hover:bg-beige/50"
              >
                {link.label} →
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="pb-4" />
      )}
    </details>
  );
}

/**
 * 홈 FAQ + 의뢰 전 준비자료 — 상담 전에 보는 두 가지를 한 화면에 둔다(2026-12-20, 예전 두 화면).
 * FAQ는 motion 없이 정적 HTML + details로 크롤·접근성 정렬.
 * FAQPage JSON-LD와 동일 Q&A를 유지합니다.
 */
export function HomeFaqTeaser() {
  const preview = homeFaqs;
  const guides = FEATURED_RESOURCE_SLUGS.map((slug) => getResourceGuide(slug)).filter(
    (g): g is NonNullable<typeof g> => Boolean(g),
  );

  return (
    <section className="home-faq home-trust w-full py-12 md:py-16 lg:py-8">
      <Container>
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-7" data-animate>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="text-2xl font-bold tracking-tight text-navy md:text-3xl">
            {homeFaqIntro.title}
          </h2>
          <HomeSectionActionLink href="/faq" label="FAQ 전체 보기" />
        </div>

        {/* 위아래 여백을 details가 아니라 summary에 둬서 질문 줄 전체(약 72px)가 눌리게 한다(예전엔 글자 32px만) */}
        <div className="mt-4 divide-y divide-beige-dark border-y border-beige-dark">
          {preview.slice(0, HOME_FAQ_VISIBLE).map((faq) => (
            <HomeFaqItem key={faq.question} faq={faq} />
          ))}
        </div>
        {preview.length > HOME_FAQ_VISIBLE ? (
          <Disclosure
            summary="나머지 질문 보기"
            count={preview.length - HOME_FAQ_VISIBLE}
            className="mt-3"
          >
            <div className="divide-y divide-beige-dark border-y border-beige-dark">
              {preview.slice(HOME_FAQ_VISIBLE).map((faq) => (
                <HomeFaqItem key={faq.question} faq={faq} />
              ))}
            </div>
          </Disclosure>
        ) : null}
        </div>

        <div className="lg:col-span-5">
          <div className="flex items-end justify-between gap-3" data-animate style={animateOrder(1)}>
            <div>
              <p className="home-head__label">Resources</p>
              <h2 className="mt-1 text-xl font-bold text-navy md:text-2xl">맡기기 전에 함께 정리해 보세요</h2>
            </div>
            <HomeSectionActionLink href="/resources" label="자료실 전체 보기" />
          </div>
          <p className="mt-2 text-sm leading-relaxed text-navy/70" data-animate style={animateOrder(1)}>
            가족이나 회사 담당자와 같이 볼 수 있는 의뢰 전 준비자료입니다. 빈 정리표와 PNG·PDF로 바로 나눌 수 있습니다.
          </p>
          <ul className="m-swipe mt-4 grid gap-3">
            {guides.map((g, index) => (
              <li key={g.slug} data-animate style={animateOrder(index + 2)}>
                <ResourceCard guide={g} />
              </li>
            ))}
          </ul>
        </div>
        </div>
      </Container>
    </section>
  );
}
