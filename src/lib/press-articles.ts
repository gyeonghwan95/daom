import type { SiteImageAsset } from "@/lib/site-images";
import { siteImages } from "@/lib/site-images";
import { normalizeRouteSlug } from "@/lib/seo/slug";

export type PressArticle = {
  slug: string;
  source: string;
  title: string;
  /** ISO 8601 — 최신순 정렬용 */
  publishedAt: string;
  publishedAtDisplay: string;
  reporter?: string;
  paragraphs: string[];
  image: SiteImageAsset;
  seoDescription?: string;
  /** 목록·카드에 날짜 옆에 표시할 주제 (예: 고유가 피해지원금 제도) */
  topic?: string;
  /** 언론사 원문 URL */
  originalUrl?: string;
  /** 본문 섹션 제목 (기본: 기사 본문) */
  bodyHeading?: string;
  /** 소제목이 있는 긴 본문 — paragraphs 뒤에 이어서 표시 */
  sections?: { heading: string; paragraphs: string[] }[];
  /** 대표 이미지 대신 재생할 자체 호스팅 영상 (poster는 image 사용) */
  video?: { src: string; title: string };
  gallery?: readonly SiteImageAsset[];
  relatedLinks?: { href: string; label: string }[];
};

function isYoutubeUrl(url: string): boolean {
  return /youtu\.be\/|youtube\.com\//i.test(url);
}

function isNaverBlogUrl(url: string): boolean {
  return /blog\.naver\.com/i.test(url);
}

/** 원문 링크 표시 문구 */
export function getPressOriginalLinkLabel(
  article: Pick<PressArticle, "source" | "originalUrl">,
  variant: "short" | "cta" | "inline" = "short",
): string {
  const url = article.originalUrl ?? "";
  if (isYoutubeUrl(url)) {
    if (variant === "cta") return "방송 영상 보기 →";
    if (variant === "inline") return "방송 영상";
    return "방송 영상 보기";
  }
  if (isNaverBlogUrl(url)) {
    if (variant === "cta") return "관련 블로그 글 보기 →";
    if (variant === "inline") return "관련 블로그 글";
    return "관련 블로그 글 보기";
  }
  if (variant === "cta") return `${article.source} 원문 기사 보기 →`;
  if (variant === "inline") return `${article.source} 원문 기사`;
  return `${article.source} 원문 보기`;
}

const pressArticles: PressArticle[] = [
  {
    // 2026-10-14 원문 확인(제목·게시일·실명).
    slug: "viva100-haeundae-youth-space-ahn-yoonjung",
    source: "브릿지경제",
    title:
      "[해운대 청년채움공간 입주기업 ①] “법원 앞 대신 청년 곁으로”…안윤정 법무사의 특별한 도전",
    publishedAt: "2026-10-14T15:12:00+09:00",
    publishedAtDisplay: "2026.10.14",
    reporter: "서진혁 기자",
    topic: "해운대 청년채움공간 입주기업",
    image: siteImages.press.viva100HaeundaeYouthSpace,
    originalUrl: "https://www.viva100.com/article/20261014500921",
    seoDescription:
      "브릿지경제 보도. 해운대 청년채움공간에 입주한 다옴법무사사무소 안윤정 법무사의 개업 배경과 청년 대상 생활법률 활동을 소개한 기사입니다.",
    paragraphs: [
      "브릿지경제가 해운대 청년채움공간 입주기업 기획의 첫 번째로 다옴법무사사무소 안윤정 법무사를 소개했습니다. 법원 인근 대신 청년들이 모이는 공간에 사무소를 연 배경을 다뤘습니다.",
      "기사는 청년 대상 생활법률 상담과 전세사기 예방 교육, 정책 제안 활동을 함께 전합니다. 자세한 내용은 브릿지경제 원문에서 확인할 수 있습니다.",
    ],
    relatedLinks: [
      { href: "/강의이력/haeundae-youth-space-jeonse-2026-10-02", label: "해운대청년채움공간 강의 기록" },
      { href: "/전세사기예방교육", label: "전세사기 예방교육" },
      { href: "/법률강의", label: "법률 강의·특강" },
      { href: "/about", label: "법무사 소개" },
    ],
  },
  {
    slug: "sentv-trend-hot-issue-ahn-yoonjung",
    source: "서울경제TV",
    title: "‘조영구의 트렌드 핫이슈’ 출연 — 의뢰인 곁에서 함께하는 법무사 안윤정",
    publishedAt: "2026-09",
    publishedAtDisplay: "2026.09",
    topic: "조영구의 트렌드 핫이슈",
    image: siteImages.press.trendHotIssue2609,
    originalUrl: "https://youtu.be/EfShKaEBrck",
    seoDescription:
      "서울경제TV ‘조영구의 트렌드 핫이슈’ 출연. 부산 해운대 다옴법무사사무소 안윤정 법무사가 상속·법인·부동산 실무, 세 가지 상담 원칙, 생활법률 교육과 정책 자문 활동을 소개했습니다.",
    paragraphs: [
      "다옴법무사사무소 안윤정 법무사가 서울경제TV ‘조영구의 트렌드 핫이슈’에 출연했습니다. 방송은 “복잡한 법률 내용은 쉽게, 필요한 해결 방향은 정확하게”라는 문구로 시작해, 상속 문제부터 기업의 법인 업무, 부동산과 민사 문제까지 시민과 기업이 실제 생활에서 만나는 법률문제를 함께 다뤘습니다.",
      "안 법무사는 부산 해운대구 센텀에서 상속, 부동산등기, 법인등기, 민사 업무를 맡고 있으며, 그중에서도 상속과 기업 법인 업무를 주력으로 하고 있다고 소개했습니다. 방송 출연을 단순한 홍보보다, 법무사로서 어떤 원칙으로 의뢰인을 만나는지 분명하게 말할 수 있는 기회로 삼았다고 밝혔습니다.",
    ],
    bodyHeading: "출연 내용",
    sections: [
      {
        heading: "상속에서 법인·부동산까지, 먼저 사실관계를 듣습니다",
        paragraphs: [
          "부모님이 돌아가신 직후에는 마음을 추스를 시간도 부족한데, 상속등기·상속재산·채무·상속포기·한정승인 같은 낯선 단어를 한꺼번에 마주하게 됩니다. 인터넷에 정보는 많지만 내 가족관계에 그대로 적용되는지 판단하기는 쉽지 않습니다.",
          "법인 업무도 마찬가지입니다. 대표이사 변경, 임원 임기, 본점이전, 목적 추가는 겉으로 간단해 보여도 정관과 등기사항, 주주·임원 구조를 함께 확인해야 하는 경우가 있습니다. 그래서 안 법무사는 신청서부터 쓰기보다 사건의 사실관계를 먼저 듣는다고 말했습니다. 비슷해 보이는 사건도 실제 필요한 절차는 다를 수 있기 때문입니다.",
        ],
      },
      {
        heading: "방송에서 밝힌 세 가지 상담 원칙",
        paragraphs: [
          "첫째, 어려운 법률 내용을 쉽게 설명합니다. “어떤 의뢰인이 오셔도 어렵게 생각하지 않으시도록 항상 쉽게 풀어 드리자는 원칙이 있습니다.” 왜 이 서류가 필요한지, 절차가 어디까지 왔는지, 다음에 무엇을 해야 하는지까지 설명해야 의뢰인의 불안도 줄어든다는 설명입니다.",
          "둘째, 충분히 이야기할 수 있는 분위기를 만듭니다. 상속에서는 가족 관계가, 부동산 거래에서는 잔금 일정과 대출 여부가, 법인등기에서는 실제 의사결정 과정이 절차를 좌우할 수 있습니다. “이것까지 말해야 하나” 싶은 작은 사실이 중요한 변수가 되는 경우가 있어, 편하게 털어놓을 수 있는 상담을 중요하게 여긴다고 했습니다.",
          "셋째, 처음부터 끝까지 진행 상황을 함께 확인합니다. 안 법무사는 “업계에서 조금 젊은 편에 속하다 보니, 중간 상황이든 후속 처리든 빠르게 연락드리는 것을 의뢰인들이 많이 선호하신다”며, 상담부터 서류 준비·신청·보완·완료까지 의뢰인이 현재 단계를 알 수 있도록 안내한다고 말했습니다.",
        ],
      },
      {
        heading: "결국 중요한 것은 ‘접수 전 검토’",
        paragraphs: [
          "상속등기에서 상속인의 범위를 잘못 판단하면 협의를 처음부터 다시 해야 할 수 있고, 이미 사망한 상속인이 있으면 대습상속이나 재상속 관계까지 검토해야 합니다. 부동산등기는 근저당권·가압류·주소변경·소유관계를, 법인등기는 임기·정관·주주총회나 이사회 결의 여부를 사건마다 따로 확인해야 합니다.",
          "다옴법무사사무소는 접수한 뒤 고치는 것보다 접수하기 전에 문제를 찾는 것을 우선합니다. 법무사 자격과 함께 공인중개사 자격도 갖추고 있어, 매매·증여·소유권이전등기 문의에서는 등기 자체뿐 아니라 계약과 잔금, 담보권 정리 등 거래 흐름에서 미리 확인할 부분도 함께 살펴봅니다.",
        ],
      },
      {
        heading: "상담실의 문제를 법률교육과 정책으로",
        paragraphs: [
          "방송에서는 안 법무사가 여러 기관에서 진행하는 생활법률 교육도 소개됐습니다. 전월세 계약과 전세사기 예방, 생활 속 분쟁, 개인정보 보호, 예비·초기 창업자를 위한 창업 법률이 주요 주제입니다. 강의가 끝나면 “이런 법은 정말 몰랐다”, “다음 달 전세 계약 때 꼭 유의해야겠다”는 이야기를 듣게 되고, 그럴 때 직업적 사명감을 느낀다고 했습니다.",
          "상담을 하다 보면 서로 다른 사람들이 같은 원인으로 반복해서 어려움을 겪는 모습을 보게 됩니다. 안 법무사는 이런 피해를 왜 시민이 모두 떠안아야 하는지 고민하며 현장 사례를 정책 아이디어로 정리해 왔고, 현재 기획예산처 1기 청년자문단과 부산광역시 청년정책조정위원회 전문가 위원 등으로 활동하고 있습니다.",
        ],
      },
      {
        heading: "어려운 일이 생겼을 때 가장 먼저 떠오르는 법무사",
        paragraphs: [
          "“발생한 문제는 법률로 해결하고, 법률교육으로 피해를 예방하며, 반복되는 문제는 정책과 제도의 변화로 이끌 수 있는 법무사가 되고 싶습니다.” 안 법무사는 방송을 마무리하며, 의뢰인이 어려움을 겪을 때 처음부터 끝까지 공감하며 이야기를 들어주고 어려운 내용을 쉽게 설명해 주는 법무사로 기억되고 싶다고 말했습니다.",
          "상속등기, 부동산등기, 법인등기 또는 생활 속 법률문제로 무엇부터 해야 할지 막막하다면, 결과를 먼저 장담하기보다 서류와 사실관계를 확인한 뒤 필요한 절차를 설명하는 상담부터 받아 보시길 권합니다.",
        ],
      },
    ],
    video: {
      src: "/video/조영구의트렌드핫이슈.mp4",
      title: "서울경제TV 조영구의 트렌드 핫이슈 — 안윤정 법무사 출연 영상",
    },
    gallery: siteImages.press.trendHotIssueGallery,
    relatedLinks: [
      { href: "/", label: "부산 법무사 안윤정" },
      { href: "/부산상속등기", label: "부산 상속등기" },
      { href: "/부산법인등기", label: "부산 법인등기" },
      { href: "/부산부동산등기", label: "부산 부동산등기" },
      { href: "/부산임원변경등기", label: "부산 임원변경등기" },
      { href: "/부산본점이전등기", label: "부산 본점이전등기" },
      { href: "/창업법률교육", label: "창업 법률교육" },
      { href: "/전세사기예방교육", label: "전세사기 예방교육" },
      { href: "/법률강의", label: "법률 강의·특강" },
    ],
  },
  {
    slug: "kukinews-youth-budget-unboxing-2027",
    source: "쿠키뉴스",
    title: "젊은 실무자가 설명하고 청년이 묻고…43조 청년예산 ‘언박싱’",
    publishedAt: "2026-08-28T06:00:07",
    publishedAtDisplay: "2026-08-28 06:00",
    reporter: "황인성 기자",
    topic: "청년예산 언박싱 2027",
    image: siteImages.press.kukinewsYouthBudget260828,
    originalUrl: "https://www.kukinews.com/article/view/kuk202608280152",
    seoDescription:
      "쿠키뉴스 보도. 청년예산 언박싱 2027 — 기획예산처 청년자문단 안윤정 법무사, ‘청년 계약 안전망’ 제안.",
    paragraphs: [
      "쿠키뉴스가 2026년 8월 28일 청와대에서 열린 ‘청년예산 언박싱 2027’ 행사를 보도했습니다. 기획예산처 1기 청년자문단으로 참석한 안윤정 법무사의 제안이 기사에 함께 실렸습니다.",
      "안 법무사는 전월세, 주택 매매, 창업처럼 금액이 큰 계약을 맺기 전에 전문가의 점검을 받을 수 있게 하는 ‘청년 계약 안전망’을 제안했습니다. 피해가 생긴 뒤의 구제만큼 계약 전 예방이 중요하다는 취지입니다. 행사 전체 내용은 쿠키뉴스 원문에서 확인할 수 있습니다.",
    ],
    bodyHeading: "보도 내용 요약",
    relatedLinks: [
      { href: "/about#appointments", label: "위원 위촉 기록" },
      { href: "/창업법률교육", label: "창업 법률교육" },
      { href: "/창업법무", label: "창업법무" },
      { href: "/전세사기예방교육", label: "전세사기 예방교육" },
      { href: "/법률강의", label: "법률 강의·특강" },
      { href: "/media", label: "언론·활동" },
    ],
  },
  {
    slug: "weeklypeople-youth-judicial-scrivener-ahn",
    source: "주간인물",
    title: "지역 법조계에 활력이 되는 청년 법무사! - 안윤정 다옴법무사사무소 대표 법무사",
    publishedAt: "2026-08-04T00:00:00",
    publishedAtDisplay: "2026-08-04",
    reporter: "박미희 기자",
    image: siteImages.press.weeklyPeople260804,
    originalUrl: "http://www.weeklypeople.co.kr/news/view.php?no=6075",
    seoDescription:
      "주간인물 인터뷰. 안윤정 다옴법무사사무소 대표 법무사 — 대한법무사협회 표창, 해운대 센텀 청년채움공간 개소, 생활법률 강연·정책 자문 활동.",
    paragraphs: [
      "주간인물이 다옴법무사사무소 안윤정 법무사를 인터뷰했습니다. 제30회 법무사 시험에 합격한 과정과, 법원 앞이 아닌 해운대구 센텀동로 청년채움공간에 사무소를 연 이유를 다룹니다.",
      "대한법무사협회 표창 수상, 전월세 계약과 전세사기 예방을 주제로 한 생활법률 강의, 부산광역시 청년정책조정위원회 등 위원 활동도 함께 소개됐습니다. 인터뷰 전문은 주간인물 원문에서 확인할 수 있습니다.",
    ],
    bodyHeading: "보도 내용 요약",
    relatedLinks: [
      { href: "/about#awards", label: "수상 기록" },
      { href: "/명례산업단지법인등기", label: "명례산업단지 법인등기" },
      { href: "/강의이력", label: "강의 이력" },
      { href: "/about", label: "법무사 소개" },
    ],
  },
  {
    slug: "busan-mbc-news-fuel-price-relief-expert",
    source: "부산 MBC NEWS",
    title: "부산 MBC NEWS 전문가 출연",
    publishedAt: "2026-06-24T00:00:00",
    publishedAtDisplay: "2026.06.24",
    topic: "고유가 피해지원금 제도",
    image: siteImages.press.mbcInterview260624,
    originalUrl: "https://youtu.be/QNJ1Wn9gcxs",
    seoDescription:
      "부산 MBC NEWS 고유가 피해지원금 제도 관련 전문가 촬영. 안윤정 법무사 출연.",
    paragraphs: [
      "안윤정 법무사가 부산 MBC NEWS의 고유가 피해지원금 제도 관련 보도에 전문가로 출연했습니다. 방송 영상은 YouTube에서 볼 수 있습니다.",
      "고유가 피해지원금의 대상과 신청 방법은 이 사무소가 아니라 주소지 행정복지센터나 해당 제도를 운영하는 기관에 문의하시면 됩니다.",
    ],
    bodyHeading: "출연 내용",
    relatedLinks: [
      { href: "/media", label: "언론·활동" },
      { href: "/about", label: "법무사 소개" },
      { href: "/contact", label: "상담 신청" },
    ],
  },
  {
    slug: "busan-ilbo-bar-association-64th-general-assembly",
    source: "부산일보",
    title: "부산지방법무사회 제64회 정기총회 개최",
    publishedAt: "2026-06-08T14:53:00",
    publishedAtDisplay: "2026-06-08 14:53",
    reporter: "김동주 기자",
    image: siteImages.press.busanIlbo260608,
    originalUrl:
      "https://www.busan.com/view/busan/view.php?code=2026060813093104520",
    seoDescription:
      "부산지방법무사회 제64회 정기총회 개최. 안윤정 법무사 대한법무사협회 표창 수상.",
    paragraphs: [
      "부산일보가 부산지방법무사회 제64회 정기총회 소식을 보도했습니다. 이 자리에서 다옴법무사사무소 안윤정 법무사가 대한법무사협회 표창패를 받았습니다.",
      "총회에서는 공익활동에 기여한 회원 등에 대한 시상과 결산·예산안 의결이 진행됐습니다. 자세한 내용은 부산일보 원문에서 확인할 수 있습니다.",
    ],
    bodyHeading: "보도 내용 요약",
    relatedLinks: [
      { href: "/about#awards", label: "수상 기록" },
      { href: "/media/weeklypeople-youth-judicial-scrivener-ahn", label: "주간인물 인터뷰" },
      { href: "/about", label: "법무사 소개" },
    ],
  },
  {
    slug: "kukje-sinmun-bar-association-64th-general-assembly",
    source: "국제신문",
    title: "부산지방법무사회 정기총회 “공익 법률서비스 확대 강화”",
    publishedAt: "2026-06-03T23:26:00",
    publishedAtDisplay: "2026-06-03 23:26",
    reporter: "임훈 기자",
    image: siteImages.press.kukjeSinmun260603,
    originalUrl:
      "https://www.kookje.co.kr/news2011/asp/newsbody.asp?code=2100&key=20260604.22017000978",
    seoDescription:
      "부산지방법무사회 제64회 정기총회. 공익 법률서비스 확대 강화. 안윤정 법무사 대한법무사협회 표창.",
    paragraphs: [
      "국제신문이 2026년 5월 28일 동래구 농심호텔에서 열린 부산지방법무사회 제64회 정기총회를 보도했습니다. 안윤정 법무사는 시상식에서 대한법무사협회 표창을 받았습니다.",
      "기사는 공익 법률서비스를 넓히겠다는 부산지방법무사회의 계획을 중심으로 다룹니다. 자세한 내용은 국제신문 원문에서 확인할 수 있습니다.",
    ],
    bodyHeading: "보도 내용 요약",
    relatedLinks: [
      { href: "/about#awards", label: "수상 기록" },
      { href: "/media/busan-ilbo-bar-association-64th-general-assembly", label: "부산일보 보도" },
      { href: "/about", label: "법무사 소개" },
    ],
  },
  {
    slug: "beopryul-sinmun-bar-association-64th-general-assembly",
    source: "법률신문",
    title: "부산지방법무사회, 제64회 정기총회 개최",
    publishedAt: "2026-06-02T20:53:00",
    publishedAtDisplay: "2026.06.02 20:53",
    reporter: "안재명 기자",
    image: siteImages.press.beopryulSinmun260602,
    originalUrl: "https://www.lawtimes.co.kr/news/articleView.html?idxno=221506",
    seoDescription:
      "부산지방법무사회 제64회 정기총회 개최. 안윤정 법무사 대한법무사협회 표창패 수상.",
    paragraphs: [
      "법률신문이 부산지방법무사회 제64회 정기총회 개최 소식을 전했습니다. 총회는 2026년 5월 28일 부산 온천동 농심호텔에서 열렸습니다.",
      "안윤정 법무사는 이날 유공자 시상에서 대한법무사협회 표창패를 받았습니다. 자세한 내용은 법률신문 원문에서 확인할 수 있습니다.",
    ],
    bodyHeading: "보도 내용 요약",
    relatedLinks: [
      { href: "/about#awards", label: "수상 기록" },
      { href: "/media/kukje-sinmun-bar-association-64th-general-assembly", label: "국제신문 보도" },
      { href: "/about", label: "법무사 소개" },
    ],
  },
];

export function getAllPressArticles(): PressArticle[] {
  return [...pressArticles].sort(
    (a, b) =>
      new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
  );
}

export function getPressArticle(slug: string): PressArticle | undefined {
  const key = normalizeRouteSlug(slug);
  return pressArticles.find((article) => normalizeRouteSlug(article.slug) === key);
}

export function getPressArticleSlugs(): string[] {
  return pressArticles.map((article) => article.slug);
}

export function getPressArticleHref(slug: string): string {
  return `/media/${slug}`;
}
