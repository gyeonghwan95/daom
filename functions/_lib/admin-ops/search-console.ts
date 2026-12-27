/**
 * Google Search Console 실적 — 관리자 화면 전용(/api/admin/search-console).
 *
 * - 저장소가 공개라 검색 실적을 파일로 커밋하거나 정적 JSON으로 내보내지 않는다. 로그인한 관리자가 열 때 Google에서 바로 읽는다.
 * - 읽기 권한(webmasters.readonly)만 쓴다. 색인·사이트 설정은 바꾸지 않는다.
 * - KV를 쓰지 않는다(무료 한도 보호). 같은 인스턴스 안에서만 30분 기억한다.
 * - 환경변수: GSC_SERVICE_ACCOUNT_JSON(필수, Pages Secret) · GSC_SITE_URL(선택, 속성이 여럿일 때).
 *   연결 방법은 docs/SEARCH_CONSOLE_CONNECT.md.
 */

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const API_ROOT = "https://www.googleapis.com/webmasters/v3";
const READ_SCOPE = "https://www.googleapis.com/auth/webmasters.readonly";
const SITE_HOST = "xn--2j1br1na42lvxja38mk8r.kr";
/** 최근 2~3일은 집계가 끝나지 않아 뺀다 */
const DATA_LAG_DAYS = 3;
/** 생성형 AI 실적이 시작된 날(Google, 2026-12-09 공지) */
const AI_DATA_START = "2026-05-18";
const REPORT_TTL_MS = 30 * 60 * 1000;
const ROW_LIMIT = 5000;
const DAY_MS = 86_400_000;
export const SEARCH_CONSOLE_PERIODS = [7, 28, 90];

const tokenCache = new Map();
const reportCache = new Map();

/** 화면에 그대로 보여도 되는 오류 — 키나 Google 응답 원문은 담지 않는다 */
export class SearchConsoleError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

export function parseServiceAccount(raw) {
  const text = String(raw || "").trim();
  if (!text) return null;
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new SearchConsoleError("bad_credentials", "GSC_SERVICE_ACCOUNT_JSON이 JSON 형식이 아닙니다. 내려받은 키 파일 내용을 그대로 넣으세요.");
  }
  if (!parsed?.client_email || !parsed?.private_key) {
    throw new SearchConsoleError("bad_credentials", "서비스 계정 키가 아닙니다. client_email과 private_key가 든 JSON 키가 필요합니다.");
  }
  return { email: String(parsed.client_email), privateKey: String(parsed.private_key).replace(/\\n/g, "\n") };
}

function base64Url(input) {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : new Uint8Array(input);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function createAssertion(account, nowMs) {
  const iat = Math.floor(nowMs / 1000);
  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64Url(JSON.stringify({ iss: account.email, scope: READ_SCOPE, aud: TOKEN_URL, iat, exp: iat + 3600 }));
  let key;
  try {
    const der = atob(account.privateKey.replace(/-----[^-]+-----/g, "").replace(/\s+/g, ""));
    key = await crypto.subtle.importKey(
      "pkcs8",
      Uint8Array.from(der, (c) => c.charCodeAt(0)),
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["sign"],
    );
  } catch {
    throw new SearchConsoleError("bad_credentials", "서비스 계정의 private_key를 읽지 못했습니다. 키 파일을 다시 내려받아 넣으세요.");
  }
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(`${header}.${claims}`));
  return `${header}.${claims}.${base64Url(signature)}`;
}

async function getAccessToken(account, ctx) {
  const cached = tokenCache.get(account.email);
  if (cached && cached.expiresAt > ctx.now + 60_000) return cached.token;
  const res = await ctx.fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: await createAssertion(account, ctx.now),
    }).toString(),
  });
  if (!res.ok) throw new SearchConsoleError("auth_failed", "Google이 서비스 계정을 확인하지 못했습니다. 키가 삭제됐는지 확인하세요.");
  const body = await res.json();
  tokenCache.set(account.email, { token: body.access_token, expiresAt: ctx.now + Number(body.expires_in || 3600) * 1000 });
  return body.access_token;
}

async function callApi(path, token, ctx, body) {
  const res = await ctx.fetch(`${API_ROOT}${path}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (res.ok) return res.json();
  if (res.status === 403) {
    throw new SearchConsoleError("no_access", "권한이 없습니다. Search Console API를 켰는지, 서비스 계정 이메일을 속성 사용자로 추가했는지 확인하세요.");
  }
  if (res.status === 429) throw new SearchConsoleError("rate_limited", "Google 요청 한도에 걸렸습니다. 잠시 뒤 다시 여세요.");
  throw new SearchConsoleError("google_error", `Search Console이 응답하지 않았습니다(HTTP ${res.status}).`);
}

/** 도메인 속성을 먼저, 없으면 https 주소 속성을 고른다 */
export function pickSite(entries, preferred) {
  const urls = (entries || []).filter((e) => e.permissionLevel !== "siteUnverifiedUser").map((e) => e.siteUrl);
  if (preferred) return urls.includes(preferred) ? preferred : null;
  return urls.find((u) => u === `sc-domain:${SITE_HOST}`) ?? urls.find((u) => u === `https://${SITE_HOST}/`) ?? null;
}

const isoDay = (ms) => new Date(ms).toISOString().slice(0, 10);

/** 최근 days일과 바로 앞 같은 길이 */
export function buildRanges(days, nowMs) {
  const end = nowMs - DATA_LAG_DAYS * DAY_MS;
  const start = end - (days - 1) * DAY_MS;
  return {
    current: { startDate: isoDay(start), endDate: isoDay(end) },
    previous: { startDate: isoDay(start - days * DAY_MS), endDate: isoDay(start - DAY_MS) },
  };
}

function toPath(url) {
  try {
    return decodeURIComponent(new URL(url).pathname).replace(/(.)\/$/, "$1").normalize("NFC");
  } catch {
    return String(url);
  }
}

const round = (value, digits) => Math.round(value * 10 ** digits) / 10 ** digits;

/** 주소 끝 슬래시·#조각만 다른 줄을 한 페이지로 합친다(순위는 노출 가중 평균) */
export function mergeRows(rows, toKey) {
  const merged = new Map();
  for (const row of rows || []) {
    const key = toKey(row.keys[0]);
    const cur = merged.get(key) ?? { key, clicks: 0, impressions: 0, weighted: 0, ranked: false };
    cur.clicks += row.clicks;
    cur.impressions += row.impressions;
    if (typeof row.position === "number") {
      cur.weighted += row.position * row.impressions;
      cur.ranked = true;
    }
    merged.set(key, cur);
  }
  return [...merged.values()].map(({ key, clicks, impressions, weighted, ranked }) => ({
    key,
    clicks,
    impressions,
    ctr: impressions ? round((clicks / impressions) * 100, 1) : 0,
    position: ranked && impressions ? round(weighted / impressions, 1) : null,
  }));
}

/** 앞 기간 값을 붙인다. 이번 기간에 사라진 줄도 0으로 남겨 하락을 놓치지 않는다 */
export function comparePeriods(current, previous) {
  const before = new Map(previous.map((row) => [row.key, row]));
  const rows = current.map((row) => {
    const prev = before.get(row.key);
    before.delete(row.key);
    return { ...row, prevClicks: prev?.clicks ?? 0, prevImpressions: prev?.impressions ?? 0, prevPosition: prev?.position ?? null };
  });
  for (const prev of before.values()) {
    rows.push({
      key: prev.key, clicks: 0, impressions: 0, ctr: 0, position: null,
      prevClicks: prev.clicks, prevImpressions: prev.impressions, prevPosition: prev.position,
    });
  }
  return rows;
}

/** 살펴볼 목록 — 판단은 사람이 한다. 여기서 페이지를 고치거나 색인에서 빼지 않는다 */
export function buildLists(pages, queries) {
  const byLoss = (a, b) => a.clicks - a.prevClicks - (b.clicks - b.prevClicks) || a.impressions - a.prevImpressions - (b.impressions - b.prevImpressions);
  return {
    topPages: [...pages].sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions).slice(0, 50),
    topQueries: [...queries].sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions).slice(0, 50),
    fallingPages: pages
      .filter((r) => r.prevImpressions >= 20 && (r.clicks < r.prevClicks || r.impressions < r.prevImpressions * 0.6))
      .sort(byLoss)
      .slice(0, 50),
    nearQueries: queries
      .filter((r) => r.impressions >= 10 && r.position != null && r.position > 3 && r.position <= 15)
      .sort((a, b) => b.impressions - a.impressions)
      .slice(0, 50),
  };
}

const EMPTY_TOTAL = { clicks: 0, impressions: 0, ctr: 0, position: null };
function totalOf(body) {
  const row = body?.rows?.[0];
  if (!row) return EMPTY_TOTAL;
  return {
    clicks: row.clicks,
    impressions: row.impressions,
    ctr: round(row.ctr * 100, 1),
    position: typeof row.position === "number" ? round(row.position, 1) : null,
  };
}

export function normalizePeriod(value) {
  const days = Number(value);
  return SEARCH_CONSOLE_PERIODS.includes(days) ? days : 28;
}

export async function buildSearchConsoleReport(env, daysInput, options = {}) {
  const ctx = { fetch: options.fetch ?? ((...args) => fetch(...args)), now: options.now ?? Date.now() };
  const days = normalizePeriod(daysInput);
  const account = parseServiceAccount(env.GSC_SERVICE_ACCOUNT_JSON);
  if (!account) return { connected: false };

  const cacheKey = `${account.email}|${env.GSC_SITE_URL || ""}|${days}`;
  const cached = reportCache.get(cacheKey);
  if (cached && cached.expiresAt > ctx.now) return cached.report;

  const token = await getAccessToken(account, ctx);
  const sites = await callApi("/sites", token, ctx);
  const siteUrl = pickSite(sites.siteEntry, env.GSC_SITE_URL?.trim());
  if (!siteUrl) {
    throw new SearchConsoleError("no_site", "서비스 계정이 볼 수 있는 속성에 이 사이트가 없습니다. Search Console에서 서비스 계정 이메일을 사용자로 추가하세요.");
  }

  const { current, previous } = buildRanges(days, ctx.now);
  const query = (range, extra = {}) =>
    callApi(`/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`, token, ctx, { ...range, type: "web", rowLimit: ROW_LIMIT, ...extra });
  // AI 실적은 검색어·순위를 주지 않는다. 시작일 이전 기간은 묻지 않는다.
  const ai = { scope: "generativeAi" };
  const hasPreviousAi = previous.startDate >= AI_DATA_START;

  const [total, prevTotal, page, prevPage, term, prevTerm, aiTotal, aiPrevTotal, aiPage] = await Promise.all([
    query(current),
    query(previous),
    query(current, { dimensions: ["page"] }),
    query(previous, { dimensions: ["page"] }),
    query(current, { dimensions: ["query"] }),
    query(previous, { dimensions: ["query"] }),
    query(current, ai),
    hasPreviousAi ? query(previous, ai) : null,
    query(current, { ...ai, dimensions: ["page"] }),
  ]);

  const pages = comparePeriods(mergeRows(page.rows, toPath), mergeRows(prevPage.rows, toPath));
  const queries = comparePeriods(mergeRows(term.rows, String), mergeRows(prevTerm.rows, String));
  const report = {
    connected: true,
    siteUrl,
    days,
    range: current,
    previousRange: previous,
    total: totalOf(total),
    previousTotal: totalOf(prevTotal),
    ai: {
      total: totalOf(aiTotal),
      previousTotal: aiPrevTotal ? totalOf(aiPrevTotal) : null,
      pages: mergeRows(aiPage.rows, toPath).sort((a, b) => b.impressions - a.impressions).slice(0, 50),
    },
    pagesWithImpressions: pages.filter((r) => r.impressions > 0).length,
    ...buildLists(pages, queries),
    fetchedAt: new Date(ctx.now).toISOString(),
  };
  reportCache.set(cacheKey, { report, expiresAt: ctx.now + REPORT_TTL_MS });
  return report;
}

export function clearSearchConsoleCache() {
  tokenCache.clear();
  reportCache.clear();
}
