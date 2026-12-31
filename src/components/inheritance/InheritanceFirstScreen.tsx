import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { AvailabilityPhoneLink } from "@/components/consultation/AvailabilityPhoneLink";
import { ConsultEmpathyLead } from "@/components/consultation/ConsultEmpathyLead";
import { InquiryStartButton } from "@/components/consultation/InquiryStartButton";
import { PageAsk } from "@/components/readability/PageAsk";
import { ProseParagraphs } from "@/components/readability/ProseParagraphs";
import { CREDENTIAL_CARD_ID } from "@/components/trust/CredentialCard";
import { getContactInfo, getPhoneHref } from "@/lib/contact";
import { encodePublicSrc } from "@/lib/encode-public-src";
import { FIRST_SCREEN_CHOICES, splitHeadline } from "@/lib/inheritance/first-screen";
import { REVIEW_AVG_RATING, REVIEW_PAGE_URL, REVIEW_TOTAL } from "@/lib/naver-place-reviews/static-quotes";
import { officeHours } from "@/lib/office-location";
import { sitePortrait } from "@/lib/site-images-core";

type InheritanceFirstScreenProps = {
  h1: string;
  /** 제목 바로 아래 한 문장 — 누가 무엇을 맡는지 */
  answer: string;
  pageSlug: string;
  /** 담당자 카드 아래 선택지(상황별 바로가기 또는 실제 서류) */
  choices: ReactNode;
  /** 페이지 대표 사진(PageLeadThumbnail) */
  photo: ReactNode;
  /** 사진 뒤에 이어지는 도입 문단 */
  rest: string[];
};

/**
 * 상속 담당 두 쪽의 첫 화면(2026-12-31): 제목 → 한 문장 답 → 담당 법무사·후기·연락 → 선택지 → 사진 → 나머지 도입.
 * 휴대폰(390×844)에서 스크롤하지 않아도 누가 맡는지, 후기, 연락 방법, 다음에 볼 안내가 모두 보이게 한다.
 * HTML 순서도 화면과 같다. 다른 페이지의 히어로(PageHeroBase)는 건드리지 않는다.
 */
export function InheritanceFirstScreen({ h1, answer, pageSlug, choices, photo, rest }: InheritanceFirstScreenProps) {
  const [who, what] = splitHeadline(h1);
  return (
    <header className="readability-hero first-screen">
      <h1 className="page-title first-screen__title">
        <span className="first-screen__who">{who}</span>
        {what ? (
          <>
            {" "}
            <span className="first-screen__what">{what}</span>
          </>
        ) : null}
      </h1>
      <ProseParagraphs paragraphs={[answer]} className="first-screen__answer" />
      <LawyerCard pageSlug={pageSlug} />
      {choices}
      <div className="first-screen__photo">{photo}</div>
      <ProseParagraphs paragraphs={rest} />
      <div className="page-ask-slot lg:hidden">
        <PageAsk variant="inline" />
      </div>
      <ConsultEmpathyLead />
    </header>
  );
}

function LawyerCard({ pageSlug }: { pageSlug: string }) {
  const { phone } = getContactInfo();
  const phoneBody = (
    <>
      <span className="first-screen__phone-number">{phone}</span>
      <span className="first-screen__phone-hours">{officeHours.weekday}</span>
    </>
  );
  return (
    <div className="first-screen__card">
      <Link href="/about" className="first-screen__face no-underline" aria-label="안윤정 법무사 소개">
        <Image
          src={encodePublicSrc(sitePortrait.src)}
          alt="다옴법무사사무소 안윤정 법무사"
          fill
          sizes="10rem"
          loading="eager"
          decoding="sync"
          className="object-cover object-top"
        />
      </Link>
      <div className="first-screen__info">
        <p className="first-screen__name">
          <strong>안윤정 법무사</strong>
          <button
            type="button"
            className="first-screen__verify"
            popoverTarget={CREDENTIAL_CARD_ID}
            aria-haspopup="dialog"
          >
            자격 확인
          </button>
        </p>
        {REVIEW_TOTAL > 0 ? (
          <a href={REVIEW_PAGE_URL} target="_blank" rel="noopener noreferrer" className="first-screen__reviews">
            <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden>
              <path d="M10 1.8l2.5 5.1 5.6.8-4.1 4 1 5.6L10 14.6l-5 2.7 1-5.6-4.1-4 5.6-.8L10 1.8z" />
            </svg>
            {`네이버 방문자 후기 ${REVIEW_AVG_RATING.toFixed(1)}(${REVIEW_TOTAL}건)`}
            <span className="sr-only"> (새 창)</span>
          </a>
        ) : null}
        <p className="first-screen__proof">해운대 센텀 사무소 · 대한법무사협회장 표창</p>
      </div>
      <div className="first-screen__contact">
        <InquiryStartButton source="landing" pageSlug={pageSlug} className="first-screen__inquiry">
          비용·절차 문의
        </InquiryStartButton>
        {/* 상담 시간에만 전화가 걸리는 링크로 바뀐다. 크기는 같아 아래 내용이 밀리지 않는다 */}
        <AvailabilityPhoneLink
          href={getPhoneHref(phone)}
          className="first-screen__phone no-underline"
          fallback={<span className="first-screen__phone first-screen__phone--closed">{phoneBody}</span>}
        >
          {phoneBody}
        </AvailabilityPhoneLink>
      </div>
    </div>
  );
}

/** /부산상속법무사 — 지금 상황을 고르면 맡은 안내로 바로 간다 */
export function InheritanceSituationChoices() {
  return (
    <nav aria-label="지금 상황 고르기" className="first-screen__choices">
      <ul>
        {FIRST_SCREEN_CHOICES.map((choice) => (
          <li key={choice.href}>
            <Link href={choice.href} className="first-screen__choice no-underline">
              <span className="first-screen__choice-title">{choice.title}</span>
              <span className="first-screen__choice-hint">{choice.hint}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export type FirstScreenDocument = { src: string; label: string; width: number; height: number };

/** /부산상속전문법무사 — 실제로 작성하고 받은 서류 네 장. 누르면 아래 설명이 붙은 큰 사진으로 간다 */
export function InheritanceDocumentStrip({ items }: { items: readonly FirstScreenDocument[] }) {
  return (
    <nav aria-label="직접 작성하고 받은 상속 서류" className="first-screen__docs">
      <p className="first-screen__docs-title">직접 작성하고 받은 상속 서류</p>
      <ul>
        {items.map((item, index) => (
          <li key={item.src}>
            <a href={`#evidence-${index + 1}`} className="first-screen__doc no-underline">
              <span className="first-screen__doc-photo">
                {/* 큰 사진(EvidenceFigure)에 자세한 설명이 있어 여기서는 이름만 읽힌다 */}
                <Image
                  src={encodePublicSrc(item.src)}
                  alt=""
                  width={item.width}
                  height={item.height}
                  sizes="(max-width: 47.99rem) 24vw, 11rem"
                  loading="eager"
                  decoding="sync"
                />
              </span>
              <span className="first-screen__doc-label">{item.label}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
