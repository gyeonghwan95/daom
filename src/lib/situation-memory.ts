/**
 * 홈 첫 장면에서 고른 상황을 이 기기(localStorage)에만 기억한다 — 서버로 보내지 않는다.
 *
 * - 칩을 고르면 상황 id, 날짜로 기한을 보면 넣은 날짜와 기한 줄(날짜만)을 저장한다.
 * - 관련 업무 페이지에서 "이어 보기" 카드(SituationResume)가, 홈에 다시 오면 상황 선택판이 이 기록을 쓴다.
 * - D-day는 저장하지 않고 볼 때마다 오늘 기준으로 다시 센다.
 * - 30일이 지나면 없는 것으로 본다. 방문자가 "기록 지우기"로 바로 지울 수 있다.
 */

export type SituationMemoryRow = {
  label: string;
  /** YYYY-MM-DD */
  date: string;
  note?: string;
};

export type SituationMemory = {
  id: string;
  /** 저장한 때(ms) */
  at: number;
  /** 날짜 입력칸에 넣은 값(YYYY-MM-DD) */
  input?: string;
  rows?: SituationMemoryRow[];
  /** 기한 줄을 저장한 때(ms) — 상황을 다시 골라도 바뀌지 않는다 */
  rowsAt?: number;
};

const KEY = "daom-situation";
const EVENT = "daom:situation";
const TTL_MS = 30 * 86_400_000;

/** 이 페이지를 연 때 — 이보다 앞선 기록이면 "지난번에 고르신" 기록이다 */
export const PAGE_OPENED_AT = typeof performance !== "undefined" ? performance.timeOrigin : 0;

let cachedRaw: string | null = null;
let cachedValue: SituationMemory | null = null;

function parse(raw: string | null): SituationMemory | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<SituationMemory>;
    if (typeof value.id !== "string" || typeof value.at !== "number") return null;
    if (Date.now() - value.at > TTL_MS) return null;
    const rows = Array.isArray(value.rows)
      ? value.rows.filter(
          (row): row is SituationMemoryRow =>
            Boolean(row) && typeof row.label === "string" && /^\d{4}-\d{2}-\d{2}$/.test(String(row.date)),
        )
      : undefined;
    return {
      id: value.id,
      at: value.at,
      input: typeof value.input === "string" ? value.input : undefined,
      rows: rows?.length ? rows : undefined,
      rowsAt: rows?.length && typeof value.rowsAt === "number" ? value.rowsAt : undefined,
    };
  } catch {
    return null;
  }
}

/** useSyncExternalStore용 — 값이 같으면 같은 객체를 돌려준다 */
export function readSituationMemory(): SituationMemory | null {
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

function write(value: SituationMemory | null) {
  try {
    if (value) window.localStorage.setItem(KEY, JSON.stringify(value));
    else window.localStorage.removeItem(KEY);
  } catch {
    // 저장소를 못 쓰는 환경(사생활 보호 모드 등)에서는 기억하지 않는다
  }
  window.dispatchEvent(new Event(EVENT));
}

/** 상황을 고르면 id만, 기한을 보면 날짜·기한 줄까지. 같은 상황을 다시 고르면 넣었던 날짜는 남긴다. */
export function saveSituationMemory(patch: { id: string; input?: string; rows?: SituationMemoryRow[] }) {
  const prev = readSituationMemory();
  const now = Date.now();
  const keep =
    prev && prev.id === patch.id && !patch.rows ? { input: prev.input, rows: prev.rows, rowsAt: prev.rowsAt } : {};
  write({
    id: patch.id,
    at: now,
    ...keep,
    ...(patch.rows ? { input: patch.input, rows: patch.rows, rowsAt: now } : {}),
  });
}

export function clearSituationMemory() {
  write(null);
}

export function subscribeSituationMemory(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function getServerSituationMemory(): SituationMemory | null {
  return null;
}

/** YYYY-MM-DD → 그 날 0시(현지) */
export function ymdToDate(ymd: string): Date {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function dateToYmd(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/** 오늘(0시)부터 그 날까지 남은 날 — 지났으면 음수 */
export function daysFromToday(date: Date): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((date.getTime() - today.getTime()) / 86_400_000);
}
