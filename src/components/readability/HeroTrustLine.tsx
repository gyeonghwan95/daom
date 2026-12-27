import { officeHours } from "@/lib/office-location";
import {
  REVIEW_AVG_RATING,
  REVIEW_PAGE_URL,
  REVIEW_TOTAL,
} from "@/lib/naver-place-reviews/static-quotes";
import { CREDENTIAL_CARD_ID } from "@/components/trust/CredentialCard";

/**
 * 도입 문단 아래 신뢰 띠 — 실제 값만 보여 준다(후기 평점·건수는 빌드 시점 네이버 플레이스 값).
 * 모바일은 후기·사무소·표창을 한두 줄로, PC는 직접 진행·상담 시간까지 한 줄에 늘어놓는다.
 * 끝의 "자격 확인"은 자격·소속·사업자 정보 카드(CredentialCard, popover)를 연다. 카드는 SiteChromeAfterMain이 페이지 맨 끝에 한 번 그린다 —
 * 여기에 두면 1,003쪽에서 같은 글 400자가 H1과 답변 문단 사이에 끼었다(2026-12-27).
 */
export function HeroTrustLine() {
  const rating = REVIEW_AVG_RATING > 0 ? REVIEW_AVG_RATING.toFixed(1) : null;
  return (
    <p className="hero-trust-line">
      {REVIEW_TOTAL > 0 ? (
        <a
          href={REVIEW_PAGE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="hero-trust-line__reviews"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden className="h-3.5 w-3.5 text-[#c9a86a]">
            <path d="M10 1.8l2.5 5.1 5.6.8-4.1 4 1 5.6L10 14.6l-5 2.7 1-5.6-4.1-4 5.6-.8L10 1.8z" />
          </svg>
          네이버 방문자 후기
          {rating ? (
            <span className="hero-trust-line__score">{` ${rating}(${REVIEW_TOTAL}건)`}</span>
          ) : null}
          <span className="sr-only"> (새 창)</span>
        </a>
      ) : null}
      <span>해운대 센텀 사무소</span>
      <span>대한법무사협회장 표창</span>
      <span className="hidden lg:inline">대표 법무사가 직접 진행</span>
      <span className="hidden sm:inline">{officeHours.weekday} 상담</span>
      <button
        type="button"
        className="hero-trust-line__verify"
        popoverTarget={CREDENTIAL_CARD_ID}
        aria-haspopup="dialog"
      >
        <svg viewBox="0 0 16 16" aria-hidden>
          <path d="M8 1.6 2.6 4v3.6c0 3.3 2.3 6 5.4 6.8 3.1-.8 5.4-3.5 5.4-6.8V4L8 1.6Z" />
          <path d="m5.6 8 1.7 1.7 3.2-3.3" />
        </svg>
        자격 확인
      </button>
    </p>
  );
}
