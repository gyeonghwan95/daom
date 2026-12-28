import { getActivityPhotos } from "@/lib/activity-orbit";

/**
 * 홈 첫 방문 오프닝 — 남색 막 위에 활동 사진들이 둘레에 떠올랐다가 가운데로 모여들고,
 * 마름모 표식과 "부산 법무사 안윤정"이 떠오른다. 그다음 마름모가 창처럼 열리며 첫 장면이 드러나고
 * 이름과 마름모는 H1 자리로 날아가 붙는다(View Transition — 없으면 막이 위로 걷힌다).
 * 한 번 본 창(세션)에서는 다시 나오지 않는다.
 *
 * 켜고 끄는 일은 layout의 head 스크립트(INTRO_HEAD_SCRIPT)가 그리기 전에 html[data-intro]로 정한다.
 * 그래서 이 막은 자바스크립트가 없거나, 움직임 줄이기 설정이거나, 주소에 #이 붙어 들어오면 아예 보이지 않는다.
 * 사진은 loading="lazy"라 막이 보이지 않는 방문(display: none)에서는 받지 않는다.
 * 글자는 data-text로 넣고 globals.css가 그린다 — 한 글자씩 쪼갠 이름이 본문 H1보다 먼저 읽히지 않게 한다(2026-12-28).
 * 누르기·키·휠·터치 한 번이면 바로 걷힌다. 글은 모두 aria-hidden(본문 H1은 그대로 첫 화면에 있다).
 */
const NAME = "부산 법무사 안윤정";
const PHOTO_COUNT = 10;

/** 위쪽 호 5장, 아래쪽 호 5장 — 가운데 이름 띠를 비워 둔다(도) */
const ANGLES = [-160, -125, -90, -55, -20, 20, 55, 90, 125, 160];

export function SiteIntro() {
  const photos = getActivityPhotos(PHOTO_COUNT * 2).filter((_, i) => i % 2 === 0).slice(0, PHOTO_COUNT);

  return (
    <div className="site-intro" aria-hidden="true">
      <div className="site-intro__glow" />
      <div className="site-intro__photos">
        {photos.map((photo, i) => (
          <span
            key={photo.key}
            className="site-intro__photo"
            style={{
              ["--a" as string]: `${ANGLES[i % ANGLES.length]}deg`,
              ["--i" as string]: i,
              ["--r" as string]: `${(i % 2 === 0 ? -1 : 1) * (3 + (i % 3) * 2)}deg`,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.thumbSmall} alt="" loading="lazy" decoding="async" width={256} height={171} />
          </span>
        ))}
      </div>
      <div className="site-intro__inner">
        <svg className="site-intro__mark" viewBox="0 0 64 64" focusable="false">
          <path className="site-intro__mark-outer" d="M32 3 61 32 32 61 3 32Z" pathLength={1} />
          <path className="site-intro__mark-inner" d="M32 17 47 32 32 47 17 32Z" pathLength={1} />
        </svg>
        <p className="site-intro__kicker" data-text="다옴법무사사무소" />
        <p className="site-intro__name">
          {Array.from(NAME).map((char, index) => (
            <span key={index} className="site-intro__char" data-text={char === " " ? "\u00a0" : char} style={{ ["--i" as string]: index }} />
          ))}
        </p>
        <span className="site-intro__line" />
        <p className="site-intro__tag" data-text="상담부터 등기·신청까지 대표가 직접" />
      </div>
    </div>
  );
}
