import Link from "next/link";
import Image from "next/image";
import { Container } from "@/components/layout/Container";
import { Reveal } from "@/components/motion/Reveal";
import { Stagger, StaggerItem } from "@/components/motion/Stagger";
import { TrustStatBand } from "@/components/trust/TrustStatBand";
import { getHomeTrustStats } from "@/lib/about-appeal";
import { siteImages } from "@/lib/site-images";
import { homeTrust } from "@/lib/home-content";
import { siteConfig } from "@/lib/site";

/**
 * 홈 두 번째 화면 — 누가 맡는지(사진·한마디)와 그 근거(자격·표창·강의·위촉·언론·후기 숫자)를 한 화면에 둔다.
 * 숫자는 기록에서 계산하고, 칸마다 근거 기록으로 이어진다. 공공 상담과 사무소 의뢰 비교는 아래 '부산 안내' 섹션에서 다룬다.
 */
export function HomeTrust() {
  const stats = getHomeTrustStats();

  return (
    <section className="home-trust w-full py-14 md:py-20 lg:py-10">
      <Container>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center lg:gap-12">
          <Reveal variant="scaleIn">
            <div className="relative aspect-[5/4] overflow-hidden rounded-2xl lg:aspect-[4/3]">
              <Image
                src={siteImages.home.trust.src}
                alt={siteImages.home.trust.alt}
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 45vw"
              />
            </div>
          </Reveal>

          <div>
            <Reveal>
              <p className="home-section-label text-navy-light">
                {siteConfig.representative}
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-navy md:text-3xl">
                {homeTrust.title}
              </h2>
              <blockquote className="mt-5 border-l-2 border-navy/20 pl-5 text-base leading-relaxed text-navy/80 md:text-lg">
                {homeTrust.quote}
              </blockquote>
              <p className="mt-5 text-sm leading-relaxed text-navy/70 md:text-base">
                {homeTrust.identity}
              </p>
            </Reveal>

            <Stagger className="mt-6 grid gap-3 sm:grid-cols-3 lg:mt-5" stagger={0.08}>
              {homeTrust.points.map((point) => (
                <StaggerItem key={point.title} as="div">
                  <div className="card-static h-full px-4 py-3.5">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-navy md:text-base">
                      <svg
                        viewBox="0 0 20 20"
                        width="16"
                        height="16"
                        aria-hidden="true"
                        className="shrink-0 text-navy-light"
                      >
                        <path
                          d="M4.5 10.5 8 14l7.5-8"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      {point.title}
                    </h3>
                    <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-navy/70">
                      {point.body}
                    </p>
                  </div>
                </StaggerItem>
              ))}
            </Stagger>

            <Reveal delay={0.2} className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3 lg:mt-5">
              <Link href="/about" className="btn-secondary">
                법무사 소개
              </Link>
              <Link href="/about#timeline" className="text-link inline-flex min-h-11 items-center text-sm font-semibold">
                연도별 활동 기록 보기
              </Link>
            </Reveal>
          </div>
        </div>

        <Reveal delay={0.1}>
          <TrustStatBand
            className="mt-10 md:mt-12 lg:mt-7"
            title="기록으로 확인되는 이력"
            labelledBy="home-trust-stats-title"
            items={stats}
            note="숫자를 누르면 자격증·위촉 안내·강의 기록·기사 원문으로 이어집니다."
          />
        </Reveal>
      </Container>
    </section>
  );
}
