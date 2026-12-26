import { readCaseFileStore, subscribeCaseFileStore, type CaseFileStore } from "@/lib/case-file/memory";
import { isMySituationId, MY_SITUATION_BY_ID, type MySituationId } from "./options";

/**
 * 고른 '내 상황'을 이 기기(localStorage)에만 기억한다 — 다른 글로 옮겨도 그대로 이어지고 서버로 보내지 않는다.
 * 상담 창을 열 때만 메모 줄(mySituationNote)로 보여 주고, 고객이 빼고 보낼 수 있다.
 *
 * 위 '내 사건 정리표'에서 이미 답한 것(다른 시·도로 이전, 곧 이사, 사는 쪽·파는 쪽)은 다시 묻지 않고 고른 것으로 본다.
 * 그 답을 여기서 끄면 off에 적어 정리표 답보다 앞세운다. 30일이 지나면 없는 것으로 본다.
 */

const KEY = "daom-my-situation";
const EVENT = "daom:my-situation";
const TTL_MS = 30 * 86_400_000;
const NONE: readonly MySituationId[] = [];

type Stored = { at: number; ids: MySituationId[]; off: MySituationId[] };

/** 함께 고를 수 없는 짝 */
const OPPOSITE: Partial<Record<MySituationId, MySituationId>> = { buyer: "seller", seller: "buyer" };

export function parseMySituation(raw: string | null, now = Date.now()): Stored {
  const empty: Stored = { at: 0, ids: [], off: [] };
  if (!raw) return empty;
  try {
    const value = JSON.parse(raw) as Partial<Stored>;
    if (typeof value.at !== "number" || now - value.at > TTL_MS) return empty;
    const list = (items: unknown) => (Array.isArray(items) ? items.filter(isMySituationId) : []);
    return { at: value.at, ids: list(value.ids), off: list(value.off) };
  } catch {
    return empty;
  }
}

/** 정리표 답에서 바로 알 수 있는 상황 */
export function situationsFromCaseFile(store: Pick<CaseFileStore, "files"> | null): MySituationId[] {
  const files = store?.files ?? {};
  const out: MySituationId[] = [];
  if (files.headOffice?.third === "outside") out.push("crossRegion");
  if (files.lease?.third === "moving") out.push("moving");
  if (files.sale?.third === "buyer") out.push("buyer");
  if (files.sale?.third === "seller") out.push("seller");
  return out;
}

export function mergeSituations(stored: Pick<Stored, "ids" | "off">, derived: MySituationId[]): MySituationId[] {
  const own = stored.ids;
  const extra = derived.filter((id) => !own.includes(id) && !stored.off.includes(id) && !own.includes(OPPOSITE[id] ?? id));
  return [...own, ...extra];
}

export function toggleSituation(stored: Pick<Stored, "ids" | "off">, current: readonly MySituationId[], id: MySituationId): Pick<Stored, "ids" | "off"> {
  if (current.includes(id)) return { ids: stored.ids.filter((item) => item !== id), off: [...new Set([...stored.off, id])] };
  const other = OPPOSITE[id];
  return {
    ids: [...stored.ids.filter((item) => item !== other), id],
    off: [...new Set([...stored.off.filter((item) => item !== id), ...(other ? [other] : [])])],
  };
}

let memoryOnly: string | null = null;
let cachedKey = "";
let cachedValue: readonly MySituationId[] = NONE;

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(KEY) ?? memoryOnly;
  } catch {
    return memoryOnly;
  }
}

/** 지금 고른 상황 — 값이 같으면 같은 배열을 돌려준다(useSyncExternalStore) */
export function readMySituations(): readonly MySituationId[] {
  const next = mergeSituations(parseMySituation(readRaw()), situationsFromCaseFile(readCaseFileStore()));
  const key = next.join(",");
  if (key !== cachedKey) {
    cachedKey = key;
    cachedValue = next.length ? next : NONE;
  }
  return cachedValue;
}

export function getServerMySituations(): readonly MySituationId[] {
  return NONE;
}

function write(value: Pick<Stored, "ids" | "off">) {
  const raw = JSON.stringify({ at: Date.now(), ...value });
  memoryOnly = raw;
  try {
    window.localStorage.setItem(KEY, raw);
  } catch {
    // 저장소를 못 쓰는 환경에서는 이번 방문 동안만 기억한다
  }
  window.dispatchEvent(new Event(EVENT));
}

export function toggleMySituation(id: MySituationId) {
  write(toggleSituation(parseMySituation(readRaw()), readMySituations(), id));
}

export function clearMySituations() {
  write({ ids: [], off: [...readMySituations()] });
}

export function subscribeMySituations(callback: () => void) {
  const offCaseFile = subscribeCaseFileStore(callback);
  window.addEventListener(EVENT, callback);
  return () => {
    offCaseFile();
    window.removeEventListener(EVENT, callback);
  };
}

/** 상담 창 메모 줄 */
export function mySituationNote(ids: readonly MySituationId[]): string {
  return ids.map((id) => MY_SITUATION_BY_ID[id].note).join(" / ");
}
