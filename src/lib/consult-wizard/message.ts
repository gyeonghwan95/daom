import type { MySituationId } from "@/lib/my-situation/options";
import {
  CONTACT_PREF_OPTIONS,
  CONTACT_TIME_OPTIONS,
  CONSULT_DOCS_BY_GROUP,
  getSituationLabel,
  type ContactPreference,
  type ContactTimePreference,
  type ConsultSituationId,
} from "./catalog";

export type ConsultWizardDraft = {
  step: 1 | 2 | 3 | 4;
  situationIds: ConsultSituationId[];
  situationNote: string;
  documentIds: string[];
  name: string;
  contact: string;
  contactPreference: ContactPreference;
  contactTime: ContactTimePreference;
  consent: boolean;
  pageTitle: string;
  pageUrl: string;
  /** 문의를 시작한 버튼·위치(사이트가 붙이는 비개인 정보) — 고객 메모와 분리 */
  entryNote?: string;
  /** 본문 "내 서류 체크" 결과(있는 서류·아직 없는 서류) — 고객이 직접 표시한 내용 */
  checklistNote?: string;
  /** 보신 글 제목 — 상담 창 맨 위에 보이고 뺄 수 있다 */
  topic?: string;
  topicOn?: boolean;
  /** 글 끝 카드에서 담아 온 핵심 문장 — 한 문장씩 빼거나 다시 담을 수 있다 */
  pageLines?: PageLine[];
  /** 고른 '내 상황' id — mySituationNote는 이 목록을 글로 옮긴 것 */
  mySituationIds?: MySituationId[];
  /** 본문이나 상담 창에서 고른 '내 상황' — 고객이 보고 보내기로 한 내용 */
  mySituationNote?: string;
};

export type PageLine = { text: string; on: boolean };

export function activeTopic(draft: Pick<ConsultWizardDraft, "topic" | "topicOn">): string {
  return draft.topicOn ? (draft.topic?.trim() ?? "") : "";
}

export function activePageLines(draft: Pick<ConsultWizardDraft, "pageLines">): string[] {
  return (draft.pageLines ?? []).filter((line) => line.on).map((line) => line.text);
}

/** 문의의 앞부분 — 무엇을 묻는지. 접수 메일과 '신청서로 자세히 작성'이 같은 글을 쓴다. */
function subjectLines(draft: ConsultWizardDraft): string[] {
  const topic = activeTopic(draft);
  const pageLines = activePageLines(draft);
  const situations = draft.situationIds.map(getSituationLabel).join(" / ");
  const lines: string[] = [];
  if (topic) lines.push(`보신 글: ${topic}`);
  lines.push(`상담 분야·상황: ${situations || (topic ? "따로 고르지 않음(보신 글 내용으로 문의)" : "미선택")}`);
  if (draft.mySituationNote?.trim()) lines.push(`내 상황: ${draft.mySituationNote.trim()}`);
  if (draft.situationNote.trim()) lines.push(`한 줄 메모: ${draft.situationNote.trim()}`);
  if (pageLines.length) lines.push("", "글에서 담아 온 내용:", ...pageLines.map((text, i) => `${i + 1}. ${text}`));
  if (draft.checklistNote?.trim()) lines.push("", `페이지 서류 체크: ${draft.checklistNote.trim()}`);
  return lines;
}

/** 신청서 페이지의 '현재 상황' 칸에 옮겨 적을 글 */
export function buildConsultCarry(draft: ConsultWizardDraft): string {
  const docs = draft.documentIds.length ? [`준비된 자료: ${labelDocs(draft.documentIds)}`] : [];
  return [...subjectLines(draft), ...docs].join("\n");
}

function labelDocs(ids: string[]): string {
  const all = Object.values(CONSULT_DOCS_BY_GROUP).flat();
  const map = new Map(all.map((d) => [d.id, d.label]));
  return ids.map((id) => map.get(id) ?? id).join(", ") || "없음";
}

export function buildConsultMessage(draft: ConsultWizardDraft): string {
  const pref =
    CONTACT_PREF_OPTIONS.find((o) => o.id === draft.contactPreference)?.label ??
    "상관없음";
  const time =
    CONTACT_TIME_OPTIONS.find((o) => o.id === draft.contactTime)?.label ??
    "상관없음";

  const lines = [
    "[단계형 상담 신청]",
    ...subjectLines(draft),
    "",
    `성함: ${draft.name.trim() || "미기재"}`,
    `준비된 자료: ${labelDocs(draft.documentIds)}`,
    `선호 연락: ${pref}`,
    `편한 시간: ${time}`,
    "답신 기준: 평일 09:00–18:00 / 그 밖의 시간 접수는 다음 영업일",
  ];

  if (draft.entryNote?.trim()) {
    lines.push(`(문의 시작 위치: ${draft.entryNote.trim()})`);
  }

  return lines.join("\n");
}

export function buildConsultSummaryLines(draft: ConsultWizardDraft): {
  label: string;
  value: string;
}[] {
  const pref =
    CONTACT_PREF_OPTIONS.find((o) => o.id === draft.contactPreference)?.label ??
    "상관없음";
  const time =
    CONTACT_TIME_OPTIONS.find((o) => o.id === draft.contactTime)?.label ??
    "상관없음";

  const topic = activeTopic(draft);
  const pageLines = activePageLines(draft);

  return [
    ...(topic ? [{ label: "보신 글", value: topic }] : []),
    {
      label: "상담 분야",
      value: draft.situationIds.map(getSituationLabel).join(", ") || "-",
    },
    {
      label: "현재 상황",
      value: draft.situationNote.trim() || "(메모 없음)",
    },
    ...(draft.mySituationNote?.trim() ? [{ label: "내 상황", value: draft.mySituationNote.trim() }] : []),
    {
      label: "준비된 자료",
      value: labelDocs(draft.documentIds),
    },
    ...(draft.checklistNote?.trim() ? [{ label: "서류 체크", value: draft.checklistNote.trim() }] : []),
    ...(pageLines.length ? [{ label: "담아 온 내용", value: pageLines.map((text, i) => `${i + 1}. ${text}`).join("\n") }] : []),
    { label: "성함", value: draft.name.trim() || "-" },
    { label: "연락처", value: draft.contact.trim() || "-" },
    { label: "선호 연락", value: `${pref} · ${time}` },
  ];
}
