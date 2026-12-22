import type { CaseFileKind } from "./kinds";
import type { HeirInput } from "./heirs";

/**
 * 내 사건 정리표·상속 가계도의 답을 이 기기(localStorage)에만 기억한다 — 서버로 보내지 않는다.
 * 같은 업무의 다른 페이지를 열면 정리표가 채워진 채로 열리고, 가계도는 고른 가족 구성으로 그려진다.
 * 30일이 지나면 없는 것으로 보고, 화면의 "기록 지우기"로 바로 지운다.
 */

export type CaseFileAnswers = {
  /** 날짜 질문 답(YYYY-MM-DD) */
  date?: string;
  /** 날짜로 계산한 기한 줄(날짜만 — D-day는 볼 때마다 오늘 기준으로 다시 센다) */
  rows?: { label: string; date: string; note?: string }[];
  /** 구·군 이름 또는 "부산 밖" */
  place?: string;
  /** 세 번째 질문 선택 id */
  third?: string;
  /** 건너뛴 질문 번호(0~2) */
  skipped?: number[];
};

export type CaseFileStore = {
  at: number;
  files: Partial<Record<CaseFileKind, CaseFileAnswers>>;
  heirs?: HeirInput;
};

const KEY = "daom-case-file";
const EVENT = "daom:case-file";
const TTL_MS = 30 * 86_400_000;

let cachedRaw: string | null | undefined;
let cachedValue: CaseFileStore | null = null;

function parse(raw: string | null): CaseFileStore | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<CaseFileStore>;
    if (typeof value.at !== "number" || Date.now() - value.at > TTL_MS) return null;
    return { at: value.at, files: value.files && typeof value.files === "object" ? value.files : {}, heirs: value.heirs };
  } catch {
    return null;
  }
}

export function readCaseFileStore(): CaseFileStore | null {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedValue = parse(raw);
  }
  return cachedValue;
}

export function getServerCaseFileStore(): CaseFileStore | null {
  return null;
}

export function subscribeCaseFileStore(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function write(value: CaseFileStore | null) {
  try {
    if (value) window.localStorage.setItem(KEY, JSON.stringify(value));
    else window.localStorage.removeItem(KEY);
  } catch {
    // 저장소를 못 쓰는 환경에서는 이번 화면에서만 유지된다
  }
  window.dispatchEvent(new Event(EVENT));
}

export function saveCaseFileAnswers(kind: CaseFileKind, answers: CaseFileAnswers) {
  const prev = readCaseFileStore();
  write({ at: Date.now(), files: { ...(prev?.files ?? {}), [kind]: answers }, heirs: prev?.heirs });
}

export function saveHeirInput(heirs: HeirInput) {
  const prev = readCaseFileStore();
  write({ at: Date.now(), files: prev?.files ?? {}, heirs });
}

export function clearCaseFileStore() {
  write(null);
}
