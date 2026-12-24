import { GLOSSARY_TERMS } from "./terms";

/** 본문 용어 미리보기 카드(TermPeek)가 늦게 불러오는 가벼운 목록 — 용어·한 줄 뜻·용어 페이지 주소만 */
export type GlossaryPeekTerm = { term: string; definition: string; path: string };

export const GLOSSARY_PEEK_TERMS: GlossaryPeekTerm[] = GLOSSARY_TERMS.map((item) => ({
  term: item.term,
  definition: item.oneLineDefinition,
  path: item.path,
}));
