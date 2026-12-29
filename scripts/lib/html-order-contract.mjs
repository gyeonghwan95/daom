/**
 * 서버 HTML 글 순서 계약 — 검색엔진과 AI가 읽는 순서(H1 → 이 페이지의 답 → 공통 문구 → 바닥글)를 페이지마다 지키는지 본다.
 *
 * 왜: 2026-12-21에 넣은 '자격 확인' 숨은 창이 1,003쪽에서 H1과 답변 문단 사이에 같은 글 400자를 끼워 넣었는데,
 * 표본 11쪽만 보던 예전 검사는 이를 잡지 못했다(2026-12-27 발견). 공통 부품을 H1 아래에 넣을 때 다시 생기지 않게 모든 페이지를 본다.
 *
 * 규칙을 더할 때는 RULES에 한 줄 넣고 tests/html-order-contract.spec.mjs에 걸리는 예와 통과하는 예를 함께 둔다.
 */

const LOADING_PHRASE = "페이지를 불러오는 중입니다";

/** 스크립트·스타일·주석 안의 글자를 태그로 잘못 읽지 않게 먼저 걷어 낸다 */
export function stripInert(html) {
  return html
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[\s\S]*?<\/style>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "");
}

function readLayout(html) {
  const body = stripInert(html);
  const h1 = body.search(/<h1\b/i);
  const h1End = h1 < 0 ? -1 : body.indexOf("</h1>", h1);
  const mainStart = body.search(/<main\b/i);
  const mainEnd = body.lastIndexOf("</main>");
  return {
    body,
    h1,
    h1End,
    h1Count: (body.match(/<h1\b/gi) ?? []).length,
    mainStart,
    mainEnd,
    main: mainStart >= 0 && mainEnd > mainStart ? body.slice(mainStart, mainEnd) : "",
    footer: body.search(/<footer\b/i),
  };
}

/** H1 다음에 오는 첫 문단의 여는 태그 */
function firstParagraphTag({ body, h1End, mainEnd }) {
  if (h1End < 0) return "";
  const match = body.slice(h1End, mainEnd).match(/<p(?:\s[^>]*)?>/i);
  return match ? match[0] : "";
}

/** [규칙 이름, 어겼는지, 설명] */
const RULES = [
  ["single-h1", (d) => d.h1Count !== 1, "H1이 하나가 아닙니다"],
  ["h1-in-main", (d) => !(d.mainStart >= 0 && d.h1 > d.mainStart && d.h1 < d.mainEnd), "H1이 <main> 안에 없습니다"],
  ["footer-after-main", (d) => d.footer >= 0 && d.footer < d.mainEnd, "바닥글이 본문보다 먼저 나옵니다"],
  ["no-loading-phrase", (d) => d.body.includes(LOADING_PHRASE), "불러오는 중 문구가 HTML에 남았습니다"],
  [
    "no-popover-in-main",
    (d) => /<[a-z][a-z0-9-]*\b[^>]*\spopover(?=[\s=>])/i.test(d.main),
    "숨은 창(popover)이 본문 안에 있습니다. SiteChromeAfterMain으로 옮기세요",
  ],
  [
    "answer-before-trust-line",
    (d) => /\bhero-trust-line\b/.test(firstParagraphTag(d)),
    "H1 다음 첫 문단이 공통 신뢰 띠입니다. 도입 문단을 먼저 두세요",
  ],
  [
    "answer-before-related-links",
    (d) => /\bdata-related-tasks\b/.test(firstParagraphTag(d)),
    "H1 다음 첫 문단이 '함께 보는 업무' 링크 줄입니다. 도입 문단을 먼저 두세요(PageHero relatedSlot)",
  ],
  [
    // 2026-12-21~28: 홈 소개 문단이 상황 선택판 뒤로 밀려 H1에서 62자 → 1,885자 떨어졌던 일
    "home-intro-before-picker",
    (d) => {
      const picker = d.body.indexOf('class="hero-pick__');
      if (picker < 0) return false;
      const intro = d.body.indexOf('class="hero-scene__about-text"');
      return intro < 0 || intro < d.h1End || intro > picker;
    },
    "홈 소개 문단이 H1과 상황 선택판 사이에 없습니다(HomeHero)",
  ],
  [
    // 2026-12-29: 상속 담당 3쪽(src/data/seo/answer-first-paths.ts)은 본문 첫 섹션이 정리표·사무소 카드보다 먼저다
    "answer-first-body-before-tools",
    (d) => {
      if (!/\bdata-answer-first\b/.test(d.main)) return false;
      const firstSection = d.body.indexOf('class="readability-section ', d.h1End);
      const tools = ["data-case-file", "data-office-profile"].map((m) => d.body.indexOf(m, d.h1End)).filter((i) => i >= 0);
      return firstSection < 0 || tools.some((i) => i < firstSection);
    },
    "답변 우선 페이지인데 정리표나 사무소 카드가 본문 첫 섹션보다 먼저 나옵니다(answer-first-paths)",
  ],
  [
    // 2026-12-29: 정리표를 본문 뒤로 옮기자 글 끝에 같은 기한 계산 상자가 다시 나온 적이 있다(reserveCaseFile)
    "one-deadline-tool",
    (d) => /\bdata-answer-first\b/.test(d.main) && d.main.includes("data-case-file") && d.main.includes("inline-deadline__form"),
    "정리표가 있는 답변 우선 페이지에 기한 계산 상자가 한 번 더 나옵니다(reserveCaseFile)",
  ],
  [
    // 2026-12-29: 부산 법무사를 찾는 글(src/data/seo/local-lead-paths.ts)의 첫 문장이 '부산이 아니어도…'라 네이버가 그 문장을 글 소개로 썼다
    "local-lead-no-remote-note",
    (d) => {
      if (!d.localLead || d.mainStart < 0 || d.h1 < d.mainStart) return false;
      const beforeH1 = d.body.slice(d.mainStart, d.h1);
      return beforeH1.includes("부산이 아니어도") || beforeH1.includes("nationwide-region-chip");
    },
    "부산 법무사를 찾는 글인데 제목 앞에 전국·비대면 안내가 있습니다(local-lead-paths)",
  ],
];

/** 본문 없이 다른 주소로 넘기는 페이지·소유확인 파일은 검사하지 않는다 */
export function isContentPage(html) {
  if (!/<main\b/i.test(html)) return false;
  const robots = html.match(/<meta name="robots" content="([^"]*)"/i)?.[1] ?? "";
  return !(/noindex/i.test(robots) && !/<h1\b/i.test(html));
}

/**
 * @param {string} html
 * @param {{ ignore?: string[], localLead?: boolean }} [options]
 *   ignore: 이 페이지에서 보지 않을 규칙(순위 잠금 페이지는 옛 순서를 그대로 둔다)
 *   localLead: 부산 법무사를 찾는 글(local-lead-paths)인지
 * @returns {{ rule: string, message: string }[]} 어긴 규칙 목록(없으면 빈 배열)
 */
export function checkHtmlOrder(html, { ignore = [], localLead = false } = {}) {
  const layout = { ...readLayout(html), localLead };
  return RULES.filter(([rule, broken]) => !ignore.includes(rule) && broken(layout)).map(([rule, , message]) => ({ rule, message }));
}
