/**
 * 미전달 문의 보관함 회귀 테스트(2026-12-06).
 * 메일·텔레그램이 모두 실패한 문의는 암호화해 보관하고, 관리자만 풀어 보고, 30일·50건을 넘기지 않는다.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  UNDELIVERED_KEY,
  UNDELIVERED_MAX,
  canStoreUndelivered,
  countUndelivered,
  deleteUndelivered,
  listUndelivered,
  saveUndelivered,
} from "../src/lib/quick-inquiry/core/undelivered.ts";

function fakeKv() {
  const store = new Map();
  return {
    store,
    async get(key) {
      const v = store.get(key);
      return v == null ? null : JSON.parse(v);
    },
    async put(key, value, options) {
      store.set(key, value);
      this.lastTtl = options?.expirationTtl;
    },
  };
}

const SECRET = "x".repeat(40);
const inquiry = {
  message: "등기 문의드립니다. 상속등기 비용이 궁금합니다.",
  contact: "010-1234-5678",
  contactKind: "phone",
  pageTitle: "부산 상속등기",
  pageUrl: "https://example.kr/부산상속등기",
};

test("설정이 없으면 저장하지 않는다(평문 보관 금지)", async () => {
  const kv = fakeKv();
  assert.equal(canStoreUndelivered({ ADMIN_KV: kv }), false);
  assert.equal(await saveUndelivered({ ADMIN_KV: kv }, inquiry, "delivery_failed"), false);
  assert.equal(await saveUndelivered({ ADMIN_KV: kv, ADMIN_SESSION_SECRET: "short" }, inquiry, "delivery_failed"), false);
  assert.equal(await saveUndelivered({ ADMIN_SESSION_SECRET: SECRET }, inquiry, "delivery_failed"), false);
  assert.equal(kv.store.size, 0);
});

test("저장된 값에는 본문·연락처가 평문으로 없고, 관리자 목록에서는 풀린다", async () => {
  const kv = fakeKv();
  const env = { ADMIN_KV: kv, ADMIN_SESSION_SECRET: SECRET };
  assert.equal(await saveUndelivered(env, inquiry, "delivery_failed"), true);
  const raw = kv.store.get(UNDELIVERED_KEY);
  assert.ok(!raw.includes("010-1234-5678"));
  assert.ok(!raw.includes("상속등기"));
  assert.equal(kv.lastTtl, 30 * 24 * 60 * 60);

  const listed = await listUndelivered(env);
  assert.equal(listed.configured, true);
  assert.equal(listed.items.length, 1);
  assert.deepEqual(listed.items[0].inquiry, inquiry);
  assert.equal(listed.items[0].reason, "delivery_failed");
  assert.equal(await countUndelivered(env), 1);
});

test("비밀값이 바뀌면 내용은 null(목록은 유지돼 지울 수 있다)", async () => {
  const kv = fakeKv();
  await saveUndelivered({ ADMIN_KV: kv, ADMIN_SESSION_SECRET: SECRET }, inquiry, "no_channel");
  const listed = await listUndelivered({ ADMIN_KV: kv, ADMIN_SESSION_SECRET: "y".repeat(40) });
  assert.equal(listed.items.length, 1);
  assert.equal(listed.items[0].inquiry, null);
});

test("30일 지난 건은 빠지고, 최대 50건만 남는다", async () => {
  const kv = fakeKv();
  const env = { ADMIN_KV: kv, ADMIN_SESSION_SECRET: SECRET };
  const day = 24 * 60 * 60 * 1000;
  const t0 = Date.parse("2026-11-01T00:00:00Z");
  await saveUndelivered(env, inquiry, "delivery_failed", t0);
  assert.equal(await countUndelivered(env, t0 + 29 * day), 1);
  assert.equal(await countUndelivered(env, t0 + 31 * day), 0);

  for (let i = 0; i < UNDELIVERED_MAX + 5; i += 1) {
    await saveUndelivered(env, { ...inquiry, message: `문의 ${i}번 내용입니다` }, "delivery_failed", t0 + 40 * day + i);
  }
  const listed = await listUndelivered(env, t0 + 41 * day);
  assert.equal(listed.items.length, UNDELIVERED_MAX);
  assert.equal(listed.items[0].inquiry.message, `문의 ${UNDELIVERED_MAX + 4}번 내용입니다`);
});

test("처리 완료로 한 건만 지운다", async () => {
  const kv = fakeKv();
  const env = { ADMIN_KV: kv, ADMIN_SESSION_SECRET: SECRET };
  await saveUndelivered(env, inquiry, "delivery_failed");
  await saveUndelivered(env, { ...inquiry, contact: "a@b.kr", contactKind: "email" }, "delivery_failed");
  const [first] = (await listUndelivered(env)).items;
  assert.equal(await deleteUndelivered(env, first.id), true);
  assert.equal(await deleteUndelivered(env, first.id), false);
  const rest = (await listUndelivered(env)).items;
  assert.equal(rest.length, 1);
  assert.equal(rest[0].inquiry.contact, "010-1234-5678");
});
