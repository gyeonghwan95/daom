/**
 * 문장 공유 주소(2026-12-25) — 읽던 핵심 문장 하나를 가리키는 링크.
 *
 *   {페이지}?from=family#kl-<문장표시>:~:text=<문장>
 *
 * - 뒤쪽 `:~:text=`는 브라우저 표준 '텍스트 조각'(Chrome·Edge·Safari 16.1+·Firefox 131+). 받은 사람이 링크를 열면 브라우저가
 *   그 문장으로 스크롤하고 칠해 준다. 해시 앞부분 id 처리와 별개라 페이지 이동 코드에는 영향이 없다.
 * - 앞쪽 `#kl-<문장표시>`는 이 사이트가 직접 읽는 표시(KeyLines.tsx). 텍스트 조각을 무시하는 환경(카카오톡 앱 안의 브라우저 등)에서도
 *   같은 문장으로 가서 밑줄을 다시 긋는다. 표시는 문장 글자의 짧은 해시라, 글 순서가 바뀌어도 같은 문장을 찾는다.
 * - 문장 글자는 이미 공개된 본문이다. 개인정보·사건 내용은 담지 않는다(공유 주소 규칙 lib/share/page-share.ts와 같다).
 */

/** 주소 해시에서 이 사이트가 읽는 표시의 머리 */
export const SENTENCE_MARK_PREFIX = "kl-";

/** 글자 앞뒤 맥락으로 붙일 최대 글자 수 */
const CONTEXT_CHARS = 14;
/** 이 글자 수까지는 문장 전체를, 넘으면 처음·끝 조각으로 가리킨다(주소를 짧게, 줄바꿈 차이에 덜 민감하게) */
const WHOLE_MAX = 64;
const EDGE_CHARS = 28;

export function normalizeSpaces(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/** 문장 글자 → 짧은 표시(djb2, base36) — 같은 문장은 항상 같은 값 */
export function sentenceMark(text: string): string {
  const s = normalizeSpaces(text);
  let h = 5381;
  for (let i = 0; i < s.length; i += 1) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

/** 텍스트 조각 값 하나를 주소에 넣는 글자로 — 구분 기호(- , &)와 안 쓰는 특수문자까지 모두 퍼센트 인코딩 */
export function encodeFragmentPart(text: string): string {
  return encodeURIComponent(text).replace(/[-!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
}

/** 앞쪽 글자의 꼬리 — 단어 중간에서 잘리지 않게 첫 빈칸 뒤부터. 맥락으로 쓸 만한 단어가 없으면 "" */
export function contextTail(text: string, max = CONTEXT_CHARS): string {
  const s = normalizeSpaces(text);
  if (!s) return "";
  if (s.length <= max) return s;
  const from = s.length - max;
  // 자른 자리가 마침 단어 시작이면 그대로, 아니면 잘린 첫 단어를 버린다
  if (s[from - 1] === " ") return s.slice(from).trim();
  const space = s.indexOf(" ", from);
  return space >= 0 ? s.slice(space + 1).trim() : "";
}

/** 뒤쪽 글자의 머리 — 단어 중간에서 잘리지 않게 마지막 빈칸 앞까지 */
export function contextHead(text: string, max = CONTEXT_CHARS): string {
  const s = normalizeSpaces(text);
  if (!s) return "";
  if (s.length <= max) return s;
  if (s[max] === " ") return s.slice(0, max).trim();
  const space = s.lastIndexOf(" ", max);
  return space > 0 ? s.slice(0, space).trim() : "";
}

/** 긴 문장의 처음·끝 조각 — 빈칸 단위로 EDGE_CHARS 이상이 되게 */
export function edgePieces(sentence: string): { start: string; end: string } | null {
  const words = normalizeSpaces(sentence).split(" ");
  if (words.length < 6) return null;
  let start = "";
  let i = 0;
  while (i < words.length && start.length < EDGE_CHARS) start = start ? `${start} ${words[i++]}` : words[i++];
  let end = "";
  let j = words.length;
  while (j > i && end.length < EDGE_CHARS) {
    j -= 1;
    end = end ? `${words[j]} ${end}` : words[j];
  }
  // 처음·끝 조각이 겹치거나 맞닿으면 전체로 가리킨다
  return j > i ? { start, end } : null;
}

export type FragmentContext = { prefix?: string; suffix?: string };

/** `text=…` 한 덩어리(앞의 `:~:` 제외). 같은 문장이 여러 곳에 있으면 prefix·suffix로 이 자리를 가리킨다 */
export function textDirective(sentence: string, context: FragmentContext = {}): string {
  const text = normalizeSpaces(sentence);
  const parts: string[] = [];
  const prefix = context.prefix ? contextTail(context.prefix) : "";
  const suffix = context.suffix ? contextHead(context.suffix) : "";
  if (prefix) parts.push(`${encodeFragmentPart(prefix)}-`);
  const edges = text.length > WHOLE_MAX ? edgePieces(text) : null;
  if (edges) parts.push(encodeFragmentPart(edges.start), encodeFragmentPart(edges.end));
  else parts.push(encodeFragmentPart(text));
  if (suffix) parts.push(`-${encodeFragmentPart(suffix)}`);
  return `text=${parts.join(",")}`;
}

/**
 * 문장 공유 주소 — 페이지 공유 주소(buildShareUrl이 만든 `…?from=family`) 뒤에 해시를 붙인다.
 * 기본 주소를 받는 형태라 이 파일은 다른 모듈에 기대지 않는다(Node 테스트에서 그대로 불러올 수 있게).
 */
export function buildSentenceShareUrl(shareUrl: string, sentence: string, context?: FragmentContext): string {
  return `${shareUrl.split("#")[0]}#${SENTENCE_MARK_PREFIX}${sentenceMark(sentence)}:~:${textDirective(sentence, context)}`;
}

/** 주소 해시(`#kl-abc12`, 텍스트 조각은 브라우저가 이미 떼어 낸 뒤)에서 문장 표시를 읽는다. 없으면 null */
export function parseSentenceMark(hash: string): string | null {
  const m = /^#kl-([0-9a-z]{1,8})(?::~:.*)?$/.exec(hash);
  return m ? m[1] : null;
}
