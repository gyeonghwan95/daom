/** 강의 이력 주제 칩이 가리킬 기존 안내. 키워드가 분명할 때만 연결한다. */
const TOPIC_RULES: Array<{ test: RegExp; href: string }> = [
  { test: /등기부등본|등기부/, href: "/등기부등본보는법" },
  { test: /전입신고|확정일자/, href: "/situations/전입신고-확정일자-없음" },
  { test: /전세사기|전세·월세|전월세|주거 계약|첫 자취|첫 집/, href: "/전세사기예방교육" },
  { test: /미성년자/, href: "/부산청소년법률교육" },
  { test: /상속/, href: "/situations/parent-passed-away" },
  { test: /법인설립|법인 등기|법인등기/, href: "/부산법인설립등기" },
  { test: /내용증명|미수금|채권/, href: "/부산기업채권관리" },
  { test: /디지털|온라인|SNS/, href: "/디지털법률교육" },
  { test: /진로|직업/, href: "/법무사진로특강" },
  { test: /창업/, href: "/창업법률교육" },
  { test: /청년/, href: "/청년생활법률특강" },
  { test: /생활법률/, href: "/법률강의" },
];

export function lectureTopicHref(topic: string): string | undefined {
  return TOPIC_RULES.find((rule) => rule.test.test(topic))?.href;
}
