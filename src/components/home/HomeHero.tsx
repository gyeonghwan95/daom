import { InquiryStartButton } from "@/components/consultation/InquiryStartButton";
import { FormIcon } from "@/components/consultation/ConsultationIcons";
import { HeroActivityPulse } from "@/components/home/HeroActivityPulse";
import { HeroActivityStrip } from "@/components/home/HeroActivityStrip";
import { HeroChannelLinks } from "@/components/home/HeroChannelLinks";
import { HeroSceneVideo } from "@/components/home/HeroSceneVideo";
import { HeroSituationPicker } from "@/components/home/HeroSituationPicker";
import { getContactInfo, getPhoneHref } from "@/lib/contact";
import { homeHero } from "@/lib/home-content";
import { HERO_SCENE_CLIPS } from "@/lib/home-hero-scene";
import { optimizedImageSrc, optimizedSrcSet } from "@/lib/image-variants";
import { REVIEW_AVG_RATING, REVIEW_PAGE_URL, REVIEW_TOTAL } from "@/lib/naver-place-reviews/static-quotes";

/**
 * 메인 첫 장면(2026-12-21 개편) — 한 장면, 한 문장, 한 버튼.
 *
 * - 배경: 상담·서류 작성·법원 업무·강의·MBC 출연 영상이 이어지는 화면(HeroSceneVideo). 장면 이름을 누르면 바뀐다. 데스크톱은 오른쪽 넓게, 휴대폰은 위.
 * - 글: 머리말 · H1 · 헤드라인 · 소개 문단 · 상황 선택판(HeroSituationPicker) · 간편 문의와 전화.
 * - 활동: 올해 활동 기록 판(HeroActivityPulse)과 아래 활동 사진 띠(HeroActivityStrip) — 누를 곳은 각각 하나.
 * - 소개 문단: HTML은 H1 바로 뒤, 화면은 데스크톱에서 헤드라인 아래·휴대폰에서 첫 화면 맨 아래(grid-area)에 보인다(2026-12-28).
 *   업무 바로가기는 상황 선택판·업무 카드와 겹쳐 뺐다(2026-12-25).
 * - 후기 한 줄: HTML은 소개 문단 뒤, 화면은 휴대폰에서 사진 위 헤드라인 아래에 보인다. 휴대폰은 사진을 낮춰 간편 문의까지 첫 화면에 들어온다(2026-12-31).
 *
 * 오프닝(SiteIntro)이 끝날 때 이름이 H1 자리로, 마름모가 H1 앞 표식 자리로 이어진다(globals.css '오프닝 → 첫 장면').
 */
export function HomeHero() {
  const { phone } = getContactInfo();
  const posters = HERO_SCENE_CLIPS.map((clip) => ({
    src: optimizedImageSrc(clip.poster, 1280),
    srcSet: optimizedSrcSet(clip.poster),
    mobileSrc: optimizedImageSrc(clip.mobilePoster, 640),
    mobileSrcSet: optimizedSrcSet(clip.mobilePoster),
  }));

  return (
    <section className="home-hero hero-scene" aria-labelledby="hero-scene-title">
      <HeroSceneVideo posters={posters} />
      <div className="hero-scene__shade" aria-hidden="true" />

      <div className="hero-scene__copy">
        <div className="hero-scene__intro">
          <p className="hero-scene__eyebrow">{homeHero.locationLabel}</p>
          <h1 id="hero-scene-title" className="hero-scene__title">
            <span className="hero-scene__mark" aria-hidden="true">
              <span className="hero-scene__mark-diamond" />
            </span>
            <span className="hero-scene__title-text">{homeHero.h1}</span>
          </h1>
          <p className="hero-scene__headline">{homeHero.headline}</p>
        </div>

        {/* 사무소 소개는 HTML에서 H1 바로 다음에 둔다(상황 선택판 뒤로 옮기지 않는다 — tests/html-order-contract). */}
        <div className="hero-scene__about">
          <p className="hero-scene__about-text">{homeHero.sub}</p>
          <p className="hero-scene__location">{homeHero.locationHint}</p>
        </div>

        {REVIEW_TOTAL > 0 ? (
          <p className="hero-scene__rating">
            <a href={REVIEW_PAGE_URL} target="_blank" rel="noopener noreferrer">
              <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path d="M10 1.8l2.5 5.1 5.6.8-4.1 4 1 5.6L10 14.6l-5 2.7 1-5.6-4.1-4 5.6-.8L10 1.8z" />
              </svg>
              {`네이버 방문자 후기 ${REVIEW_AVG_RATING.toFixed(1)}(${REVIEW_TOTAL}건)`}
              <span className="sr-only"> (새 창)</span>
            </a>
            <span>대한법무사협회장 표창</span>
          </p>
        ) : null}

        <div className="hero-scene__body">
          <HeroSituationPicker />
          <div className="hero-scene__contact">
            <InquiryStartButton className="hero-scene__cta" source="inline" note="메인 첫 화면 간편하게 문의하기">
              <span className="hero-scene__cta-icon" aria-hidden="true">
                <FormIcon className="h-4 w-4" />
              </span>
              <span className="hero-scene__cta-text">
                <span className="hero-scene__cta-title">{homeHero.ctaPrimary}</span>
                <span className="hero-scene__cta-sub">한두 줄만 남기시면 평일 2시간 안에 확인합니다</span>
              </span>
            </InquiryStartButton>
            <p className="hero-scene__phone">
              <a href={getPhoneHref(phone)} data-cta="phone">
                전화 {phone}
              </a>
              <span className="hero-scene__hours">평일 09:00–18:00 · 방문은 예약제</span>
            </p>
            <HeroChannelLinks />
          </div>
        </div>
      </div>

      <HeroActivityPulse />
      <HeroActivityStrip />
    </section>
  );
}
