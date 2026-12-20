import { AvailabilityPhoneLink } from "@/components/consultation/AvailabilityPhoneLink";
import { getContactInfo } from "@/lib/contact";
import Link from "next/link";
import { CostInquiryNote } from "@/components/cta/CostInquiryNote";
import { NaverSmartPlaceCta } from "@/components/cta/NaverSmartPlaceCta";
import type { TrustItem } from "@/lib/b2b/types";

type B2BHeroProps = {
  eyebrow: string;
  h1: string;
  intro: string;
  primaryCta: { href: string; label: string };
  secondaryCta: { href: string; label: string };
  audienceLabels?: string[];
  trustItems?: TrustItem[];
  hideInquiryBadge?: boolean;
};

export function B2BHero({
  eyebrow,
  h1,
  intro,
  primaryCta,
  secondaryCta,
  audienceLabels = [],
  trustItems = [],
  hideInquiryBadge = false,
}: B2BHeroProps) {
  const { kakao } = getContactInfo();
  return (
    <header className="b2b-hero space-y-5 border-b border-beige-dark pb-8 md:space-y-6 md:pb-10">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-navy/70 md:text-sm">
        <span className="mr-2 rounded bg-navy/10 px-1.5 py-0.5 normal-case tracking-normal text-navy/80">
          법무사 업무 협업 안내
        </span>
        {eyebrow}
      </p>
      <p className="max-w-3xl text-xs leading-relaxed text-navy/70 md:text-sm" role="note">
        이 페이지는 법무사·법무법인·변호사사무실·중개사·건설·기업 담당자를 위한 <strong className="font-semibold">협업 안내</strong>입니다.
        협업 범위는 등기와 법원 제출 서류의 작성·접수이며, 소송대리와 법률자문은 포함하지 않습니다.
        개인 의뢰인의 상속·등기 상담은{" "}
        <Link href="/contact/inquiry" className="font-semibold text-navy underline underline-offset-2">
          일반 상담 문의
        </Link>
        로 남겨 주세요.
      </p>
      <h1 className="page-title max-w-4xl">{h1}</h1>
      <p className="body-text max-w-3xl text-[0.9375rem] leading-relaxed text-navy/80 md:text-base">
        {intro}
      </p>
      <CostInquiryNote variant="intro" />
      <div className="flex flex-wrap gap-3">
        <Link
          href={primaryCta.href}
          className="btn-primary inline-flex min-h-12 items-center px-6"
        >
          {!hideInquiryBadge && !primaryCta.href.startsWith("#") ? (
            <span className="mr-2 rounded bg-white/20 px-1.5 py-0.5 text-xs font-semibold tracking-wide">
              협업 문의
            </span>
          ) : null}
          {primaryCta.label}
        </Link>
        {secondaryCta.href.startsWith("tel:") ? (
          <AvailabilityPhoneLink
            href={secondaryCta.href}
            className="btn-secondary inline-flex min-h-12 items-center px-6"
            fallback={
              kakao ? (
                <a
                  href={kakao}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary inline-flex min-h-12 items-center px-6"
                >
                  카카오톡 상담<span className="sr-only"> (새 창)</span>
                </a>
              ) : null
            }
          >
            {secondaryCta.label}
          </AvailabilityPhoneLink>
        ) : (
          <Link
            href={secondaryCta.href}
            className="btn-secondary inline-flex min-h-12 items-center px-6"
          >
            {secondaryCta.label}
          </Link>
        )}
        <NaverSmartPlaceCta
          variant="reservation"
          placement="page_hero"
          tone="brand"
          size="lg"
          label="네이버예약"
          className="!rounded-lg px-6 print:hidden"
        />
      </div>
      {audienceLabels.length > 0 ? (
        <ul className="flex flex-wrap gap-2" aria-label="대상 유형">
          {audienceLabels.map((label) => (
            <li
              key={label}
              className="rounded-md border border-beige-dark bg-beige/40 px-2.5 py-1 text-xs text-navy/75 md:text-sm"
            >
              {label}
            </li>
          ))}
        </ul>
      ) : null}
      {trustItems.length > 0 ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {trustItems.map((item) => (
            <li key={item.label}>
              {item.href ? (
                <Link
                  href={item.href}
                  className="card-action flex h-full flex-col rounded-lg px-3 py-3 no-underline"
                >
                  <span className="text-sm font-semibold text-navy">{item.label}</span>
                  <span className="mt-1 text-xs leading-relaxed text-navy/70">
                    {item.detail}
                  </span>
                </Link>
              ) : (
                <div className="card-static h-full rounded-lg px-3 py-3">
                  <p className="text-sm font-semibold text-navy">{item.label}</p>
                  <p className="mt-1 text-xs leading-relaxed text-navy/70">
                    {item.detail}
                  </p>
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : null}
    </header>
  );
}
