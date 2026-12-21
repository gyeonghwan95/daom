import Link from "next/link";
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

/**
 * 메인 첫 장면(2026-12-21 개편) — 한 장면, 한 문장, 한 버튼.
 *
 * - 배경: 법무사 인사·강의·인터뷰 영상이 이어지는 화면(HeroSceneVideo). 데스크톱은 오른쪽 넓게, 휴대폰은 위.
 * - 글: 머리말 · H1 · 헤드라인 · 상황 선택판(HeroSituationPicker) · 간편 문의와 전화.
 * - 활동: 올해 활동 기록 판(HeroActivityPulse)과 아래 활동 사진 띠(HeroActivityStrip) — 누를 곳은 각각 하나.
 * - 휴대폰은 첫 화면 아래에 소개 문단·업무 바로가기·위치를 이어 둔다(데스크톱 첫 장면에는 넣지 않는다).
 *
 * 오프닝(SiteIntro)이 끝날 때 이름이 H1 자리로, 마름모가 H1 앞 표식 자리로 이어진다(globals.css '오프닝 → 첫 장면').
 */
export function HomeHero() {
  const { phone } = getContactInfo();
  const posters = HERO_SCENE_CLIPS.map((clip) => ({
    src: optimizedImageSrc(clip.poster, 1280),
    srcSet: optimizedSrcSet(clip.poster),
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

      <div className="hero-scene__about">
        <p className="hero-scene__about-text">{homeHero.sub}</p>
        <nav className="hero-scene__quick" aria-label="업무 바로가기">
          <span className="hero-scene__quick-label">업무 바로가기</span>
          {homeHero.quickLinks.map((link) => (
            <Link key={link.href} href={link.href} className="hero-scene__quick-link">
              {link.label}
            </Link>
          ))}
        </nav>
        <p className="hero-scene__location">{homeHero.locationHint}</p>
      </div>
    </section>
  );
}
