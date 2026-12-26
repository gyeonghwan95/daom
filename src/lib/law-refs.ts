import lawTexts from "@/data/law-texts.json" with { type: "json" };

/**
 * 본문 기한·절차 문장의 법적 근거(조문) — 문장 끝 "근거" 단추를 누르면 조문 원문이 옆에 열린다(LawRefEnhancer, 2026-12-25 대조 렌즈로 바꿈).
 *
 * 규칙
 * - 원문은 src/data/law-texts.json(저장소에 받아 둔 국가법령정보센터 원문에서 스크립트로 잘라 낸 것)만 쓴다. 원문이 없는 조문은 여기에 넣지 않는다.
 *   그래서 부동산등기 특별조치법 제2조, 주택임대차보호법 제3조·제3조의3, 상속세 및 증여세법 제67조는 뺐다(받아 둔 원문이 없다).
 * - 풀이·판단을 덧붙이지 않는다. 문장과 조문에 똑같이 나오는 말만 짝지어 색으로 잇는다.
 *   "3개월"과 "3월", "2주"와 "2주일"은 같은 기간을 적는 방식만 다른 것이라 짝으로 본다.
 */

export type LawText = {
  law: string;
  /** 원문 링크에 넘기는 조문 — "제1019조" */
  jo: string;
  /** 표시용 조문 — "제1019조 제1항" */
  article: string;
  heading: string;
  effective: string;
  checked: string;
  file: string;
  paragraphs: string[];
};

export type LawTextId = keyof typeof lawTexts;
export const LAW_TEXTS = lawTexts as Record<LawTextId, LawText>;

/** 같은 말 짝 — say는 본문 문장, law는 조문 글자 그대로 */
export type LawPair = { say: RegExp; law: string };

export type LawRef = {
  id: string;
  /** 법령 이름(국가법령정보센터 검색 이름과 같게) */
  law: string;
  jo: string;
  /** 함께 보여 줄 원문(첫 번째가 단추에 적히는 조문) */
  texts: LawTextId[];
  pairs: LawPair[];
  /** 문장이 이 조문을 말하는지 — 모두 맞아야 한다 */
  when: RegExp[];
  /** 같은 문장에 있으면 이 조문이 아니다 */
  not?: RegExp;
};

export const lawUrl = (law: string, jo: string) =>
  `https://www.law.go.kr/LSW/lsLinkProc.do?lsNm=${encodeURIComponent(law)}&joLnkStr=${encodeURIComponent(jo)}&mode=11`;

const same = (word: string): LawPair => ({ say: new RegExp(word), law: word });

/** 순서가 우선순위다 — 한 문장이 여러 규칙에 맞으면 앞의 것을 쓴다 */
export const LAW_REFS: LawRef[] = [
  {
    id: "special-limited",
    law: "민법",
    jo: "제1019조",
    texts: ["civil-1019-3"],
    pairs: [{ say: /3\s?개월/, law: "3개월" }, { say: /한정\s?승인/, law: "한정승인" }, same("중대한 과실"), same("안 날"), same("초과")],
    when: [/특별\s?한정\s?승인/, /3\s?개월/],
  },
  {
    id: "renounce",
    law: "민법",
    jo: "제1019조",
    texts: ["civil-1019-1"],
    pairs: [{ say: /3\s?개월|석\s?달/, law: "3월" }, { say: /한정\s?승인/, law: "한정승인" }, same("포기"), same("안 날"), same("가정법원")],
    when: [/상속\s?포기|한정\s?승인/, /3\s?개월|석\s?달/],
    // 특별한정승인(제1019조 제3항)은 기간 기준이 달라 위 규칙에서만 다룬다
    not: /특별\s?한정\s?승인|채무\s?초과/,
  },
  {
    id: "deemed-acceptance",
    law: "민법",
    jo: "제1026조",
    texts: ["civil-1026"],
    pairs: [{ say: /단순\s?승인/, law: "단순승인" }, same("처분"), same("상속재산"), same("은닉"), same("부정소비")],
    when: [/단순\s?승인/, /처분|은닉|부정\s?소비/],
  },
  {
    id: "gift-tax",
    law: "지방세법",
    jo: "제20조",
    texts: ["localtax-20-1"],
    pairs: [{ say: /3\s?개월/, law: "3개월" }, same("취득세"), same("증여"), same("말일")],
    when: [/증여/, /취득세/, /3\s?개월/],
  },
  {
    id: "inherit-tax",
    law: "지방세법",
    jo: "제20조",
    texts: ["localtax-20-1"],
    pairs: [{ say: /6\s?개월/, law: "6개월" }, same("취득세"), { say: /9\s?개월/, law: "9개월" }, same("말일"), same("상속개시일")],
    when: [/상속/, /취득세/, /6\s?개월/],
  },
  {
    id: "sale-tax",
    law: "지방세법",
    jo: "제20조",
    texts: ["localtax-20-1"],
    pairs: [{ say: /60\s?일/, law: "60일" }, same("취득세"), same("취득한 날"), same("신고"), same("납부")],
    when: [/취득세/, /60\s?일/],
    not: /상속|증여/,
  },
  {
    id: "head-office",
    law: "상법",
    jo: "제182조",
    texts: ["commercial-182", "commercial-317-4"],
    pairs: [{ say: /2\s?주(?:일)?/, law: "2주일" }, same("본점"), same("이전"), same("소재지")],
    // "본점 소재지에서 2주 안에 변경등기"는 제183조 — 옮긴다는 말이 있을 때만 이 조문
    when: [/본점\s?(?:을\s?|의\s?)?(?:이전|옮)/, /2\s?주/],
    not: /제183조/,
  },
  {
    id: "officer-change",
    law: "상법",
    jo: "제183조",
    texts: ["commercial-183", "commercial-317-4"],
    pairs: [{ say: /2\s?주(?:일)?/, law: "2주일" }, { say: /변경\s?등기/, law: "변경등기" }, same("본점"), same("소재지")],
    // '이사'만으로는 이사(移徙)와 헷갈린다 — 임원 변경을 뜻하는 말만 본다
    when: [/임원|대표\s?이사|이사\s?(?:변경|선임|취임|사임|중임|퇴임)|임기|중임|취임|사임|퇴임|변경\s?등기|등기\s?사항이\s?(?:바뀌|변경)/, /2\s?주/],
  },
  {
    id: "special-agent",
    law: "민법",
    jo: "제921조",
    texts: ["civil-921"],
    pairs: [{ say: /특별\s?대리인/, law: "특별대리인" }, same("친권자"), same("이해상반"), same("선임"), same("법원")],
    when: [/특별\s?대리인/, /미성년|친권|이해|자녀/],
  },
  {
    id: "payment-order",
    law: "민사소송법",
    jo: "제470조",
    texts: ["civilproc-470"],
    pairs: [{ say: /2\s?주/, law: "2주" }, { say: /이의\s?신청/, law: "이의신청" }, { say: /지급\s?명령/, law: "지급명령" }, same("송달"), same("효력")],
    when: [/지급\s?명령/, /2\s?주|14\s?일/],
  },
  {
    id: "lost-deed",
    law: "부동산등기법",
    jo: "제51조",
    texts: ["regact-51"],
    pairs: [same("등기필정보"), same("출석"), same("공증"), same("법무사"), same("등기소")],
    when: [/등기필정보|권리증/, /출석|공증|확인서면|확인정보/, /없|분실|잃/],
  },
  {
    id: "certificate-validity",
    law: "부동산등기규칙",
    jo: "제62조",
    texts: ["regrule-62"],
    pairs: [{ say: /3\s?개월/, law: "3개월" }, same("인감증명"), same("발행일"), same("주민등록표"), same("가족관계등록사항별증명서")],
    when: [/인감증명|주민등록표|주민등록\s?[등초]본|가족관계/, /3\s?개월/, /발행|발급/],
  },
];

export const LAW_REF_BY_ID: Record<string, LawRef> = Object.fromEntries(LAW_REFS.map((ref) => [ref.id, ref]));

/** 아직 쓰지 않은 규칙 중 처음 맞는 것과 그 문장 번호 */
export function matchLawRef(sentences: string[], used: ReadonlySet<string>, refs: LawRef[] = LAW_REFS): { ref: LawRef; index: number } | null {
  for (const ref of refs) {
    // 같은 조문(지방세법 제20조 등)을 한 페이지에 두 번 붙이지 않는다
    if (used.has(ref.id) || used.has(`${ref.law}|${ref.jo}`)) continue;
    const index = sentences.findIndex((sentence) => ref.when.every((re) => re.test(sentence)) && !ref.not?.test(sentence));
    if (index >= 0) return { ref, index };
  }
  return null;
}

/** 문장에 실제로 나오는 짝만 */
export function pairsInSentence(ref: LawRef, sentence: string): LawPair[] {
  const all = ref.texts.flatMap((id) => LAW_TEXTS[id].paragraphs).join("\n");
  return ref.pairs.filter((pair) => pair.say.test(sentence) && all.includes(pair.law));
}

/** 조문 한 덩어리를 색칠할 조각으로 나눈다 — 이어 붙이면 원문 그대로다 */
export function toneRuns(paragraph: string, pairs: LawPair[]): { text: string; tone: number | null }[] {
  if (!pairs.length) return [{ text: paragraph, tone: null }];
  const order = pairs.map((pair, tone) => ({ law: pair.law, tone })).sort((a, b) => b.law.length - a.law.length);
  // "13월"처럼 숫자가 앞에 더 붙은 자리는 다른 말이다
  const pattern = new RegExp(order.map(({ law }) => `${/^\d/.test(law) ? "(?<!\\d)" : ""}${law}`).join("|"), "g");
  const out: { text: string; tone: number | null }[] = [];
  let from = 0;
  for (const m of paragraph.matchAll(pattern)) {
    if (m.index > from) out.push({ text: paragraph.slice(from, m.index), tone: null });
    out.push({ text: m[0], tone: order.find(({ law }) => law === m[0])?.tone ?? null });
    from = m.index + m[0].length;
  }
  if (from < paragraph.length) out.push({ text: paragraph.slice(from), tone: null });
  return out;
}
