/** Search Console 실적 모듈(2026-12-27) — Google에는 연결하지 않고 요청·계산·오류 문구를 확인한다. */
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createVerify, generateKeyPairSync } from "node:crypto";
import {
  buildLists,
  buildRanges,
  buildSearchConsoleReport,
  clearSearchConsoleCache,
  comparePeriods,
  mergeRows,
  normalizePeriod,
  parseServiceAccount,
  pickSite,
} from "../functions/_lib/admin-ops/search-console.ts";

const { privateKey, publicKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
});
const NOW = Date.parse("2026-12-27T00:00:00Z");
const SITE = "https://xn--2j1br1na42lvxja38mk8r.kr/";
const env = { GSC_SERVICE_ACCOUNT_JSON: JSON.stringify({ client_email: "reader@example.iam.gserviceaccount.com", private_key: privateKey }) };
const reply = (body, status = 200) => new Response(JSON.stringify(body), { status });

function fakeGoogle({ status = 200, sites = [{ siteUrl: SITE, permissionLevel: "siteRestrictedUser" }] } = {}) {
  const calls = [];
  const fetch = async (url, init = {}) => {
    calls.push({ url, init, body: init.headers?.["Content-Type"] === "application/json" ? JSON.parse(init.body) : null });
    if (url.includes("oauth2")) return reply({ access_token: "t", expires_in: 3600 });
    if (status !== 200) return reply({ error: { message: "secret detail" } }, status);
    if (url.endsWith("/sites")) return reply({ siteEntry: sites });
    const { dimensions = [], scope, startDate } = calls.at(-1).body;
    const now = startDate === "2026-11-27";
    if (scope === "generativeAi") return reply({ rows: [{ keys: dimensions.length ? [`${SITE}about`] : undefined, clicks: 2, impressions: 40, ctr: 0.05 }] });
    if (dimensions[0] === "page") return reply({ rows: [{ keys: [`${SITE}about`], clicks: now ? 3 : 9, impressions: 100, ctr: 0.03, position: 5 }] });
    if (dimensions[0] === "query") return reply({ rows: [{ keys: ["부산 법무사"], clicks: 1, impressions: 50, ctr: 0.02, position: 8 }] });
    return reply({ rows: [{ clicks: now ? 3 : 9, impressions: 100, ctr: 0.03, position: 5 }] });
  };
  return { fetch, calls };
}

beforeEach(clearSearchConsoleCache);

test("키가 없으면 연결 전 상태만 돌려주고 Google을 부르지 않는다", async () => {
  const google = fakeGoogle();
  assert.deepEqual(await buildSearchConsoleReport({}, 28, { fetch: google.fetch, now: NOW }), { connected: false });
  assert.equal(google.calls.length, 0);
});

test("서명·읽기 전용 권한·요청 형식이 Google 규격과 맞는다", async () => {
  const google = fakeGoogle();
  const report = await buildSearchConsoleReport(env, 28, { fetch: google.fetch, now: NOW });
  const assertion = new URLSearchParams(google.calls[0].init.body).get("assertion");
  const [header, claims, signature] = assertion.split(".");
  assert.ok(createVerify("RSA-SHA256").update(`${header}.${claims}`).verify(publicKey, Buffer.from(signature, "base64url")));
  assert.equal(JSON.parse(Buffer.from(claims, "base64url")).scope, "https://www.googleapis.com/auth/webmasters.readonly");

  const queries = google.calls.filter((c) => c.body);
  assert.ok(queries.every((c) => c.url.includes(encodeURIComponent(SITE))));
  const ai = queries.filter((c) => c.body.scope === "generativeAi");
  assert.equal(ai.length, 3);
  assert.ok(ai.every((c) => !(c.body.dimensions ?? []).includes("query")), "AI 실적은 검색어로 나눌 수 없다");

  assert.equal(report.connected, true);
  assert.equal(report.total.clicks, 3);
  assert.equal(report.previousTotal.clicks, 9);
  assert.equal(report.ai.pages[0].key, "/about");
  assert.equal(report.ai.pages[0].position, null);
  assert.equal(report.fallingPages[0].key, "/about");
  assert.equal(report.nearQueries[0].key, "부산 법무사");
});

test("30분 안에 다시 열면 Google을 다시 부르지 않는다", async () => {
  const google = fakeGoogle();
  await buildSearchConsoleReport(env, 28, { fetch: google.fetch, now: NOW });
  const count = google.calls.length;
  await buildSearchConsoleReport(env, 28, { fetch: google.fetch, now: NOW + 60_000 });
  assert.equal(google.calls.length, count);
});

test("오류 문구에 키나 Google 응답 원문이 새지 않는다", async () => {
  const google = fakeGoogle({ status: 403 });
  await assert.rejects(buildSearchConsoleReport(env, 28, { fetch: google.fetch, now: NOW }), (err) => {
    assert.equal(err.code, "no_access");
    assert.ok(!/secret|PRIVATE/.test(err.message));
    return true;
  });
  assert.throws(() => parseServiceAccount("{잘못"), { code: "bad_credentials" });
  assert.throws(() => parseServiceAccount("{}"), { code: "bad_credentials" });
});

test("속성 고르기: 도메인 속성 우선, 미확인 속성 제외, 지정하면 그것만", () => {
  const domain = "sc-domain:xn--2j1br1na42lvxja38mk8r.kr";
  const both = [{ siteUrl: SITE, permissionLevel: "siteOwner" }, { siteUrl: domain, permissionLevel: "siteOwner" }];
  assert.equal(pickSite(both), domain);
  assert.equal(pickSite(both, SITE), SITE);
  assert.equal(pickSite(both, "https://other.kr/"), null);
  assert.equal(pickSite([{ siteUrl: SITE, permissionLevel: "siteUnverifiedUser" }]), null);
});

test("비교 기간은 겹치지 않고 길이가 같다", () => {
  assert.deepEqual(buildRanges(28, NOW), {
    current: { startDate: "2026-11-27", endDate: "2026-12-24" },
    previous: { startDate: "2026-10-30", endDate: "2026-11-26" },
  });
  assert.equal(normalizePeriod("9999"), 28);
  assert.equal(normalizePeriod("90"), 90);
});

test("슬래시만 다른 주소는 합치고, 사라진 페이지는 하락으로 남긴다", () => {
  const path = (u) => u.replace(/\/$/, "");
  const [row] = mergeRows([{ keys: ["/a"], clicks: 1, impressions: 10, position: 2 }, { keys: ["/a/"], clicks: 1, impressions: 30, position: 6 }], path);
  assert.deepEqual(row, { key: "/a", clicks: 2, impressions: 40, ctr: 5, position: 5 });
  const compared = comparePeriods([], [{ key: "/gone", clicks: 4, impressions: 80, ctr: 5, position: 3 }]);
  assert.equal(compared[0].prevClicks, 4);
  assert.equal(buildLists(compared, []).fallingPages[0].key, "/gone");
});
