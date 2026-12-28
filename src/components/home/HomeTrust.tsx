import Link from "next/link";
import Image from "next/image";
import { Container } from "@/components/layout/Container";
import { ActivityFilm } from "@/components/home/ActivityFilm";
import { ActivityOrbit } from "@/components/home/ActivityOrbit";
import { TrustStatBand } from "@/components/trust/TrustStatBand";
import { getHomeTrustStats } from "@/lib/about-appeal";
import { ACTIVITY_FILM_COUNT, getActivityPhotos, getActivityPulse } from "@/lib/activity-orbit";
import { animateOrder } from "@/lib/animate-style";
import { siteImages } from "@/lib/site-images";
import { homeTrust } from "@/lib/home-content";
import { siteConfig } from "@/lib/site";

/**
 * 홈 두 번째 화면 — 누가 맡는지(사진·한마디)와 그 근거(활동 사진·숫자)를 한 화면에.
 * 데스크톱: 왼쪽 '활동 무대'(three.js — 법무사 사진 둘레를 활동 사진이 돈다). 3D를 못 쓰면 사진만.
 * 휴대폰: 사진 아래 '활동 필름'(CSS 스크롤 연동 3D 넘김). 숫자는 기록에서 계산하고 칸마다 근거로 이어진다.
 */
export function HomeTrust() {
  const stats = getHomeTrustStats();
  const photos = getActivityPhotos(36);
  const pulse = getActivityPulse();
  const trustImage = siteImages.home.trust;

  return (
    <section className="home-trust w-full py-14 md:py-20 lg:py-8">
      <Container>
        <div className="home-trust__grid">
          <div className="home-trust__stage" data-animate style={animateOrder(0)}>
            <ActivityOrbit
              photos={photos}
              portrait={{
                src: trustImage.src,
                width: trustImage.width,
                height: trustImage.height,
                label: `${siteConfig.representative} 소개`,
                href: "/about",
              }}
            >
              <div className="home-trust__photo">
                <Image
                  src={trustImage.src}
                  alt={trustImage.alt}
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 45vw"
                />
              </div>
            </ActivityOrbit>
          </div>

          <ActivityFilm photos={photos.slice(0, ACTIVITY_FILM_COUNT)} total={pulse.yearCount} />

          <div className="home-trust__copy">
            <p className="home-section-label text-navy-light" data-animate style={animateOrder(1)}>
              {siteConfig.representative}
            </p>
            <h2
              className="mt-2 text-2xl font-bold tracking-tight text-navy md:text-3xl"
              data-animate
              style={animateOrder(2)}
            >
              {homeTrust.title}
            </h2>
            <blockquote
              className="mt-4 border-l-2 border-navy/20 pl-5 text-base leading-relaxed text-navy/80 md:text-lg"
              data-animate
              style={animateOrder(3)}
            >
              {homeTrust.quote}
            </blockquote>
            <p className="mt-4 text-sm leading-relaxed text-navy/70 md:text-base" data-animate style={animateOrder(4)}>
              {homeTrust.identity}
            </p>

            <ul className="home-trust__points" data-animate style={animateOrder(5)}>
              {homeTrust.points.map((point) => (
                <li key={point.title}>
                  <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" className="home-trust__check">
                    <path
                      d="M4.5 10.5 8 14l7.5-8"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span>
                    <strong>{point.title}</strong>
                    <span className="home-trust__point-body">{point.body}</span>
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3" data-animate style={animateOrder(6)}>
              <Link href="/about" className="btn-secondary">
                법무사 소개
              </Link>
              <Link href="/about#timeline" className="text-link inline-flex min-h-11 items-center text-sm font-semibold">
                연도별 활동 기록 보기
              </Link>
            </div>
          </div>
        </div>

        <div data-animate style={animateOrder(7)}>
          <TrustStatBand
            className="mt-10 md:mt-12 lg:mt-6"
            title="기록으로 확인되는 이력"
            labelledBy="home-trust-stats-title"
            items={stats}
            note="숫자를 누르면 자격증·위촉 안내·강의 기록·기사 원문으로 이어집니다."
          />
        </div>
      </Container>
    </section>
  );
}
