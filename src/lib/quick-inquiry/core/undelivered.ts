/**
 * 미전달 문의 보관함(2026-12-06).
 *
 * 이메일·텔레그램이 둘 다 실패하면 문의가 사라지지 않도록 ADMIN_KV에 암호화해 잠시 둔다.
 * - 본문·연락처는 AES-GCM으로 암호화한다. 키는 ADMIN_SESSION_SECRET에서 용도 문자열을 붙여 SHA-256으로 만든다.
 * - 한 KV 키(배열)에 최대 50건, 30일 지나면 읽을 때·쓸 때 버린다. 키 자체에도 30일 만료를 건다.
 * - 관리자 화면(/admin/email)에서 내용을 보고 '처리 완료'로 지운다.
 * - 설정(ADMIN_KV·32자 이상 ADMIN_SESSION_SECRET)이 없으면 저장하지 않는다 — 평문 보관은 하지 않는다.
 *
 * 이 파일은 빌드 때 functions/_lib/quick-inquiry로 복사된다(scripts/build-static.mjs).
 */
import type { ValidatedInquiry } from "./types";

type KvLike = {
  get(key: string, type: "json"): Promise<unknown>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
};

export type UndeliveredEnv = {
  ADMIN_KV?: KvLike;
  ADMIN_SESSION_SECRET?: string;
};

export type UndeliveredReason = "no_channel" | "delivery_failed";

type StoredItem = {
  id: string;
  /** 접수 시각 ISO */
  at: string;
  /** 만료 시각(ms) */
  exp: number;
  reason: UndeliveredReason;
  /** base64(iv 12바이트 + 암호문) */
  enc: string;
};

export type UndeliveredInquiry = {
  id: string;
  at: string;
  reason: UndeliveredReason;
  /** 복호화 실패(비밀값 교체 등)면 null */
  inquiry: ValidatedInquiry | null;
};

export const UNDELIVERED_KEY = "inquiry:undelivered";
export const UNDELIVERED_MAX = 50;
export const UNDELIVERED_TTL_DAYS = 30;
const TTL_MS = UNDELIVERED_TTL_DAYS * 24 * 60 * 60 * 1000;
const KEY_PURPOSE = "|daom-undelivered-inquiry-v1";

function secretOf(env: UndeliveredEnv): string | null {
  const s = env.ADMIN_SESSION_SECRET?.trim() || "";
  return s.length >= 32 ? s : null;
}

export function canStoreUndelivered(env: UndeliveredEnv): boolean {
  return Boolean(env.ADMIN_KV && secretOf(env));
}

async function deriveKey(secret: string): Promise<CryptoKey> {
  const raw = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret + KEY_PURPOSE));
  return crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}

function toBase64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 1) s += String.fromCharCode(bytes[i]);
  return btoa(s);
}

function fromBase64(value: string): Uint8Array {
  const s = atob(value);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i += 1) out[i] = s.charCodeAt(i);
  return out;
}

async function encrypt(secret: string, data: ValidatedInquiry): Promise<string> {
  const key = await deriveKey(secret);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plain = new TextEncoder().encode(JSON.stringify(data));
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plain));
  const joined = new Uint8Array(iv.length + cipher.length);
  joined.set(iv, 0);
  joined.set(cipher, iv.length);
  return toBase64(joined);
}

async function decrypt(secret: string, enc: string): Promise<ValidatedInquiry | null> {
  try {
    const bytes = fromBase64(enc);
    const key = await deriveKey(secret);
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: bytes.slice(0, 12) },
      key,
      bytes.slice(12),
    );
    return JSON.parse(new TextDecoder().decode(plain)) as ValidatedInquiry;
  } catch {
    return null;
  }
}

function isStoredItem(value: unknown): value is StoredItem {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    typeof v.at === "string" &&
    typeof v.exp === "number" &&
    typeof v.enc === "string"
  );
}

async function readItems(kv: KvLike, now: number): Promise<StoredItem[]> {
  const raw = await kv.get(UNDELIVERED_KEY, "json");
  if (!Array.isArray(raw)) return [];
  return raw.filter(isStoredItem).filter((item) => item.exp > now);
}

async function writeItems(kv: KvLike, items: StoredItem[]): Promise<void> {
  await kv.put(UNDELIVERED_KEY, JSON.stringify(items), {
    expirationTtl: Math.ceil(TTL_MS / 1000),
  });
}

function newId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(9));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** 전달 실패 문의를 암호화해 보관한다. 보관하지 못하면 false. */
export async function saveUndelivered(
  env: UndeliveredEnv,
  data: ValidatedInquiry,
  reason: UndeliveredReason,
  now: number = Date.now(),
): Promise<boolean> {
  const secret = secretOf(env);
  const kv = env.ADMIN_KV;
  if (!secret || !kv) return false;
  try {
    const items = await readItems(kv, now);
    items.unshift({
      id: newId(),
      at: new Date(now).toISOString(),
      exp: now + TTL_MS,
      reason,
      enc: await encrypt(secret, data),
    });
    await writeItems(kv, items.slice(0, UNDELIVERED_MAX));
    return true;
  } catch {
    return false;
  }
}

/** 관리자용 — 복호화한 목록(최신 순) */
export async function listUndelivered(
  env: UndeliveredEnv,
  now: number = Date.now(),
): Promise<{ configured: boolean; items: UndeliveredInquiry[] }> {
  const secret = secretOf(env);
  const kv = env.ADMIN_KV;
  if (!secret || !kv) return { configured: false, items: [] };
  const items = await readItems(kv, now);
  const out: UndeliveredInquiry[] = [];
  for (const item of items) {
    out.push({ id: item.id, at: item.at, reason: item.reason, inquiry: await decrypt(secret, item.enc) });
  }
  return { configured: true, items: out };
}

/** 관리자 대시보드 알림용 — 복호화 없이 건수만 */
export async function countUndelivered(env: UndeliveredEnv, now: number = Date.now()): Promise<number> {
  if (!env.ADMIN_KV) return 0;
  try {
    return (await readItems(env.ADMIN_KV, now)).length;
  } catch {
    return 0;
  }
}

/** '처리 완료' — 지운 건이 있으면 true */
export async function deleteUndelivered(
  env: UndeliveredEnv,
  id: string,
  now: number = Date.now(),
): Promise<boolean> {
  const kv = env.ADMIN_KV;
  if (!kv || !id) return false;
  const items = await readItems(kv, now);
  const next = items.filter((item) => item.id !== id);
  if (next.length === items.length) return false;
  await writeItems(kv, next);
  return true;
}
