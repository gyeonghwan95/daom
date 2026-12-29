import type { ConsultWizardDraft } from "./message";
import { isConsultSituationId } from "./catalog";

export function migrateWizardStep(step: unknown): 1 | 2 {
  const n = typeof step === "number" ? step : 1;
  if (n >= 3) return 2;
  return 1;
}

const STORAGE_KEY = "daom-consult-wizard-v1";

export function createEmptyDraft(
  partial?: Partial<ConsultWizardDraft>,
): ConsultWizardDraft {
  return {
    step: 1,
    situationIds: [],
    situationNote: "",
    documentIds: [],
    name: "",
    contact: "",
    contactPreference: "any",
    contactTime: "any",
    consent: false,
    pageTitle: "",
    pageUrl: "",
    ...partial,
  };
}

/** 민감정보 장기 저장 금지 — sessionStorage만, 완료 시 삭제 */
export function loadConsultDraft(): ConsultWizardDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ConsultWizardDraft;
    if (!parsed || typeof parsed !== "object") return null;
    const situationIds = Array.isArray(parsed.situationIds)
      ? parsed.situationIds.filter(isConsultSituationId)
      : [];
    return {
      ...createEmptyDraft(),
      ...parsed,
      step: migrateWizardStep(parsed.step),
      situationIds,
      documentIds: Array.isArray(parsed.documentIds) ? parsed.documentIds : [],
      pageLines: Array.isArray(parsed.pageLines) ? parsed.pageLines : [],
    };
  } catch {
    return null;
  }
}

export function saveConsultDraft(draft: ConsultWizardDraft): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
  } catch {
    /* quota / private mode */
  }
}

const CARRY_KEY = "daom-consult-carry";
const CARRY_EVENT = "daom:consult-carry";

/** '신청서로 자세히 작성'을 누르면 상담 창에 적힌 내용을 신청서 '현재 상황' 칸으로 옮긴다(이 탭에서만, 한 번 읽고 지움) */
export function writeInquiryCarry(text: string): void {
  try {
    sessionStorage.setItem(CARRY_KEY, text);
  } catch {
    /* 저장소를 못 쓰면 신청서가 빈칸으로 열린다 */
  }
  // 이미 신청서 페이지를 보고 있으면 이동이 없으므로 바로 알린다
  window.dispatchEvent(new Event(CARRY_EVENT));
}

export function takeInquiryCarry(): string {
  try {
    const text = sessionStorage.getItem(CARRY_KEY) ?? "";
    sessionStorage.removeItem(CARRY_KEY);
    return text;
  } catch {
    return "";
  }
}

export function onInquiryCarry(callback: () => void): () => void {
  window.addEventListener(CARRY_EVENT, callback);
  return () => window.removeEventListener(CARRY_EVENT, callback);
}

export function clearConsultDraft(): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}
