/**
 * 홈 첫 방문 오프닝 — 남색 막 위에 마름모 표식이 그려지고 "부산 법무사 안윤정"이 떠오른 뒤,
 * 막이 위로 걷히며 첫 화면이 드러난다. 한 번 본 창(세션)에서는 다시 나오지 않는다.
 *
 * 켜고 끄는 일은 layout의 head 스크립트(INTRO_HEAD_SCRIPT)가 그리기 전에 html[data-intro]로 정한다.
 * 그래서 이 막은 자바스크립트가 없거나, 움직임 줄이기 설정이거나, 주소에 #이 붙어 들어오면 아예 보이지 않는다.
 * 누르기·키·휠·터치 한 번이면 바로 걷힌다. 글은 모두 aria-hidden(본문 H1은 그대로 첫 화면에 있다).
 */
const NAME = "부산 법무사 안윤정";

export function SiteIntro() {
  return (
    <div className="site-intro" aria-hidden="true">
      <div className="site-intro__glow" />
      <div className="site-intro__inner">
        <svg className="site-intro__mark" viewBox="0 0 64 64" focusable="false">
          <path className="site-intro__mark-outer" d="M32 3 61 32 32 61 3 32Z" pathLength={1} />
          <path className="site-intro__mark-inner" d="M32 17 47 32 32 47 17 32Z" pathLength={1} />
        </svg>
        <p className="site-intro__kicker">다옴법무사사무소</p>
        <p className="site-intro__name">
          {Array.from(NAME).map((char, index) => (
            <span key={index} className="site-intro__char" style={{ ["--i" as string]: index }}>
              {char === " " ? "\u00a0" : char}
            </span>
          ))}
        </p>
        <span className="site-intro__line" />
        <p className="site-intro__tag">상담부터 등기·신청까지 대표가 직접</p>
      </div>
    </div>
  );
}
