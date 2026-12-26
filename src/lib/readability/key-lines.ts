/**
 * 읽는 만큼 그어지는 핵심 밑줄(2026-12-25) — 본문 문장 가운데 밑줄을 그을 문장을 고른다.
 * DOM을 모르는 순수 함수라 브라우저(KeyLines.tsx)와 회귀 검사(tests/key-lines.spec.mjs)가 같이 쓴다.
 *
 * 고르는 기준
 * - 첫 화면 '핵심 요약'의 확인 항목과 가장 잘 맞는 본문 문장(요약 ↔ 본문 연결) — 맞는 정도는 부르는 쪽이 준다(matcher).
 * - 놓치면 불이익이 있는 문장(기한이 지나면·과태료·단순승인 …) → 붉은 인주 밑줄(kind "risk").
 * - 기한·관할·"A가 아니라 B" 같이 판단을 가르는 사실 문장 → 금빛 밑줄(kind "core").
 * - 사무소 안내 문장(상담·문의·안내해 드립니다·정리돼 있습니다)과 동네 소개 문장은 긋지 않는다 — 법·절차 사실에만 긋는다.
 * - 한 페이지 5개까지, 한 문단 1개, 한 소제목 아래 2개까지. 화면에는 글 순서대로 번호를 매긴다.
 */

import type { AskGroup } from "./page-ask";

export type KeyLineKind = "core" | "risk";

export type KeySentence = { start: number; end: number; text: string };

export type KeyBlock = {
  /** 몇 번째 소제목(h2) 아래인지 — 한 곳에 몰리지 않게 */
  section: number;
  /** 밑줄을 그을 수 있는 문장들(감쌀 수 없는 문장은 부르는 쪽이 미리 뺀다) */
  sentences: KeySentence[];
};

export type KeyLinePick = {
  block: number;
  sentence: KeySentence;
  kind: KeyLineKind;
  score: number;
  /** 이어진 요약 항목 번호(0부터), 없으면 null */
  summary: number | null;
};

/** 요약 항목 i와 문장이 얼마나 맞는지 — 0이면 맞지 않음 */
export type SummaryMatcher = (summaryIndex: number, text: string) => number;

export const KEY_LINE_LIMITS = {
  total: 5,
  summaryLinks: 4,
  perSection: 2,
  minLength: 18,
  maxLength: 150,
  /** 요약과 안 이어진 문장이 밑줄을 받으려면 넘어야 하는 점수 */
  minScore: 3,
  /** 요약과 이어 줄 문장도 이 점수는 넘어야 한다(요약 말이 들어 있을 뿐인 안내 문장 제외) */
  summaryMinScore: 0,
  /** 요약 항목이 이 글자 수(빈칸 뺌)보다 짧으면 주제어("개인파산")로 보고 잇지 않는다 */
  summaryMinLength: 8,
  /** 밑줄이 이보다 적게 남은 페이지는(끝 카드가 안 생김) 이 점수까지 낮춰 2개를 채운다 */
  fillTo: 2,
  fillScore: 2,
} as const;

const LEAD = /[\s✓✔•·※▶▷►■□◆◇○●\-–—*]/;
const CLOSERS = "\"')]」』”’";

/**
 * 문단을 문장으로 나눈다 — 마침표·물음표·느낌표 뒤에 빈칸이나 글 끝이 올 때만 끊는다.
 * "2025.08.01" "1.5%" "제1019조의2" 안에서는 끊지 않는다. 닫는 따옴표·괄호는 문장에 붙인다.
 */
export function splitSentences(text: string): KeySentence[] {
  const out: KeySentence[] = [];
  let start = 0;
  const push = (end: number) => {
    let s = start;
    // 앞의 빈칸과 목록 기호(✓ • · ※ ▶ - …)는 문장에 넣지 않는다
    while (s < end && LEAD.test(text[s])) s += 1;
    let e = end;
    while (e > s && /\s/.test(text[e - 1])) e -= 1;
    if (e - s >= 2) out.push({ start: s, end: e, text: text.slice(s, e) });
  };
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch !== "." && ch !== "!" && ch !== "?" && ch !== "。") continue;
    let j = i + 1;
    while (j < text.length && CLOSERS.includes(text[j])) j += 1;
    if (j < text.length && !/\s/.test(text[j])) continue;
    push(j);
    start = j;
    i = j - 1;
  }
  push(text.length);
  return out;
}

/** 놓치면 불이익 — 붉은 인주 밑줄. 불이익 낱말(강)과 "~하지 않으면·지나면" 같은 조건(약) */
const RISK =
  /과태료|가산세|불이익|무효|각하|기각|단순승인|잃(?:게|을|습니다)|돌려받지 못|책임을 (?:지|질|져)|(?:되돌리|취소하)기 어렵/;
const RISK_IF = /(?:지나|넘기|놓치|늦어지|미루|방치하|누락하)(?:면|더라도|게 되면)|지났(?:다면|으면)|(?:않|안 하|못 하|못하)(?:으면|면)/;
/** 조건만으로는 규칙 설명일 수 있다("반대 의사를 밝히지 않으면 면책도 신청한 것으로 봅니다") — 뒤에 해로운 결과가 있어야 붉은 줄 */
const HARM = /보정|지연|밀리|밀릴|어긋|반려|거절|거부|분쟁|반복|곤란|어렵|어려워|문제가|책임|불이익|과태료|무효|효력|기각|각하|포기한 것|잃|손해|늦어/;
/** 조건 뒤가 구제 방법이면("늦어지면 … 연장을 청구할 수 있습니다") 불이익 문장이 아니다 */
const REMEDY = /(?:청구|신청|연장|검토)(?:할|을 할|해 볼) 수 있|가능합니다/;
/** 기한·기간 — 숫자로 말하는 기한(강)과 "기한"이라는 낱말만 있는 문장(약) */
const DEADLINE = /\d+\s*(?:개월|주일?|일|년)\s*(?:안|이내|내|까지|부터|이 지나|가 지나|의 기간|기한|입니다)|\d+\s*(?:개월|주|일|년)[^.]{0,6}기한|석 달|(?:날|[가-힣]일)(?:로)?부터/;
const DEADLINE_WORD = /기한|만료일|기간|종기/;
/** 판단을 가르는 대비("등기소가 아니라 가정법원") */
const CONTRAST = /(?:이|가) 아니라|이 아닌 |가 아닌 |보다 (?:먼저|우선)|[일할] 뿐|(?:이|가|은|는) 아닙니다|별개(?:입니다|이|의 |로 )|(?:와|과)(?:는)? (?:원인이 |기준이 |절차가 |방식이 )?(?:다릅니다|다르)/;
/** 안 되는 것·모자란 것 — "연락두절만으로 등기를 진행할 수 없습니다", "최저 생계비는 압류가 제한됩니다" */
const LIMIT = /수 없(?:습니다|고|어|으|는)|(?:하|되|지|받|내|쓰)지 못(?:합니다|하고|해)|(?:이|가|은|는) 제한(?:됩니다|되|이 있)|허용되지|금지(?:됩|되)|대상이 아닙|대상에서 (?:빠|제외)|(?:되|나|풀리|사라지|없어지|넘어가|끝나|생기|인정되|바뀌)지 않(?:습니다|고|아|으며|는 )|부족(?:할 수|합니다)/;
/** 잘못했을 때 접수·신청이 어떻게 되는지 — "관할 오접수는 반려·이송 사유가 될 수 있습니다" */
const SETBACK = /(?:보정|반려|이송|각하|기각|취소|무효|분쟁|배상|지연)[가-힣·]{0,8}\s?(?:사유가? (?:되|될|됩)|(?:으로|로) 이어(?:지|질|집)|대상이? (?:되|될|됩)|(?:이|가) (?:나올|생길|나옵|생깁))/;
/** 조건이 어긋나면 일이 멈춘다 — "정관과 실제 임원·주소가 다르면 접수가 멈춥니다", "인지 금액이 틀리면 접수가 반려될 수 있습니다" */
const BLOCKED = /(?:없으면|다르면|틀리면|빠지면|넘기거나|넘기면|않으면)[^.]{0,30}(?:접수|등기|신청|은행|계약|선택)[^.]{0,12}(?:멈춥|멈출|막히|막힙|막힐|안 되|안 됩|반려|좁아)/;
/** 있어야만 되는 것·없을 때의 결과 — "가집행 선고가 있어야 집행문을 받을 수 있습니다", "청구가 없으면 국가에 귀속됩니다" */
const PREREQUISITE = /[이가] (?:있어야|없으면)[^.,]{0,34}(?:(?:할|받을|될) 수 있습니다|귀속됩니다|적용됩니다)/;
/** 불이익이 없다는 말("늦게 해도 과태료가 부과되지 않습니다")은 붉은 줄이 아니다 */
const NO_RISK = /(?:과태료|가산세|불이익)[^.,]{0,14}(?:없|않)/;
/** 어디에 내는지 못 박는 문장 — 기관 이름이 관할·신청처로 나온다 */
const SEAT = /(?:등기소|등기국|등기과|등기계|지원|가정법원|회생법원|지방법원)(?:이|가|은|는)?\s?(?:상속 사건 )?관할(?:이|입|하|합)|(?:등기소|등기국|등기과|가정법원|회생법원|구청|시청|세무서)에 (?:[가-힣·]+ )?(?:신청|신고|접수|납부|신고·납부)(?:합니다|하고|하며|해야)/;
/** 세율·금액 기준("8%·12% 중과세율", "무담보 10억 원 이하") */
const AMOUNT = /\d(?:[\d,.]*)\s*(?:%|퍼센트|억 ?원|만 ?원)/;
/** 조문을 근거로 든 문장 */
const LAW = /(?:법|규칙|시행령|조례) 제\d+조/;
/** 조건이 정해지면 할 일도 정해지는 문장("등기사항이 바뀌면 … 신청합니다") */
const IF_RULE = /[가-힣](?:면|더라도|[아어여]도) .*(?:해야 합니다|필요합니다|신청합니다|신고합니다|따릅니다|됩니다|추가됩니다|받습니다|바뀝니다|생깁니다|없습니다|않습니다|있습니다)/;
const DUTY = /[가-힣]야 (?:합니다|하고|하며|하는|해)|중요합니다|핵심입니다|원칙입니다|원칙적으로|따릅니다|하나로/;
/** 꼭 알아야 할 사실을 말하는 꼬리 */
const CUE = /반드시|꼭 |먼저|우선|가장 |기준(?:으로|입니다|이)|정해집니다|달라집니다|따라 (?:정해|달라)|해야 합니다|필요합니다|하지 않습니다|없습니다|관할(?:입니다|은|이 )|헷갈리|자주 틀리|실수|즉시|곧바로/g;
/** 법적 효과를 말하는 문장("~한 것으로 봅니다") */
const EFFECT = /(?:으|)로 봅니다|간주|효력이 (?:생|있|없)/;
const PLACE = /가정법원|등기소|등기과|지방법원|지원|구청|세무서|주민센터/;

/** 사무소 안내·글 안내 문장 — 긋지 않는다 */
const META =
  /상담|문의|연락(?!두절|이 (?:안|닿|끊|되지)|되지)|회신|정리한 안내|전화|예약|방문해|안내(?:합니다|해|드|하|돼|되어|를)|드립니다|도와|알려 (?:주|드)|정리(?:돼|되어|해 두|했|합니다)|살펴(?:봅|드)|이 (?:페이지|글|안내)|아래(?:에서| 목록| 표|의 |와 같|를)|함께 보세요|참고하세요|바랍니다|사례|후기|견적|검색|찾으시는|안내받|보내(?:면|도|주|시)|전달(?:할|해|하)|맡기|의뢰|설명(?:합니다|드|해)|보시면|선택 기준으로는|사건은 서류·관할·기한에 따라|본점을 두는 회사의 상업등기는|소재 부동산의 등기는|그 부동산등기는|\(부산광역시 [^)]*\)|자주 헷갈리는 지점|자주 빠지는 항목|흔한 실수는|예시로|예를 들어|찾습니다|확정(?:하지|할 수|일정)|약속하지|단정하지|보장하지|쓰지 않습니다|진행해 볼 수 있는 경우|고르면|누르면|눌러|선택해 주세요|보세요|그려집니다|만 있어도|남겨|다룹니다|다루며|수임료|지점을 두|사무소(?:에서| 한 곳)/;
/** 어느 업무에나 붙는 틀 문장 — 이 글만의 사실이 없다. 말이 세도(기한·과태료) 긋지 않는다 */
const TEMPLATE =
  /공통 포인트|판단이 쉽|(?:지연하|미루)거나 누락하면|안내가 아|안내의 |(?:서류|접수|절차|일정)가? 어긋나기 쉽|잘못 처리하면 보정|순서를 (?:설계|잡|정리)|(?:가능|진행) 여부는|개별 (?:사정|사건|사안)|결론이 달라|흐름입니다|생활권|비대면|일반적인 (?:정보|상담|안내|진행|흐름)|특례 검토|지점(?:이|은|도) |사무소가 있|현지에|추가비용|같은 실수|덜 된 상태|행정 구분|시행본|미확인|제시하지|단정할|말씀해|기억해|감정적|막막|수요|접수·보정 흐름|법무사는|법무사법|소송\s?대리|변호사|업무 범위|이 사이트|법령(?:은|이) |원문을|확인 ?(?:기준)?일|견해|최신|개정될 수|바뀔 수 있으니|사건 종류와|맞춰 보는|사용하지 않으며/;
/** 사무소가 하는 일로 끝나는 문장 — 기한·위험이 없으면 점수를 깎는다 */
const OFFICE_END = /(?:봅니다|나눕니다|검토합니다|확인합니다|점검합니다|살핍니다|맞춥니다|준비합니다|진행합니다|돕습니다|적습니다|정합니다|챙깁니다|잡습니다|표시합니다)[.]?$/;
/** 문장으로 끝나야 한다(서류 목록 같은 명사 줄 제외) — 끝 괄호 근거(민법 제1019조)는 허용 */
const SENTENCE_END = /[다요죠][.!]?(?:\s*\([^)]*\))?[.!]?["')\]」』”’]*$/;
/** 동네 소개 */
const LOCALE = /일대|수요가 (?:있|많)|인근|생활권|신도시|산업단지|권역|빈번/;

export function scoreSentence(text: string): { score: number; kind: KeyLineKind } | null {
  const t = text.trim();
  if (t.length < KEY_LINE_LIMITS.minLength || t.length > KEY_LINE_LIMITS.maxLength) return null;
  if (META.test(t) || TEMPLATE.test(t) || !SENTENCE_END.test(t)) return null;
  const setback = SETBACK.test(t);
  const risk = (RISK.test(t) && !NO_RISK.test(t)) || setback || BLOCKED.test(t) || (RISK_IF.test(t) && HARM.test(t) && !REMEDY.test(t));
  const deadline = DEADLINE.test(t);
  let score = 0;
  if (risk) score += 3;
  if (deadline) score += 2.5;
  else if (DEADLINE_WORD.test(t)) score += 1;
  if (CONTRAST.test(t)) score += 2;
  if (EFFECT.test(t)) score += 2;
  if (LIMIT.test(t)) score += 1.5;
  if (PREREQUISITE.test(t)) score += 2;
  if (LAW.test(t)) score += 1.5;
  if (SEAT.test(t)) score += 1.5;
  if (AMOUNT.test(t)) score += 1;
  if (IF_RULE.test(t)) score += 0.5;
  score += Math.min(2, (t.match(CUE)?.length ?? 0) + (DUTY.test(t) ? 1 : 0));
  if (/\d/.test(t)) score += 0.5;
  if (PLACE.test(t)) score += 0.5;
  if (t.length < 26) score -= 1;
  if (t.length > 120) score -= 0.5;
  if (/[?？]$/.test(t)) score -= 2;
  if (!risk && !deadline && !EFFECT.test(t) && OFFICE_END.test(t)) score -= 2.5;
  if (LOCALE.test(t)) score -= 2.5;
  // 화살표로 이은 도식 설명("피상속인 → 자녀 → …")은 문장이 아니라 그림 설명
  if (t.includes("→")) score -= 2;
  // "사안에 따라 달라질 수 있습니다" 같은 덧붙이는 말은 밑줄감이 아니다
  if (/(?:달라질|있을|생길) 수 있습니다[.]?$/.test(t) && !deadline && !risk) score -= 2;
  // "~한 경우가 많습니다"·"~하는 편이 좋습니다"는 사실이 아니라 경향·권유
  if (/(?:(?:경우|관할)(?:가|이|도) 많습니다|경우도 있습니다|편이 (?:좋|안전|낫)습니다|것이 (?:좋|안전|일반적입)(?:습)?니다)[.]?$/.test(t)) score -= 1.5;
  return { score, kind: risk ? "risk" : "core" };
}

/** 요약 항목을 본문 문장과 이어 볼 만한지 — 짧은 주제어 줄은 잇지 않는다 */
export function isLinkableSummary(text: string): boolean {
  return text.replace(/\s/g, "").length >= KEY_LINE_LIMITS.summaryMinLength && !META.test(text);
}

/** "이 글에서 묻기"(page-ask.ts)의 낱말 나누기·점수 — 브라우저 번들이 두 벌이 되지 않게 부르는 쪽이 넘긴다 */
type AskTools = {
  askGroups: (query: string) => AskGroup[];
  scoreText: (text: string, groups: AskGroup[]) => { score: number; coverage: number };
};

/**
 * 요약 항목 ↔ 본문 문장 맞춤. 묻기와 달리 같은 뜻 말(사망 → 상속개시)은 세지 않는다 —
 * 요약 항목의 낱말이 문장에 실제로 절반 이상, 두 개 이상 들어 있어야 잇는다(엉뚱한 문장으로 데려가지 않게).
 */
export function createSummaryMatcher(summaries: string[], tools: AskTools): SummaryMatcher {
  const groups = summaries.map((text) =>
    isLinkableSummary(text) ? tools.askGroups(text).map((group) => ({ words: group.words.slice(0, 1) })) : [],
  );
  return (index, text) => {
    const own = groups[index];
    if (!own?.length) return 0;
    const result = tools.scoreText(text, own);
    const hits = Math.round(result.coverage * own.length);
    return result.coverage >= 0.5 && hits >= Math.min(2, own.length) ? result.score : 0;
  };
}

/** 같은 문장 판정 — 빈칸·문장부호 차이는 무시 */
function sameKey(text: string): string {
  return text.replace(/[\s.,·!?"'()]/g, "");
}

/**
 * 밑줄 문장 고르기.
 * 1) 요약 항목마다 가장 잘 맞는 문장(점수 기준을 넘지 않아도, 사무소 안내 문장은 제외) — 요약 순서대로, 문장·문단 겹치지 않게
 * 2) 남은 자리를 점수 높은 문장으로(소제목마다 2개까지)
 * 결과는 글 순서.
 */
export function pickKeyLines(
  blocks: KeyBlock[],
  summaryCount: number,
  matcher?: SummaryMatcher,
  summaryTexts: string[] = [],
): KeyLinePick[] {
  const summaryKeys = summaryTexts.map(sameKey);
  type Cand = { block: number; sentence: KeySentence; kind: KeyLineKind; score: number; key: string };
  const cands: Cand[] = [];
  const seen = new Set<string>();
  blocks.forEach((block, b) => {
    for (const sentence of block.sentences) {
      const scored = scoreSentence(sentence.text);
      if (!scored) continue;
      const key = sameKey(sentence.text);
      // 같은 문장이 두 번 나오면(되풀이되는 안내 문단) 처음 것만
      if (seen.has(key)) continue;
      seen.add(key);
      cands.push({ block: b, sentence, key, ...scored });
    }
  });

  const picks: KeyLinePick[] = [];
  const usedBlocks = new Set<number>();
  const perSection = new Map<number, number>();
  const take = (cand: Cand, summary: number | null) => {
    picks.push({ block: cand.block, sentence: cand.sentence, kind: cand.kind, score: cand.score, summary });
    usedBlocks.add(cand.block);
    const section = blocks[cand.block].section;
    perSection.set(section, (perSection.get(section) ?? 0) + 1);
  };

  if (matcher) {
    for (let i = 0; i < summaryCount && picks.length < KEY_LINE_LIMITS.summaryLinks; i += 1) {
      let best: Cand | null = null;
      let bestMatch = 0;
      for (const cand of cands) {
        if (usedBlocks.has(cand.block)) continue;
        // 요약 줄과 같은 문장(사례 페이지의 '처리 결과' 등)은 이어 봐야 같은 말 — 잇지 않는다
        if (summaryKeys[i] && (summaryKeys[i].includes(cand.key) || cand.key.includes(summaryKeys[i]))) continue;
        const match = matcher(i, cand.sentence.text);
        // 맞는 정도가 같으면 밑줄 점수가 높은 문장
        if (match > bestMatch || (match > 0 && match === bestMatch && best && cand.score > best.score)) {
          best = cand;
          bestMatch = match;
        }
      }
      if (best && best.score >= KEY_LINE_LIMITS.summaryMinScore) take(best, i);
    }
  }

  const rest = cands
    .filter((cand) => cand.score >= KEY_LINE_LIMITS.minScore)
    .sort((a, b) => b.score - a.score || a.block - b.block);
  for (const cand of rest) {
    if (picks.length >= KEY_LINE_LIMITS.total) break;
    if (usedBlocks.has(cand.block)) continue;
    if ((perSection.get(blocks[cand.block].section) ?? 0) >= KEY_LINE_LIMITS.perSection) continue;
    take(cand, null);
  }

  // 핵심 문장이 있는데도 기준(3점)에 한두 점 모자라 0~1개로 남은 페이지는 2점 이상으로 2개를 채운다 — 끝 카드가 생기는 최소 개수
  if (picks.length < KEY_LINE_LIMITS.fillTo) {
    const fill = cands
      .filter((cand) => cand.score >= KEY_LINE_LIMITS.fillScore && cand.score < KEY_LINE_LIMITS.minScore)
      .sort((a, b) => b.score - a.score || a.block - b.block);
    for (const cand of fill) {
      if (picks.length >= KEY_LINE_LIMITS.fillTo) break;
      if (usedBlocks.has(cand.block)) continue;
      take(cand, null);
    }
    // 문단이 하나뿐인 짧은 글 — 같은 문단에 기준을 넘는 문장이 또 있으면 그것으로 채운다
    for (const cand of rest) {
      if (picks.length >= KEY_LINE_LIMITS.fillTo) break;
      if (picks.some((pick) => pick.sentence === cand.sentence)) continue;
      take(cand, null);
    }
  }

  return picks.sort((a, b) => a.block - b.block || a.sentence.start - b.sentence.start);
}
