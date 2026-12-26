/**
 * 내 상황(2026-12-25) — 본문의 조건 문장("미성년 상속인이 있는 경우", "대출이 남아 있으면")과 표의 행을
 * 고객이 고른 상황과 맞춰 보는 목록. DOM을 모르는 순수 모듈이라 화면과 회귀 검사(tests/my-situation.spec.mjs)가 같이 쓴다.
 *
 * - 목록은 실제 본문 조건 문장을 세어 자주 나오는 것만 넣었다. 화면에는 그 페이지에 맞는 문장이나 행이 있는 상황만 보인다.
 * - label은 고객이 고르는 말, note는 상담 메모에 들어가는 말이다. 둘 다 사실만 적고 판단하는 말은 쓰지 않는다.
 * - when은 조건 부분(clauseOf)에만 맞춰 본다 — "해외 거주 상속인이 있으면 근저당 서류도…"를 '대출'로 읽지 않게.
 */

export type MySituationId =
  | "minor"
  | "abroad"
  | "debt"
  | "late"
  | "unreachable"
  | "disagree"
  | "will"
  | "loan"
  | "tenant"
  | "shared"
  | "lostDeed"
  | "farmland"
  | "unregistered"
  | "gift"
  | "crossRegion"
  | "smallCompany"
  | "foreigner"
  | "moving"
  | "seized"
  | "selfEmployed"
  | "noIncome"
  | "buyer"
  | "seller";

export type MySituationOption = {
  id: MySituationId;
  label: string;
  note: string;
  when: RegExp;
  not?: RegExp;
  /** 표에서만 맞춰 본다 — "매도인이 협조하지 않는 경우"는 파는 분이 아니라 사는 분이 읽을 문장이라 조건 문장으로는 가릴 수 없다 */
  tableOnly?: boolean;
};

export const MY_SITUATIONS: MySituationOption[] = [
  { id: "debt", label: "빚이 더 많을 수 있어요", note: "빚이 재산보다 많을 수 있음", when: /빚이|채무가|부채가|채무\s?초과|채무 규모|빚·|채무·보증/, not: /채무자|피담보|채무가 거의 없/ },
  { id: "late", label: "기한이 지났어요", note: "기한이 지났거나 지났을 수 있음", when: /(?:기한|기간|3개월|2주|60일|만료일)(?:이|을|가|은)?\s?(?:이미 |모두 )?(?:지났|지난|지나|넘긴|넘겼|넘기|넘은|놓친|놓쳤|놓치|경과)|늦어진|지연된/, not: /(?:발급일|발행일|고지된 날)[^.]{0,20}지나/ },
  { id: "minor", label: "미성년자가 있어요", note: "미성년 상속인·당사자가 있음", when: /미성년/ },
  { id: "abroad", label: "해외에 사는 사람이 있어요", note: "해외에 사는 상속인·당사자가 있음", when: /해외(?: |·|에|거주|체류)|재외국민|외국에 (?:주소|거주|사는|계신)|국외/, not: /해외 (?:사무소|법인|투자)/ },
  { id: "unreachable", label: "연락이 안 되는 사람이 있어요", note: "연락이 안 되는 상속인·당사자가 있음", when: /연락(?:두절|이 (?:안|끊|닿지|되지)| 안 되)|행방|소재(?:를|가) (?:알|불)|실종/, not: /임대인과 연락/ },
  { id: "disagree", label: "협의가 안 되고 있어요", note: "당사자 사이 협의가 안 되고 있음", when: /협의가 (?:안|되지|어렵|어려|늦|길어)|합의가 (?:안|되지|어렵)|의견이 (?:다르|갈|엇|맞지)|동의하지 않|협조하지 않|협조가 (?:어렵|안)|반대하/ },
  { id: "will", label: "유언이 있어요", note: "유언이 있음", when: /유언|유증/, not: /유언집행자|유증·상속/ },
  { id: "loan", label: "대출·근저당이 있어요", note: "부동산에 대출·근저당이 있음", when: /대출|근저당|저당권|담보/, not: /대출\s?(?:사기|채무가)|무담보|담보공탁|소송비용 담보|담보권리자|담보제공|근저당권자|저당권자|담보사유|담보권 자체/ },
  { id: "tenant", label: "세입자가 있어요", note: "세입자·임대차가 있음", when: /세입자|임차인|임대차|임대 중|전세가 |전세·월세|보증금 승계|점유자/, not: /임차인이라면|임차인 입장|임대차\s?계약서|임대차 신고/ },
  { id: "shared", label: "공동명의예요", note: "공동명의 또는 지분 소유", when: /공동명의|공유자|공유\s?지분|지분만|지분을|지분이|일부 지분/ },
  { id: "lostDeed", label: "등기권리증이 없어요", note: "등기권리증(등기필정보)이 없음", when: /(?:권리증|등기필\S*|등기필정보)[^.]{0,12}(?:없|분실|잃|못 찾)|분실/ },
  { id: "farmland", label: "농지·임야가 있어요", note: "농지·임야가 포함됨", when: /농지|임야|과수원|전답|(?<![가-힣])산지/ },
  { id: "unregistered", label: "미등기 건물이에요", note: "미등기 건물이거나 대장과 등기가 다름", when: /미등기|무허가|등기가 없는|등기부가 없|대장(?:과|이) [^.]{0,14}(?:다르|다른|맞지|없)/ },
  { id: "gift", label: "가족에게 증여해요", note: "가족 사이 증여", when: /증여/, not: /증여세|증여처럼|증여인지/ },
  { id: "crossRegion", label: "다른 관할로 옮겨요", note: "본점을 다른 관할로 옮김", when: /관할(?:이|을)? (?:바뀌|달라|다른|외|밖)|다른 (?:시|도|시·도|지역|관할)[^.]{0,8}(?:이전|옮)|부산 밖으로|타\s?지역으로/ },
  { id: "smallCompany", label: "1인·소규모 회사예요", note: "1인 회사이거나 자본금 10억 원 미만", when: /1인 (?:회사|법인|주주|이사|주식)|이사가 (?:1|한|2|두)\s?명|10억 원 미만|소규모 (?:회사|법인)/ },
  { id: "foreigner", label: "외국인이 있어요", note: "외국인 임원·주주·당사자가 있음", when: /외국인|외국 국적|외국 회사|외국법인/ },
  { id: "moving", label: "이사를 가야 해요", note: "보증금을 받기 전에 이사 예정", when: /이사(?:를 (?:가|해|앞|나|미)|해야|하고| 가| 계획| 예정|·전출|\(전출)|전출/ },
  { id: "seized", label: "압류·경매가 걸려 있어요", note: "압류·가압류·경매가 걸려 있음", when: /압류|추심|경매/, not: /압류금지|가압류 신청|가압류 말소와/ },
  { id: "selfEmployed", label: "개인사업을 해요", note: "개인사업자", when: /개인사업|자영업|사업자(?:라면|인|의|로|이)|영업소득/ },
  { id: "noIncome", label: "소득이 없거나 적어요", note: "소득이 없거나 일정하지 않음", when: /소득이 (?:없|적|부족|일정하지|불규칙|줄)|무직|실직|변제할 여력|갚을 능력/ },
  { id: "buyer", label: "사는 쪽이에요", note: "부동산을 사는 쪽(매수인)", when: /매수인|사는 (?:분|쪽|사람)/, not: /매도인·매수인|매수인·매도인/, tableOnly: true },
  { id: "seller", label: "파는 쪽이에요", note: "부동산을 파는 쪽(매도인)", when: /매도인|파는 (?:분|쪽|사람)/, not: /매도인·매수인|매수인·매도인/, tableOnly: true },
];

export const MY_SITUATION_BY_ID = Object.fromEntries(MY_SITUATIONS.map((item) => [item.id, item])) as Record<MySituationId, MySituationOption>;

export function isMySituationId(value: unknown): value is MySituationId {
  return typeof value === "string" && Object.hasOwn(MY_SITUATION_BY_ID, value);
}

/** 조건을 말하는 자리 — "~인 경우", "~라면", "~있으면" */
const CONDITION = /(?:경우(?:에는|에도|에|는|라면|이면|도|(?=[ ,·])|$)|(?:이|라|다|으|있|없|하|되|나|가|오|지|기|르|리|치|우|크|두|쓰|려|내|남|않|많|적|같|갈|갖|받|넘|찾|맡)면(?=[ ,.·]|$)|(?:할|인|한|된|있을|없을|지난|남은) 때(?:는|에는|,| ))/g;
/** 조건이 아니라 말투인 것 — "보면", "예를 들면", "가능하면" */
const NOT_CONDITION = /(?:^|\s)(?:이|그|대부분의|많은|일반적인|보통의) 경우$|(?:보|들|말하|바꾸어 말하|가능하|필요하|원하시|되도록이|왜냐하|괜찮으시|궁금하시)면$|경우가|경우도 (?:있|많)/;

/** 조건 하나에서 되돌아보는 글자 수 — 긴 문장 앞쪽의 상관없는 말까지 조건으로 읽지 않게 */
const REACH = 42;

/**
 * 문장에서 조건을 말하는 부분만 이어 붙인다 — 조건 문장이 아니면 null.
 * "…한 경우 …하려는 경우 …하는 경우"처럼 마침표 없이 늘어놓은 대상 목록은 조건 문장이 아니다.
 */
export function clauseOf(sentence: string): string | null {
  if (/경우$/.test(sentence.trim()) && (sentence.match(/경우/g)?.length ?? 0) > 1) return null;
  CONDITION.lastIndex = 0;
  const parts: string[] = [];
  let from = 0;
  for (let m = CONDITION.exec(sentence); m; m = CONDITION.exec(sentence)) {
    const until = m.index + m[0].length;
    const clause = sentence.slice(Math.max(from, until - REACH), until).trim();
    from = until;
    if (clause.length > 3 && !NOT_CONDITION.test(clause.slice(-14))) parts.push(clause);
  }
  return parts.length ? parts.join(" / ") : null;
}

const matches = (option: MySituationOption, text: string) => option.when.test(option.not ? text.replace(new RegExp(option.not.source, "g"), " ") : text);

/** 조건 문장이 말하는 상황들 — 조건 문장이 아니거나 목록에 없는 조건이면 빈 배열 */
export function situationsOfSentence(sentence: string): MySituationId[] {
  const clause = clauseOf(sentence);
  if (!clause) return [];
  return MY_SITUATIONS.filter((option) => !option.tableOnly && matches(option, clause)).map((option) => option.id);
}

/** 표의 줄 이름(첫 칸)이나 칸 제목이 말하는 상황 */
export function situationsOfRow(label: string): MySituationId[] {
  const text = label.trim();
  // "상속·매매·증여·근저당"처럼 업무를 모두 늘어놓은 행은 한 상황의 행이 아니다
  if (text.length < 2 || text.length > 60 || (text.match(/·/g)?.length ?? 0) >= 3) return [];
  return MY_SITUATIONS.filter((option) => matches(option, text)).map((option) => option.id);
}

/** 표의 칸 제목 — "매수인 | 매도인"처럼 짧은 이름일 때만(문장처럼 긴 제목은 한 상황의 칸이 아니다) */
export function situationsOfColumn(label: string): MySituationId[] {
  const text = label.trim();
  return text.length <= 14 && !/·|와 |과 |것$|할 일/.test(text) ? situationsOfRow(text) : [];
}
