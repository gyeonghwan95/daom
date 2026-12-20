"use client";

import { HOME_SECTIONS, scrollToHomeSection } from "@/lib/home-scroll";

/**
 * 데스크톱 한 화면 모드의 오른쪽 점 목차. 지금 화면은 길게, 마우스를 올리면 화면 이름이 나온다.
 * 키보드로도 이동할 수 있다(각 점이 버튼). 휴대폰·일반 스크롤에서는 그리지 않는다(HomeFullpageSwiper가 swiper일 때만 렌더).
 */
export function HomeSlideDots({ activeIndex }: { activeIndex: number }) {
  return (
    <nav className="home-slide-dots" aria-label="홈 화면 목차">
      <ol>
        {HOME_SECTIONS.map((section, index) => {
          const active = index === activeIndex;
          return (
            <li key={section.id}>
              <button
                type="button"
                className="home-slide-dots__dot"
                aria-current={active ? "step" : undefined}
                onClick={() => scrollToHomeSection(section.id, 750)}
              >
                <span className="home-slide-dots__label">{section.label}</span>
                <span className="home-slide-dots__mark" aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
