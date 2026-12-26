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
  /** 본문에서 읽으며 그어진 핵심 밑줄 문장 — 고객이 보고 보내기로 한 내용 */
  highlightsNote?: string;
  /** 본문에서 고른 '내 상황' — 고객이 보고 보내기로 한 내용 */
  mySituationNote?: string;
};

function labelDocs(ids: string[]): string {
  const all = Object.values(CONSULT_DOCS_BY_GROUP).flat();
  const map = new Map(all.map((d) => [d.id, d.label]));
  return ids.map((id) => map.get(id) ?? id).join(", ") || "없음";
}

export function buildConsultMessage(draft: ConsultWizardDraft): string {
  const situations =
    draft.situationIds.map(getSituationLabel).join(" / ") || "미선택";
  const pref =
    CONTACT_PREF_OPTIONS.find((o) => o.id === draft.contactPreference)?.label ??
    "상관없음";
  const time =
    CONTACT_TIME_OPTIONS.find((o) => o.id === draft.contactTime)?.label ??
    "상관없음";

  const lines = [
    "[단계형 상담 신청]",
    `성함: ${draft.name.trim() || "미기재"}`,
    `상담 분야·상황: ${situations}`,
  ];

  if (draft.situationNote.trim()) {
    lines.push(`한 줄 메모: ${draft.situationNote.trim()}`);
  }

  if (draft.mySituationNote?.trim()) {
    lines.push(`내 상황: ${draft.mySituationNote.trim()}`);
  }

  lines.push(
    `준비된 자료: ${labelDocs(draft.documentIds)}`,
    `선호 연락: ${pref}`,
    `편한 시간: ${time}`,
    "답신 기준: 평일 09:00–18:00 / 그 밖의 시간 접수는 다음 영업일",
  );

  if (draft.checklistNote?.trim()) {
    lines.push(`페이지 서류 체크: ${draft.checklistNote.trim()}`);
  }

  if (draft.highlightsNote?.trim()) {
    lines.push(`본문 밑줄 핵심: ${draft.highlightsNote.trim()}`);
  }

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

  return [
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
    ...(draft.highlightsNote?.trim() ? [{ label: "읽은 핵심", value: draft.highlightsNote.trim() }] : []),
    { label: "성함", value: draft.name.trim() || "-" },
    { label: "연락처", value: draft.contact.trim() || "-" },
    { label: "선호 연락", value: `${pref} · ${time}` },
  ];
}
