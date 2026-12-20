/**
 * 본문 기한·절차 문장의 법적 근거(조문) — 문장 끝 "근거" 표시를 누르면 조문 요약과 국가법령정보센터 원문 링크가 뜬다(2026-12-20).
 *
 * 왜: 법률 정보를 읽는 사람은 "이 말이 맞나"를 가장 걱정한다. 근거 조문을 그 자리에서 확인하게 하면 글 전체의 신뢰가 올라간다.
 * 규칙: 확인한 조문만 넣는다. 요약은 조문의 뜻을 쉬운 말로 줄인 것이고, 판단·자문처럼 읽히는 말은 쓰지 않는다.
 * 자료실 안내(src/data/resources/guides.ts의 SRC)와 같은 조문을 쓴다.
 */

export type LawRef = {
  id: string;
  /** 법령 이름(국가법령정보센터 검색 이름과 같게) */
  law: string;
  /** 표시용 조문 — "제1019조 제1항" */
  article: string;
  /** 원문 링크에 넘기는 조문 — "제1019조" */
  jo: string;
  /** 조문 제목 */
  heading: string;
  /** 쉬운 말 요약 */
  summary: string;
  /** 문장이 이 조문을 말하는지 — 모두 맞아야 한다 */
  when: RegExp[];
  /** 같은 문장에 있으면 이 조문이 아니다 */
  not?: RegExp;
};

export const lawUrl = (law: string, jo: string) =>
  `https://www.law.go.kr/LSW/lsLinkProc.do?lsNm=${encodeURIComponent(law)}&joLnkStr=${encodeURIComponent(jo)}&mode=11`;

/** 순서가 우선순위다 — 한 문장이 여러 규칙에 맞으면 앞의 것을 쓴다 */
export const LAW_REFS: LawRef[] = [
  {
    id: "renounce",
    law: "민법",
    article: "제1019조 제1항",
    jo: "제1019조",
    heading: "승인, 포기의 기간",
    summary:
      "상속인은 상속이 시작된 것을 안 날부터 3개월 안에 단순승인·한정승인·상속포기 중 하나를 할 수 있습니다. 이해관계인이나 검사가 청구하면 가정법원이 이 기간을 늘릴 수 있습니다.",
    when: [/상속\s?포기|한정\s?승인/, /3\s?개월|석\s?달/],
    // 특별한정승인(제1019조 제3항)은 기간 기준이 달라 이 요약을 붙이지 않는다
    not: /특별\s?한정\s?승인|채무\s?초과/,
  },
  {
    id: "gift-tax",
    law: "지방세법",
    article: "제20조 제1항",
    jo: "제20조",
    heading: "신고 및 납부",
    summary:
      "상속이 아닌 무상취득(증여 등)은 취득일이 속하는 달의 말일부터 3개월 안에 취득세를 신고·납부해야 합니다.",
    when: [/증여/, /취득세/, /3\s?개월/],
  },
  {
    id: "inherit-tax",
    law: "지방세법",
    article: "제20조 제1항",
    jo: "제20조",
    heading: "신고 및 납부",
    summary:
      "상속으로 취득한 부동산은 상속개시일이 속하는 달의 말일부터 6개월(외국에 주소를 둔 상속인이 있으면 9개월) 안에 취득세를 신고·납부해야 합니다.",
    when: [/상속/, /취득세/, /6\s?개월/],
  },
  {
    id: "sale-tax",
    law: "지방세법",
    article: "제20조 제1항",
    jo: "제20조",
    heading: "신고 및 납부",
    summary: "상속·증여가 아닌 취득(매매, 신축 등)은 취득한 날부터 60일 안에 취득세를 신고·납부해야 합니다.",
    when: [/취득세/, /60\s?일/],
    not: /상속|증여/,
  },
  {
    id: "sale-registration",
    law: "부동산등기 특별조치법",
    article: "제2조 제1항",
    jo: "제2조",
    heading: "소유권이전등기등 신청의무",
    summary:
      "매매처럼 서로 대가를 주고받는 계약은 대가 지급이 끝난 날(보통 잔금일)부터, 증여처럼 한쪽만 의무를 지는 계약은 계약의 효력이 생긴 날부터 60일 안에 소유권이전등기를 신청해야 합니다. 정당한 이유 없이 늦으면 같은 법 제11조에 따라 과태료 대상이 됩니다.",
    when: [/등기/, /60\s?일/, /잔금|매매|소유권\s?이전/],
    not: /취득세|선박|자동차|건설기계/,
  },
  {
    id: "head-office",
    law: "상법",
    article: "제182조 제1항",
    jo: "제182조",
    heading: "본점, 지점의 이전등기",
    summary:
      "회사가 본점을 옮기면 2주 안에 옛 소재지에서는 새 소재지와 이전 날짜를, 새 소재지에서는 정해진 등기사항을 등기해야 합니다. 주식회사에도 제317조 제4항으로 적용됩니다.",
    // "본점 소재지에서 2주 안에 변경등기"는 제183조 — 옮긴다는 말이 있을 때만 이 조문
    when: [/본점\s?(?:을\s?|의\s?)?(?:이전|옮)/, /2\s?주/],
    not: /제183조/,
  },
  {
    id: "officer-change",
    law: "상법",
    article: "제183조",
    jo: "제183조",
    heading: "변경등기",
    summary:
      "등기한 사항(임원 등)이 바뀌면 본점 소재지에서 2주 안에 변경등기를 해야 합니다. 주식회사에도 제317조 제4항으로 적용되고, 등기를 게을리하면 제635조에 따라 500만원 이하의 과태료 대상이 됩니다.",
    // '이사'만으로는 이사(移徙)와 헷갈린다 — 임원 변경을 뜻하는 말만 본다
    when: [/임원|대표\s?이사|이사\s?(?:변경|선임|취임|사임|중임|퇴임)|임기|중임|취임|사임|퇴임|변경\s?등기|등기\s?사항이\s?(?:바뀌|변경)/, /2\s?주/],
  },
  {
    id: "lease-order",
    law: "주택임대차보호법",
    article: "제3조의3",
    jo: "제3조의3",
    heading: "임차권등기명령",
    summary:
      "임대차가 끝났는데 보증금을 돌려받지 못한 임차인은 주택 소재지 관할 법원에 임차권등기명령을 신청할 수 있습니다. 임차권등기가 되면 이사를 가도 이미 얻은 대항력과 우선변제권이 유지됩니다.",
    // 업무 이름만 늘어놓은 문장은 빼고, 보증금·임대차 이야기를 하는 문장에만
    when: [/임차권\s?등기\s?명령/, /보증금|임대차|대항력|우선\s?변제|이사|전출/],
  },
  {
    id: "lease-opposability",
    law: "주택임대차보호법",
    article: "제3조 제1항",
    jo: "제3조",
    heading: "대항력 등",
    summary: "주택을 넘겨받고(입주) 주민등록(전입신고)을 마치면 그다음 날부터 제3자에게 임차권을 주장할 수 있는 대항력이 생깁니다.",
    // 대항력이 생기는 때(인도+전입 다음 날)를 말하는 문장만 — 임차권등기로 '유지'되는 이야기는 제3조의3
    when: [/대항력/, /전입|주민등록/, /다음\s?날|익일/],
  },
  {
    id: "special-agent",
    law: "민법",
    article: "제921조 제1항",
    jo: "제921조",
    heading: "친권자와 그 자간 또는 수인의 자간의 이해상반행위",
    summary:
      "친권자와 미성년 자녀의 이해가 부딪치는 행위(예: 함께 상속인이 된 상속재산분할협의)를 하려면 법원에 자녀의 특별대리인 선임을 청구해야 합니다.",
    when: [/특별\s?대리인/, /미성년|친권|이해|자녀/],
  },
  {
    id: "payment-order",
    law: "민사소송법",
    article: "제470조 제1항",
    jo: "제470조",
    heading: "이의신청의 효력",
    summary: "채무자가 지급명령을 송달받은 날부터 2주 안에 이의신청을 하면, 지급명령은 그 범위에서 효력을 잃습니다.",
    when: [/지급\s?명령/, /2\s?주|14\s?일/],
  },
  {
    id: "inheritance-tax",
    law: "상속세 및 증여세법",
    article: "제67조 제1항",
    jo: "제67조",
    heading: "상속세 과세표준신고",
    summary:
      "상속세는 상속개시일이 속하는 달의 말일부터 6개월(피상속인이나 상속인이 외국에 주소를 둔 경우 9개월) 안에 신고해야 합니다.",
    when: [/상속세/, /6\s?개월/],
    not: /취득세/,
  },
];

export const LAW_REF_BY_ID: Record<string, LawRef> = Object.fromEntries(LAW_REFS.map((ref) => [ref.id, ref]));

/** 문장 단위로 나눠, 아직 쓰지 않은 규칙 중 처음 맞는 것을 찾는다 */
export function findLawRef(text: string, used: ReadonlySet<string>): LawRef | null {
  const sentences = text.split(/(?<=[.!?다요])\s+/);
  for (const ref of LAW_REFS) {
    if (used.has(ref.id)) continue;
    // 같은 조문(지방세법 제20조 등)을 한 페이지에 두 번 붙이지 않는다
    if (used.has(`${ref.law}|${ref.jo}`)) continue;
    const hit = sentences.some(
      (sentence) => ref.when.every((re) => re.test(sentence)) && !(ref.not && ref.not.test(sentence)),
    );
    if (hit) return ref;
  }
  return null;
}
