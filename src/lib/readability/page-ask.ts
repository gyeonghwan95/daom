/**
 * "이 글에서 묻기" — 손님이 쓴 생활 말 질문("아버지 집에 대출 있으면?")을 본문 말(근저당·피상속인·부동산)로 이어
 * 이 페이지에서 답이 있는 문단·문장을 고른다. 서버 없이 브라우저에서만, 이 페이지 글만 본다.
 */

/** 질문 낱말 → 본문에서 같이 찾을 말(첫 번째가 원래 뜻에 가장 가깝다) */
const SYNONYMS: [RegExp, string[]][] = [
  [/^(대출|담보|융자)/, ["근저당", "담보", "대출", "채권최고액"]],
  [/^(빚|채무|부채|카드값)/, ["채무", "빚", "한정승인", "상속포기"]],
  [/^(집|아파트|주택|빌라|땅|토지|건물|부동산)/, ["부동산", "주택", "아파트", "토지", "건물"]],
  [/^(아버지|어머니|아빠|엄마|부모|부친|모친|할아버지|할머니|남편|아내|배우자)/, ["피상속인", "돌아가신", "배우자", "부모"]],
  [/^(돌아가|사망|별세)/, ["사망", "돌아가신", "상속개시"]],
  [/^(형제|자매|동생|오빠|언니|누나|형)/, ["공동상속인", "형제", "상속인"]],
  [/^(자녀|아들|딸|자식)/, ["자녀", "상속인", "직계비속"]],
  [/^(돈|얼마|비용|가격|금액|수수료|보수)/, ["비용", "보수", "수수료", "금액", "원"]],
  [/^(세금|취득세|양도세)/, ["취득세", "세금", "등록면허세", "세무"]],
  [/^(언제|기한|마감|기간|며칠|몇달|몇개월)/, ["기한", "기간", "개월", "안에"]],
  [/^(늦|놓치|지나|넘기|지났)/, ["기한", "지나", "과태료", "특별한정승인", "늦"]],
  [/^(오래|걸리|소요|며칠)/, ["기간", "소요", "걸리", "일"]],
  [/^(서류|준비물|필요서류|증명서)/, ["서류", "증명서", "등본", "준비"]],
  [/^(어디|관할|장소|접수처)/, ["관할", "등기소", "법원", "접수", "구청"]],
  [/^(전세|보증금|월세|임대|세입자|집주인)/, ["보증금", "전세", "임대차", "임차인", "임대인"]],
  [/^(회사|법인|사업자)/, ["법인", "회사", "본점"]],
  [/^(대표|이사|임원|감사)/, ["대표이사", "임원", "이사", "감사"]],
  [/^(방문|직접|비대면|원격|멀리)/, ["방문", "비대면", "우편", "전자"]],
  [/^(과태료|벌금|불이익)/, ["과태료", "불이익"]],
  [/^(포기)/, ["상속포기", "포기"]],
  [/^(팔|매도|매매|처분)/, ["매도", "매매", "처분", "팔"]],
];

/** 묻는 말 꼬리 — 낱말 끝에서 떼어 낸다(긴 것부터) */
const ENDINGS = [
  "있으면", "없으면", "인가요", "한가요", "하나요", "되나요", "있나요", "없나요", "할까요", "될까요", "해야", "하면", "하는", "있는", "없는",
  "으면", "이면", "에서", "에게", "으로", "까지", "부터", "나요", "까요", "이랑", "랑", "하고",
  "하게", "해서", "인데", "는데", "해요",
  "면", "로", "은", "는", "이", "가", "을", "를", "의", "에", "도", "만", "요", "와", "과", "한", "할", "된", "될",
];

/** 한 글자지만 뜻이 분명한 낱말 */
const SHORT_WORDS = /^(집|돈|빚|땅|형)$/;

/** 뜻이 없는 말 — 찾지 않는다 */
const STOP = new Set([
  "어떻게", "어떡해", "무엇", "뭐", "뭔가", "왜", "좀", "그냥", "혹시", "제가", "저는", "우리", "경우", "때", "것", "수", "궁금",
  // 꼬리를 떼고 남은 동사 줄기
  "있다", "없다", "하다", "되다", "있으", "없으", "있", "없", "되", "하", "되나", "하나", "있나", "없나", "드나", "드", "내", "해", "돼", "내야",
]);
const REQUEST = /^(알려|가르쳐|말해|부탁|주세요)/;

export type AskGroup = { words: string[] };

function stripEnding(word: string): string {
  if (/^얼마/.test(word)) return "얼마";
  let w = word;
  for (let i = 0; i < 2; i += 1) {
    const end = ENDINGS.find((e) => {
      if (!w.endsWith(e)) return false;
      const rest = w.slice(0, -e.length);
      return rest.length >= 2 || SHORT_WORDS.test(rest);
    });
    if (!end) break;
    w = w.slice(0, -end.length);
  }
  return w;
}

/** 질문을 낱말 묶음으로 — 묶음 하나는 "원래 낱말 + 같은 뜻 본문 말" */
export function askGroups(query: string): AskGroup[] {
  const words = query
    .replace(/[?？!.,·~"'()[\]{}]/g, " ")
    .split(/\s+/)
    .map((w) => w.trim())
    .filter(Boolean);
  const groups: AskGroup[] = [];
  const seen = new Set<string>();
  for (const raw of words) {
    if (STOP.has(raw) || REQUEST.test(raw)) continue;
    const word = stripEnding(raw);
    if (word.length < 2 && !SHORT_WORDS.test(word)) continue;
    if (STOP.has(word) || REQUEST.test(word)) continue;
    if (seen.has(word)) continue;
    seen.add(word);
    const extra = SYNONYMS.find(([re]) => re.test(word))?.[1] ?? [];
    groups.push({ words: [word, ...extra.filter((e) => e !== word)] });
  }
  return groups.slice(0, 6);
}

function bigrams(text: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < text.length - 1; i += 1) out.push(text.slice(i, i + 2));
  return out;
}

/** 글 한 덩어리 점수 — 묶음마다 가장 잘 맞은 말 하나만 센다. 맞은 묶음 비율(coverage)도 함께 */
export function scoreText(text: string, groups: AskGroup[]): { score: number; coverage: number } {
  if (!groups.length || !text) return { score: 0, coverage: 0 };
  const compact = text.replace(/\s+/g, "");
  let score = 0;
  let hit = 0;
  for (const group of groups) {
    let best = 0;
    group.words.forEach((word, index) => {
      if (compact.includes(word)) best = Math.max(best, index === 0 ? 3 : 2);
      else if (index === 0 && word.length >= 3) {
        const grams = bigrams(word);
        const found = grams.filter((g) => compact.includes(g)).length;
        if (found / grams.length >= 0.6) best = Math.max(best, 1);
      }
    });
    if (best > 0) hit += 1;
    score += best;
  }
  const coverage = hit / groups.length;
  // 여러 낱말이 한 문단에 같이 있을수록 크게 — 짧은 문단이 말 하나로 이기지 않게 길이도 조금 본다
  return { score: score * (0.6 + coverage) + Math.min(1, compact.length / 120) * 0.3, coverage };
}

/** 문단을 문장으로 나눈다(마침표·물음표·느낌표 뒤 빈칸) — 위치(start, end)를 함께 */
export function sentences(text: string): { start: number; end: number; text: string }[] {
  const out: { start: number; end: number; text: string }[] = [];
  const re = /[^.!?。]+[.!?。]?["')\]]?/g;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const raw = m[0];
    const lead = raw.length - raw.trimStart().length;
    const body = raw.trim();
    if (body.length < 4) continue;
    out.push({ start: m.index + lead, end: m.index + lead + body.length, text: body });
  }
  return out.length ? out : [{ start: 0, end: text.length, text: text.trim() }];
}

/** 이 문단에서 질문에 가장 가까운 문장 */
export function bestSentence(text: string, groups: AskGroup[]) {
  let best = sentences(text)[0];
  let bestScore = -1;
  for (const sentence of sentences(text)) {
    const { score } = scoreText(sentence.text, groups);
    if (score > bestScore) {
      best = sentence;
      bestScore = score;
    }
  }
  return best;
}

/** 답으로 보여 줄 만한지 — 원래 낱말이 하나 이상 맞거나, 묶음 절반 이상이 맞아야 한다 */
export function isGoodMatch(result: { score: number; coverage: number }, groups: AskGroup[]): boolean {
  if (!groups.length) return false;
  return result.coverage >= 0.5 || (groups.length >= 3 && result.coverage >= 0.34 && result.score >= 4);
}
