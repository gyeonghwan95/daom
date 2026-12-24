/**
 * 법무사 여백 메모 — 본문 소제목 옆에 붙는 안윤정 법무사의 짧은 한마디(MarginNotes가 그린다).
 *
 * 반드시 안윤정 법무사가 직접 쓰거나 확인한 문장만 넣는다. 틀 문장·자동 생성 문장·지어낸 경험담은 넣지 않는다.
 * 결과를 약속하는 말("반드시 됩니다"), 다른 직역 업무(소송 대리·세무 판단 등)를 하는 것처럼 읽히는 말도 넣지 않는다.
 *
 * - 열쇠: 페이지 주소(한글 그대로, 끝 / 없이). 예: "/부산상속등기"
 * - near: 메모를 붙일 소제목(h2·h3)의 글자 일부. 맞는 소제목이 없으면 그 메모는 나오지 않는다.
 * - text: 메모 본문(두세 문장 이내 권장)
 * - checked: 법무사가 확인한 날(YYYY-MM-DD)
 */
export type LawyerMarginNote = { near: string; text: string; checked: string };

export const LAWYER_MARGIN_NOTES: Record<string, readonly LawyerMarginNote[]> = {};
