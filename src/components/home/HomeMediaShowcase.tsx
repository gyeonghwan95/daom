"use client";

import { useMemo, useState } from "react";
import { Container } from "@/components/layout/Container";
import { HomeSectionActionLink } from "@/components/home/HomeSectionActionLink";
import { HomeSectionHead } from "@/components/home/HomeSectionHead";
import { ShowcaseImageCard } from "@/components/home/ShowcaseImageCard";
import { InfiniteMarquee } from "@/components/motion/InfiniteMarquee";
import { animateOrder } from "@/lib/animate-style";
import { homeActivityItems, homePressItems } from "@/lib/home-showcase";

/**
 * 홈 언론·대외활동 — 예전 두 화면(언론보도, 대외활동)을 한 화면에 두 줄 흐름으로 합쳤다(2026-12-20).
 * 위 줄 언론보도는 오른쪽으로, 아래 줄 대외활동은 왼쪽으로 흐른다. 마우스를 올리거나 키보드로 들어가면 멈추고,
 * '흐름 멈추기' 단추로 언제든 멈출 수 있다(WCAG 2.2.2). 동작 줄이기 설정이면 처음부터 가로 스크롤 목록이다.
 */
type HomeMediaShowcaseProps = {
  /** 같은 페이지 앞쪽에 이미 나온 사진 설명 */
  shownAlts?: readonly string[];
};

const ITEMS = [...homePressItems, ...homeActivityItems];

/** 앞에 이미 나온 설명이거나 두 줄 안에서 두 번째로 나오는 사진인지 */
function findRepeated(shownAlts: readonly string[]): Set<string> {
  const seen = new Set(shownAlts);
  const repeated = new Set<string>();
  for (const item of ITEMS) {
    if (seen.has(item.image.alt)) repeated.add(item.id);
    seen.add(item.image.alt);
  }
  return repeated;
}

export function HomeMediaShowcase({ shownAlts = [] }: HomeMediaShowcaseProps) {
  const [paused, setPaused] = useState(false);
  const repeated = useMemo(() => findRepeated(shownAlts), [shownAlts]);

  return (
    <section
      className={`home-media home-showcase relative w-full overflow-hidden py-12 md:py-16 lg:py-5 ${paused ? "is-paused" : ""}`}
      aria-labelledby="home-media-title"
    >
      <div className="home-showcase__glow home-showcase__glow--left" aria-hidden />
      <Container className="relative">
        <HomeSectionHead
          id="home-media-title"
          label="Press & Activities"
          title="언론보도 · 대외활동"
          description="방송·신문에서 생활 속 법률을 풀어 전하고, 부산시 일자리위원회·청년정책 자문과 기업·공공기관 협업으로 지역과 함께합니다."
          action={
            <>
              <button
                type="button"
                className="home-media__pause"
                aria-pressed={paused}
                onClick={() => setPaused((value) => !value)}
              >
                <span aria-hidden="true">{paused ? "▶" : "❚❚"}</span>
                {paused ? "흐름 다시 보기" : "흐름 멈추기"}
              </button>
              <HomeSectionActionLink href="/media" label="언론·활동 모두 보기" />
            </>
          }
        />
      </Container>

      <div className="mt-4 space-y-4">
        <div data-animate style={animateOrder(1)}>
          <Container>
            <p className="home-media__row-label">
              <span className="home-media__row-dot" aria-hidden="true" />
              언론보도 <strong>{homePressItems.length}</strong>
              <HomeSectionActionLink href="/media#press" label="기사 모두 보기" />
            </p>
          </Container>
          <InfiniteMarquee speed={70} direction="right" className="home-media__row">
            {homePressItems.map((item) => (
              <ShowcaseImageCard
                key={item.id}
                variant="press"
                size="compact"
                image={item.image}
                category={item.source}
                title={item.title}
                subtitle={item.source}
                meta={item.date}
                repeated={repeated.has(item.id)}
                href={item.url}
              />
            ))}
          </InfiniteMarquee>
        </div>

        <div data-animate style={animateOrder(2)}>
          <Container>
            <p className="home-media__row-label">
              <span className="home-media__row-dot home-media__row-dot--alt" aria-hidden="true" />
              대외활동 <strong>{homeActivityItems.length}</strong>
              <HomeSectionActionLink href="/media" label="활동 모두 보기" />
            </p>
          </Container>
          <InfiniteMarquee speed={80} direction="left" className="home-media__row">
            {homeActivityItems.map((item) => (
              <ShowcaseImageCard
                key={item.id}
                variant="activity"
                size="compact"
                image={item.image}
                category={item.category}
                title={item.title}
                subtitle={item.subtitle}
                meta={item.period}
                repeated={repeated.has(item.id)}
                href={item.href}
              />
            ))}
          </InfiniteMarquee>
        </div>
      </div>
    </section>
  );
}
