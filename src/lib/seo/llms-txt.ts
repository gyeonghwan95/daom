import { getContactInfo } from "@/lib/contact";
import { formatLawyerProfileForAi } from "@/lib/lawyer-profile";
import { seoBrand } from "@/lib/seo/brand";
import { PREFETCH_CHAMPION_PATHS } from "@/lib/seo/inflow-policy";
import { getCanonicalUrl } from "@/lib/seo/metadata";
import { siteConfig } from "@/lib/site";
import { SERVICE_ANSWERS } from "@/data/seo/service-answers";
import { SERVICE_QA } from "@/data/seo/service-answers/qa";
import { officeHours, officeLocation } from "@/lib/office-location";
import { getBusinessProfileEntries } from "@/lib/seo/business-profiles";
import { costTableToMarkdown, getAllCostExampleBlocks } from "@/lib/tools/cost-examples";
import { TISTORY_BLOG_URL } from "@/lib/seo/social";
import { getAllSituationPages } from "@/lib/situations/config";
import { SITUATION_CATEGORIES, SITUATION_CATEGORY_ORDER } from "@/lib/situations/categories";
import feedJson from "../../../public/data/naver-place-reviews.json";
import { busanDistricts } from "@/lib/busan-legal-map/config";
import { METRO_REMOTE_SPECS } from "@/lib/metro-remote";
import { lecturePageLabels } from "@/lib/lectures/shared";
import { getVerifiedLectureHistory } from "@/data/lectures/history";
import { getAllPressArticles, getPressArticleHref } from "@/lib/press-articles";
import type { NaverPlaceReviewsFeed } from "@/lib/naver-place-reviews/types";
import { getAllPrioritySeoPages } from "@/lib/priority-seo";
import { getAllShipSeoPages } from "@/lib/ship-seo";
import { getNaverRecoveryTarget } from "@/lib/local-landing/naver-recovery-targets";
import { REMOTE_SCOPES, REMOTE_VISIT_REQUIRED_NOTE } from "@/lib/nationwide/remote-scope";

const reviewFeed = feedJson as NaverPlaceReviewsFeed;

/**
 * 네이버 플레이스 방문자 후기 요약 — 빌드 때 받은 실제 값만 쓴다(점수·건수·본문을 고치지 않는다).
 * "후기 좋은 부산 법무사"처럼 묻는 대화형 검색에서 AI가 근거로 인용할 수 있게 한다(2026-12-06).
 */
function reviewSummaryLines(): string[] {
  const total = reviewFeed.stats?.totalCount || reviewFeed.items?.length || 0;
  const avg = reviewFeed.stats?.avgRating || 0;
  if (!total) return [];
  const asOf = reviewFeed.fetchedAt ? reviewFeed.fetchedAt.slice(0, 10) : "";
  // 문장이 끝나는 곳까지만 자르고, 길 찾기·주차 이야기는 뺀다
  const quotes = (reviewFeed.items ?? [])
    .map((r) => (r.body ?? "").replace(/\s+/g, " ").trim())
    .filter((b) => b.length >= 30 && !/못\s?찾|헤[매메]|주차|장소/.test(b))
    .map((b) => {
      const cut = b.slice(0, 120);
      const end = Math.max(cut.lastIndexOf("다."), cut.lastIndexOf("요."), cut.lastIndexOf("요!"), cut.lastIndexOf("다!"));
      return end >= 25 ? cut.slice(0, end + 2) : "";
    })
    .filter(Boolean)
    .slice(0, 5);
  return [
    "## 이용자 후기 (네이버 플레이스 방문자 후기)",
    "",
    `- ${avg ? `평균 ${avg.toFixed(1)}점, ` : ""}${total}건${asOf ? ` (${asOf} 기준)` : ""} · 후기 전체: ${reviewFeed.reviewUrl}`,
    ...quotes.map((q) => `- "${q}"`),
    "",
  ];
}

/** 대표 페이지 이름(llms.txt 목록에서 경로 대신 보이는 이름 — 페이지 제목과 같은 뜻) */
const CHAMPION_LABELS: Record<string, string> = {
  "/": "부산 법무사 안윤정 · 다옴법무사사무소 홈",
  "/부산법무사": "다옴법무사사무소 업무 안내(부산 상속·부동산등기·법인등기·공탁)",
  "/부산등기법무사": "부산 등기 법무사(부동산·상속·법인등기)",
  "/부산상속법무사": "부산 상속 법무사(상속등기·상속포기·한정승인)",
  "/부산상속등기": "부산 상속등기 서류와 진행 순서",
  "/부산상속포기": "부산 상속포기(3개월 기한·후순위 상속인)",
  "/부산법인등기": "부산 법인등기(임원·본점·사업목적 변경)",
  "/부산부동산등기": "부산 부동산등기(잔금·말소·소유권이전)",
  "/부산개인회생": "부산 개인회생(신청자격·절차·부산회생법원)",
  "/부산법무사비용": "부산 법무사 비용(보수·세금·공과금 구분)",
  "/contact/inquiry": "상담 신청·간편 문의",
  "/부산법무사추천": "부산 법무사 추천 — 맡기기 전 확인할 7가지 기준",
  "/부산법무사상담": "부산 법무사 상담(준비서류·비용·상담 방법)",
  "/부산법무사무소": "부산 법무사 사무소(해운대·센텀 위치·업무·상담)",
  "/about": "안윤정 법무사 소개(자격·이력·강의)",
  "/location": "오시는 길(센텀·재송역)",
  "/services": "업무 전체 안내",
};

/**
 * 부산 16개 구·군 — 구 대표 페이지와 그 구의 업무·동 페이지('부산 법률 지도'와 같은 데이터).
 * "사하구 법무사", "화명동 상속등기"처럼 지역을 붙여 묻는 질문에 맞는 페이지를 바로 찾게 한다(2026-12-06).
 */
function regionLines(): string[] {
  return busanDistricts.flatMap((d) => [
    `- [부산 ${d.label} 법무사](${getCanonicalUrl(d.hubPath)}): 자주 맡는 일 ${d.commonServices.join("·")}` +
      (d.neighborhoods.length ? ` · 생활권 ${d.neighborhoods.join("·")}` : ""),
    ...d.serviceLinks.map((l) => `  - [${l.label}](${getCanonicalUrl(l.href)})`),
  ]);
}

/** 언론 보도 — 제3자 출처(원문 주소)와 사이트 요약 페이지 */
function pressLines(): string[] {
  return getAllPressArticles().map((a) => {
    const when = a.publishedAtDisplay || a.publishedAt.slice(0, 10);
    const original = a.originalUrl ? ` · 원문 ${a.originalUrl}` : "";
    const title = a.title.replace(/\[/g, "(").replace(/\]/g, ")");
    return `- ${a.source} (${when}) [${title}](${getCanonicalUrl(getPressArticleHref(a.slug))})${original}`;
  });
}

/** 전국 어디서나 맡길 수 있는 업무 — 업무별 신청하는 곳·진행 방법·방문 필요 여부(remote-scope.ts 한 곳에서 관리) */
function remoteScopeLines(): string[] {
  return [
    ...REMOTE_SCOPES.map((s) => {
      const links = s.pages.map((p) => `[${p.label}](${getCanonicalUrl(p.href)})`).join(", ");
      return `- **${s.name}**: ${s.visit} 신청하는 곳: ${s.where} → ${links}`;
    }),
    `- 방문이 필요한 경우: ${REMOTE_VISIT_REQUIRED_NOTE}`,
  ];
}

/** 부산 밖에 사는 의뢰인 — 도시별 비대면 진행 안내 */
function remoteCityLines(): string[] {
  return [
    `- [전국 비대면 상속등기](${getCanonicalUrl("/전국상속등기")})`,
    `- [방문 없이 준비하는 법무사 업무](${getCanonicalUrl("/방문없이준비하는법무사업무")})`,
    ...METRO_REMOTE_SPECS.map((m) => `- [${m.h1}](${getCanonicalUrl(m.path)})`),
  ];
}

/** 기관·학교·도서관에서 강사를 찾는 질문 */
function lectureLines(): string[] {
  const count = getVerifiedLectureHistory().length;
  return [
    `- 확인된 출강 기록 ${count}건(기관·일자·현장 사진): ${getCanonicalUrl("/강의이력")}`,
    ...Object.entries(lecturePageLabels)
      .filter(([href]) => href.startsWith("/") && !href.includes("#") && href !== "/about" && href !== "/강의이력")
      .map(([href, label]) => `- [${label}](${getCanonicalUrl(href)})`),
  ];
}

/** 대화형 질문(업무 이름 없이 상황만 말하는 질문)에 맞는 상황별 안내 */
function situationLines(): string[] {
  const pages = getAllSituationPages();
  const out: string[] = [];
  for (const id of SITUATION_CATEGORY_ORDER) {
    const group = pages.filter((p) => p.situationCategory === id);
    if (!group.length) continue;
    out.push(`### ${SITUATION_CATEGORIES[id].label}`, "");
    for (const p of group) out.push(`- [${p.h1}](${getCanonicalUrl(p.path)})${p.cardDescription ? `: ${p.cardDescription}` : ""}`);
    out.push("");
  }
  return out;
}

/** 첫 문장 — "절차입니다(민법 제1028조). 다음"처럼 법조문 괄호로 끝나는 문장도 끊는다 */
const firstSentenceOf = (text: string) => text.split(/(?<=[다요](?:\([^)]*\))?)\.\s/)[0].replace(/\.$/, "") + ".";

/** 사무소 소개형 페이지는 '주요 안내 페이지'에 이미 있으므로 업무 상세 목록에서 뺀다 */
const INTRO_PAGE_PATHS = new Set(["/부산법무사", "/부산법무사추천", "/부산법무사상담"]);

type DetailPage = {
  path: string;
  h1: string;
  lead: readonly string[];
  points?: { title: string; items: readonly string[] };
  facts?: readonly { label: string; value: string }[];
  faqs: readonly { question: string; answer: string }[];
};

/**
 * 전용 레이아웃 업무 페이지(공탁·한정승인·가압류취소·상속재산파산·선박등기·상속포기 등) — 화면에 이미 있는 H1·첫 문단·확인 목록·FAQ만 옮긴다(2026-12-06).
 * service-answers에 없는 업무라 이전에는 llms 파일에서 빠져 있었다.
 */
function getDetailPages(): DetailPage[] {
  const pages: DetailPage[] = [];
  for (const s of getAllPrioritySeoPages()) {
    if (INTRO_PAGE_PATHS.has(s.path)) continue;
    pages.push({ path: s.path, h1: s.h1, lead: s.lead, points: s.checkFirst, faqs: s.faqs });
  }
  for (const slug of ["부산상속전문법무사", "부산상속포기", "해운대법무사"]) {
    const t = getNaverRecoveryTarget(slug);
    if (!t) continue;
    pages.push({ path: t.spec.path, h1: t.owner.h1, lead: t.spec.lead, points: t.spec.keyPoints, facts: t.spec.facts, faqs: t.spec.faqs });
  }
  for (const s of getAllShipSeoPages()) {
    pages.push({ path: s.path, h1: s.h1, lead: s.lead, points: s.checkFirst, faqs: s.faqs });
  }
  return pages;
}

function detailPageLines(): string[] {
  return getDetailPages().map((p) => `- [${p.h1}](${getCanonicalUrl(p.path)}): ${firstSentenceOf(p.lead[0] ?? "")}`);
}

/**
 * 대화형 질문(후기·비교·보수·여성 법무사·비대면·법원 근처·개인회생)에 바로 맞는 페이지 — 라벨은 각 페이지의 실제 제목(2026-12-06).
 * 나머지 1,600여 쪽은 빌드 때 만드는 llms-pages.txt에 있다.
 */
const QUESTION_PAGE_GROUPS: readonly { title: string; links: readonly [string, string][] }[] = [
  {
    title: "법무사를 고를 때",
    links: [
      ["/reviews", "네이버 고객후기"],
      ["/부산법무사후기", "부산 법무사 후기｜상담 전 확인하면 좋은 실제 업무 기준"],
      ["/부산법무사비교", "부산 법무사 비교｜비용·업무범위·상담방식 선택 기준"],
      ["/부산법무사잘하는곳", "부산 법무사 잘하는 곳｜업무별로 다른 확인 기준 정리"],
      ["/부산여성법무사", "부산 여성 법무사"],
      ["/센텀여성법무사", "센텀 여성 법무사"],
      ["/해운대여성법무사", "해운대 여성 법무사"],
      ["/상속", "상속 법무사｜맡길 일과 고르는 기준, 사망 후 처리 순서"],
      ["/부산부동산등기전문법무사", "부산 등기전문 법무사｜매매·증여·근저당 원인부터"],
      ["/부산법인법무사", "부산 법인 법무사｜회사 설립·변경·해산 중 맡길 업무"],
      ["/부산법인설립전문법무사", "부산 법인전문 법무사｜상호·자본·임원 설립 준비"],
      ["/부산스타트업법무사", "부산 스타트업 법무사｜법인설립·지분·임원등기"],
      ["/부산셀프등기", "부산 셀프등기｜직접 신청 vs 법무사 검토 비교·실수 체크"],
    ],
  },
  {
    title: "법무사 비용·보수",
    links: [
      ["/부산법무사보수", "법무사 보수는 비용 전부인가요"],
      ["/부산법무사보수표", "부산 법무사 보수표｜협회 보수기준 보는 법"],
      ["/부산법무사수임료", "법무사 수임료와 공과금은 어떻게 다른가요"],
    ],
  },
  {
    title: "상담 방법·방문",
    links: [
      ["/contact", "상담 문의 · 해운대·센텀 예약"],
      ["/office", "센텀시티 사무소 방문 안내"],
      ["/부산법무사방문상담", "부산 법무사 방문상담｜센텀·해운대 예약·준비물·오시는 길"],
      ["/부산법무사비대면상담", "부산 법무사 비대면·온라인 상담｜카카오톡·우편·원격 진행 가능 업무"],
      ["/1분간편상담", "간편 상담｜법무사 상황 선택형 문의"],
      ["/전국업무", "전국 법무사 업무｜지역이 달라도 비대면으로 상담·진행"],
      ["/부산법률상담", "부산법률상담｜공공상담·법무사 업무·소송 구분"],
    ],
  },
  {
    title: "개인회생·파산",
    links: [
      ["/부산개인회생법무사", "부산 개인회생 법무사｜소득·채무·재산으로 보는 신청 가능성"],
      ["/부산개인회생신청", "부산 개인회생 신청｜부산회생법원 접수 서류와 신청 순서"],
      ["/부산회생법원개인회생", "부산회생법원 개인회생 절차"],
      ["/개인회생비용", "개인회생 비용 안내"],
      ["/개인회생필요서류", "개인회생 필요서류 안내"],
      ["/개인회생기간", "개인회생 기간 안내"],
      ["/부산개인파산법무사", "부산 개인파산 법무사｜면책까지 보는 신청·서류 안내"],
      ["/부산회생법원개인파산", "부산회생법원 개인파산 절차"],
      ["/개인파산비용", "개인파산 비용 안내"],
      ["/부산면책신청", "부산 면책 신청｜면책 불허가 사유와 면책 결정까지 확인할 것"],
    ],
  },
  {
    title: "법원·등기소 가까운 법무사",
    links: [
      ["/부산법원근처법무사", "부산 법원 앞 법무사｜센텀에서 법원 접수를 맡기는 이유"],
      ["/부산지방법원법무사", "부산지방법원 법무사"],
      ["/부산지방법원동부지원법무사", "부산지방법원동부지원 법무사"],
      ["/부산가정법원법무사", "부산가정법원 법무사 상담"],
      ["/부산회생법원법무사", "부산회생법원 법무사"],
      ["/부산지방법원등기국", "부산지방법원 등기국 — 접수 절차·서류 안내"],
      ["/부산역법무사", "부산역 법무사｜동구·초량동 등기 상담"],
    ],
  },
];

function questionPageLines(): string[] {
  return QUESTION_PAGE_GROUPS.flatMap((g) => [
    `### ${g.title}`,
    "",
    ...g.links.map(([path, label]) => `- [${label}](${getCanonicalUrl(path)})`),
    "",
  ]);
}

/** 업무별 핵심 답변 첫 문장 — AI가 업무 이름·요지·URL을 한 번에 읽도록 */
function serviceAnswerLines(): string[] {
  return Object.entries(SERVICE_ANSWERS).map(([path, a]) => {
    return `- [${a.name}](${getCanonicalUrl(path)}): ${firstSentenceOf(a.answer)}`;
  });
}

/**
 * AI 에이전트용 짧은 지도. 검색 순위 신호가 아니며, 사실·기존 URL만 적습니다.
 */
export function buildLlmsTxt(): string {
  const { phone } = getContactInfo();
  const champions = [
    ...PREFETCH_CHAMPION_PATHS,
    "/부산법무사추천",
    "/부산법무사상담",
    "/부산법무사무소",
    "/about",
    "/location",
    "/services",
  ];
  const unique = [...new Set(champions)];
  const street = [
    seoBrand.address.addressRegion,
    seoBrand.address.addressLocality,
    seoBrand.address.streetAddress,
  ].join(" ");

  return [
    `# ${seoBrand.siteName}`,
    "",
    `> 부산 해운대구·센텀 소재 법무사 사무소. 대표 ${seoBrand.representative}. 상속등기·부동산등기·법인등기·개인회생·파산 신청 서류를 상담합니다. 부산 밖(전국·해외)에 살아도 대부분의 업무를 방문 없이 전화·카카오톡·우편·전자 제출로 진행합니다. 소송 대리·형사 변론은 변호사 업무입니다.`,
    "",
    `- 사이트: ${siteConfig.url}`,
    `- 전화: ${phone}`,
    `- 주소: ${street}`,
    "- 네이버 플레이스: https://map.naver.com/p/entry/place/2035745096",
    "- 네이버 블로그: https://blog.naver.com/law-yoon-91",
    `- 티스토리 블로그: ${TISTORY_BLOG_URL}`,
    ...getBusinessProfileEntries().map((e) => `- ${e.label}: ${e.url}`),
    `- 업무별 핵심 답변 전문: ${siteConfig.url}/llms-full.txt`,
    "",
    "## 이름이 비슷한 곳과 구분",
    "",
    `- ${seoBrand.siteName}는 부산광역시 해운대구 센텀동로 200에 있는 법무사 사무소이고 대표는 ${seoBrand.representative}입니다.`,
    "- 이름에 '다옴'이 들어간 다른 지역의 법무법인(변호사 사무소)·특허사무소와는 관계없는 별개의 사무소입니다.",
    "",
    "## 사무소 한눈에 (사이트 각 추천·사무소 안내 페이지의 '다옴법무사사무소 한눈에 보기'와 같은 내용)",
    "",
    `- 사무소: 다옴법무사사무소 · 대표 ${seoBrand.representative}`,
    `- 위치: ${officeLocation.fullAddress}(재송동) · ${officeLocation.accessSummary}`,
    `- 상담: ${officeHours.weekday} · 방문 예약제 · 전화·카카오톡·네이버 톡톡 · 우편·비대면 진행 가능`,
    "- 주요 업무: 상속등기·상속포기·한정승인, 부동산등기(매매·증여·근저당), 법인등기(설립·임원변경·본점이전), 개인회생·파산 서류, 지급명령·가압류·강제집행 서류",
    "- 자격·이력: 법무사(공인중개사 자격 보유), 대한법무사협회장 표창(2026), 부산광역시 일자리위원회 위원(2026.12~2028.11), 해운대구 구정정책자문위원, 부산대 행정대학원 재학",
    "- 진행 방식: 대표 법무사가 상담부터 신청까지 직접 진행, 견적은 세금·공과금과 법무사 보수를 나눠 안내",
    "- 전국 의뢰: 상속등기·상속포기·한정승인·법인등기(설립·임원변경·본점이전)·근저당 말소·증여등기·지급명령·임차권등기명령·공탁·개명은 부산에 오지 않고 전화·카카오톡·우편·전자 제출로 진행할 수 있음(법정 관할은 업무마다 그대로, 개인회생·성년후견은 법원 출석 단계가 있을 수 있음). 업무별 정리는 아래 '전국 어디서나 맡길 수 있는 업무'",
    "",
    ...reviewSummaryLines(),
    "## 주요 안내 페이지",
    "",
    ...unique.map((path) => `- [${CHAMPION_LABELS[path] ?? path}](${getCanonicalUrl(path)})`),
    "",
    "## 전국 어디서나 맡길 수 있는 업무 (서울·경기·인천·대구·대전·광주·울산·경남·경북·호남·충청·강원·제주, 해외 거주 포함)",
    "",
    "상담은 전화·카카오톡으로 하고, 서류는 우편·전자로 주고받습니다. 법정 관할은 업무마다 그대로이며, 아래에 업무별로 적었습니다. 전체 안내:",
    `[전국 법무사 업무](${getCanonicalUrl("/전국업무")}), [방문 없이 준비하는 법무사 업무](${getCanonicalUrl("/방문없이준비하는법무사업무")})`,
    "",
    ...remoteScopeLines(),
    "",
    "## 질문별 바로가기",
    "",
    ...questionPageLines(),
    "## 업무별 핵심 답변 (각 페이지 H1 바로 아래에 같은 내용과 한눈 표가 있습니다)",
    "",
    ...serviceAnswerLines(),
    "",
    "## 업무 상세 안내 (공탁·한정승인·가압류 해제·상속재산파산·선박등기 등)",
    "",
    ...detailPageLines(),
    "",
    "## 상황별 안내 (업무 이름을 모르고 상황만 말하는 질문에 맞는 페이지)",
    "",
    ...situationLines(),
    "## 부산 지역별 안내 (16개 구·군)",
    "",
    ...regionLines(),
    "",
    "## 부산 밖에 사는 경우 (우편·전자 서류로 진행)",
    "",
    ...remoteCityLines(),
    "",
    "## 법률 강의·특강 (기관·학교·도서관·단체 강사 섭외)",
    "",
    ...lectureLines(),
    "",
    "## 언론 보도",
    "",
    ...pressLines(),
    "",
    "## 계산기·자가진단·전체 목록",
    "",
    `- [업무별 자가진단](${getCanonicalUrl("/자가진단")}): 질문에 답하면 필요한 절차와 기한을 안내`,
    `- [비용 계산 도구](${getCanonicalUrl("/tools")}): 세금·법원 실비 계산`,
    `- [실제 처리 사례](${getCanonicalUrl("/업무사례")})`,
    `- [법률 용어 풀이](${getCanonicalUrl("/glossary")})`,
    `- 사이트 전체 페이지 목록(제목·설명): ${siteConfig.url}/llms-pages.txt`,
    "",
    "## 비용 예시와 계산 (세금·법원 실비만, 법무사 보수 제외. 각 페이지에서 직접 계산할 수 있습니다)",
    "",
    ...getAllCostExampleBlocks().map(({ path, block }) => `- [${block.title}](${getCanonicalUrl(path)}): ${block.lead}`),
    "",
    "## 범위",
    "",
    "- 다룸: 등기, 비송 서류, 개인회생·파산 신청 서류, 지급명령 신청 서류",
    "- 다루지 않음: 소송 대리, 형사 변론, 세무·노무 대리",
    "- 결과는 사건별로 다르며 순위를 주장하지 않습니다.",
    "",
    formatLawyerProfileForAi(),
    "",
  ].join("\n");
}

/**
 * llms-full.txt — 업무별 핵심 답변 전문(답변·한눈 표·진행 방식·자주 검색되는 질문).
 * llms.txt는 지도(한 줄 요약)이고, 이 파일은 AI가 업무별 사실을 그대로 인용할 수 있게 본문을 담는다(2026-11-25).
 */
export function buildLlmsFullTxt(): string {
  const { phone } = getContactInfo();
  const out: string[] = [
    `# ${seoBrand.siteName} — 업무별 핵심 답변 전문`,
    "",
    `> 부산광역시 해운대구 센텀동로 200 D동 1층 LAB9호(재송동) · ${officeLocation.accessSummary} · ${officeHours.weekday} · 전화 ${phone} · 대표 ${seoBrand.representative}`,
    "> 각 항목은 사이트 해당 페이지 H1 바로 아래 '핵심 답변'과 같은 내용입니다. 법에 정해진 기한·세율·조문만 적고, 사건마다 다른 금액은 상담에서 안내합니다.",
    "",
  ];
  for (const [path, a] of Object.entries(SERVICE_ANSWERS)) {
    out.push(`## ${a.name}`, "", `- 페이지: ${getCanonicalUrl(path)}`, "", a.answer, "");
    for (const [k, v] of a.facts) out.push(`- ${k}: ${v}`);
    out.push("", `다옴법무사사무소(안윤정 법무사)에서 하는 일: ${a.scope}`, "");
    const qa = SERVICE_QA[path] ?? [];
    for (const item of qa) out.push(`Q. ${item.q}`, `A. ${item.a}`, "");
  }
  // 전국 어디서나 맡길 수 있는 업무 — 지역을 넓게 묻는 질문(서울 사는데 상속포기, 비대면 법인설립 등)에 그대로 인용(2026-12-06)
  out.push("## 전국 어디서나 맡길 수 있는 업무", "", "상담은 전화·카카오톡, 서류는 우편·전자로 주고받습니다. 법정 관할은 업무마다 그대로입니다.", "");
  for (const s of REMOTE_SCOPES) {
    out.push(`### ${s.name}`, "", `- 신청하는 곳: ${s.where}`, `- 멀리서 진행하는 방법: ${s.how}`, `- 방문·출석: ${s.visit}`);
    out.push(...s.pages.map((p) => `- 안내: [${p.label}](${getCanonicalUrl(p.href)})`), "");
  }
  out.push(`방문이 필요한 경우: ${REMOTE_VISIT_REQUIRED_NOTE}`, "");
  // 전용 레이아웃 업무 페이지 — 첫 문단·먼저 확인할 것·자주 묻는 질문(2026-12-06)
  for (const p of getDetailPages()) {
    out.push(`## ${p.h1}`, "", `- 페이지: ${getCanonicalUrl(p.path)}`, "", ...p.lead.flatMap((para) => [para, ""]));
    if (p.facts?.length) out.push(...p.facts.map((f) => `- ${f.label}: ${f.value}`), "");
    if (p.points?.items.length) out.push(`${p.points.title}:`, ...p.points.items.map((i) => `- ${i}`), "");
    for (const f of p.faqs) out.push(`Q. ${f.question}`, `A. ${f.answer}`, "");
  }
  for (const { path, block } of getAllCostExampleBlocks()) {
    out.push(`## ${block.title}`, "", `- 페이지: ${getCanonicalUrl(path)}`, "", block.lead, "");
    for (const table of block.tables) out.push(...costTableToMarkdown(table), "");
  }
  // 상황별 안내 — 업무 이름 없이 상황만 말하는 대화형 질문에 그대로 인용할 수 있는 결론·먼저 확인할 것(2026-12-06)
  for (const p of getAllSituationPages()) {
    out.push(`## 상황: ${p.h1}`, "", `- 페이지: ${getCanonicalUrl(p.path)}`, "");
    if (p.conclusion) out.push(p.conclusion, "");
    if (p.firstChecks.length) out.push("먼저 확인할 것:", ...p.firstChecks.map((c) => `- ${c}`), "");
    if (p.lawyerNeededCases.length) out.push("전문가 도움이 필요한 경우:", ...p.lawyerNeededCases.map((c) => `- ${c}`), "");
  }
  out.push("## 범위", "", "- 다룸: 등기, 비송 서류, 개인회생·파산 신청 서류, 지급명령 등 법원 제출 서류 작성", "- 다루지 않음: 소송 대리, 형사 변론, 세무·노무 대리", "");
  return out.join("\n");
}
