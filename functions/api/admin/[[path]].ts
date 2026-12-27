/**
 * /api/admin/* — OWNER_ADMIN only. Never expose to search engines.
 */
import {
  ADMIN_OPS_COOKIE,
  clearSessionCookieHeader,
  createSessionToken,
  formatKstDateTime,
  getAdminSecrets,
  isSafeCtaUrl,
  json,
  newId,
  normalizePath,
  parseCookie,
  sanitizeNoticeText,
  sessionCookieHeader,
  verifyPassword,
  verifySessionPayload,
} from "../../_lib/admin-ops/crypto";
import {
  appendAudit,
  buildAcquisitionReport,
  buildConversionsReport,
  buildDashboard,
  buildMonitoring,
  buildPagesReport,
  getDaily,
  getNoticeStatsMap,
  hasKv,
  kstDateRange,
  listEmailLogs,
  listNotices,
  resolveNoticeStatus,
  saveNotices,
} from "../../_lib/admin-ops/store";
import { buildSearchConsoleReport, SearchConsoleError } from "../../_lib/admin-ops/search-console";
import { deleteUndelivered, listUndelivered } from "../../_lib/quick-inquiry/undelivered";

const loginAttempts = new Map();

function clientIp(request) {
  return (
    request.headers.get("CF-Connecting-IP") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

/** Same-origin write guard (CSRF). Cookie auth alone is not enough for POST/PATCH. */
function assertSameOrigin(request) {
  const url = new URL(request.url);
  const origin = request.headers.get("Origin");
  if (origin) {
    try {
      if (new URL(origin).host !== url.host) {
        return json({ ok: false, code: "csrf", message: "Origin mismatch" }, 403);
      }
      return null;
    } catch {
      return json({ ok: false, code: "csrf", message: "Invalid Origin" }, 403);
    }
  }
  const referer = request.headers.get("Referer");
  if (referer) {
    try {
      if (new URL(referer).host !== url.host) {
        return json({ ok: false, code: "csrf", message: "Referer mismatch" }, 403);
      }
      return null;
    } catch {
      return json({ ok: false, code: "csrf", message: "Invalid Referer" }, 403);
    }
  }
  // Browsers always send Origin on cross-site POST; missing both is suspicious for writes.
  return json({ ok: false, code: "csrf", message: "Missing Origin" }, 403);
}

function rateLimited(ip) {
  const now = Date.now();
  const row = loginAttempts.get(ip) || { count: 0, start: now };
  if (now - row.start > 15 * 60 * 1000) {
    loginAttempts.set(ip, { count: 1, start: now });
    return false;
  }
  row.count += 1;
  loginAttempts.set(ip, row);
  return row.count > 5;
}

/**
 * 로그아웃하면 그 시각 이전에 발급된 세션을 모두 무효로 한다(쿠키를 지우는 것만으로는 복사된 토큰이 만료까지 살아 있었다).
 * 관리자 경로에서만 읽으므로 공개 페이지의 KV 사용량과는 무관하다.
 */
const SESSION_REVOKED_BEFORE_KEY = "admin:session-revoked-before";

async function isSessionActive(request, env, secrets) {
  const token = parseCookie(request.headers.get("Cookie"), ADMIN_OPS_COOKIE);
  const payload = await verifySessionPayload(token, secrets.secret);
  if (!payload) return false;
  if (!hasKv(env)) return true;
  const revokedBefore = Number((await env.ADMIN_KV.get(SESSION_REVOKED_BEFORE_KEY)) || 0);
  return Number(payload.iat || 0) >= revokedBefore;
}

async function requireAdmin(request, env) {
  const secrets = getAdminSecrets(env);
  if (!secrets.configured) {
    return { ok: false, response: json({ ok: false, code: "not_configured" }, 503) };
  }
  const valid = await isSessionActive(request, env, secrets);
  if (!valid) {
    return { ok: false, response: json({ ok: false, code: "unauthorized" }, 401) };
  }
  return { ok: true, secrets };
}

function routeKey(params) {
  const parts = params.path;
  if (!parts) return "";
  return Array.isArray(parts) ? parts.join("/") : String(parts);
}

export async function onRequest(context) {
  try {
    return await handleAdminRequest(context);
  } catch (err) {
    console.error("[api/admin]", err);
    return json(
      {
        ok: false,
        code: "internal_error",
        message: "관리자 API 처리 중 오류가 발생했습니다.",
      },
      500,
    );
  }
}

async function handleAdminRequest(context) {
  const { request, env, params } = context;
  const method = request.method.toUpperCase();
  const key = routeKey(params);

  if (method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Allow-Credentials": "true",
      },
    });
  }

  // --- auth ---
  if (key === "session" && method === "GET") {
    const secrets = getAdminSecrets(env);
    if (!secrets.configured) {
      return json({
        ok: true,
        authenticated: false,
        configured: false,
        storageConfigured: hasKv(env),
      });
    }
    const authenticated = await isSessionActive(request, env, secrets);
    return json({
      ok: true,
      authenticated,
      configured: true,
      storageConfigured: hasKv(env),
      role: "OWNER_ADMIN",
    });
  }

  if (key === "login" && method === "POST") {
    const csrf = assertSameOrigin(request);
    if (csrf) return csrf;
    const secrets = getAdminSecrets(env);
    if (!secrets.configured) {
      return json(
        { ok: false, code: "not_configured", message: "ADMIN_PASSWORD / ADMIN_SESSION_SECRET 필요" },
        503,
      );
    }
    if (rateLimited(clientIp(request))) {
      return json({ ok: false, code: "rate_limited", message: "잠시 후 다시 시도하세요." }, 429);
    }
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ ok: false, code: "bad_request" }, 400);
    }
    const okPw = await verifyPassword(String(body?.password || ""), secrets.password, secrets.secret);
    if (!okPw) {
      return json({ ok: false, code: "invalid_credentials", message: "비밀번호가 올바르지 않습니다." }, 401);
    }
    const token = await createSessionToken(secrets.secret);
    if (hasKv(env)) {
      await appendAudit(env, {
        id: newId("audit"),
        action: "login",
        createdAt: new Date().toISOString(),
        summary: `관리자 로그인 (${formatKstDateTime()})`,
      });
    }
    return json({ ok: true }, 200, { "Set-Cookie": sessionCookieHeader(token) });
  }

  if (key === "logout" && method === "POST") {
    const csrf = assertSameOrigin(request);
    if (csrf) return csrf;
    // 유효한 세션으로 로그아웃할 때만 서버 쪽 무효화를 기록한다(아무나 관리자 세션을 끊지 못하게)
    const secrets = getAdminSecrets(env);
    if (secrets.configured && hasKv(env) && (await isSessionActive(request, env, secrets))) {
      await env.ADMIN_KV.put(SESSION_REVOKED_BEFORE_KEY, String(Date.now()));
    }
    return json({ ok: true }, 200, { "Set-Cookie": clearSessionCookieHeader() });
  }

  const gate = await requireAdmin(request, env);
  if (!gate.ok) return gate.response;

  if (method !== "GET" && method !== "HEAD") {
    const csrf = assertSameOrigin(request);
    if (csrf) return csrf;
  }

  if (key === "dashboard" && method === "GET") {
    const data = await buildDashboard(env);
    return json({ ok: true, data });
  }

  if (key === "analytics" && method === "GET") {
    if (!hasKv(env)) {
      return json({ ok: true, data: { days: [], message: "아직 측정되지 않음 (ADMIN_KV 필요)" } });
    }
    const days = Number(new URL(request.url).searchParams.get("days") || "7");
    const list = kstDateRange(Math.min(Math.max(days, 1), 90));
    const series = [];
    for (const d of list) {
      series.push(await getDaily(env, d));
    }
    return json({ ok: true, data: { days: series } });
  }

  if (key === "acquisition" && method === "GET") {
    const days = Number(new URL(request.url).searchParams.get("days") || "30");
    const data = await buildAcquisitionReport(env, days, {
      waitUntil: context.waitUntil ? (task) => context.waitUntil(task) : undefined,
    });
    return json({ ok: true, data });
  }

  if (key === "pages" && method === "GET") {
    const days = Number(new URL(request.url).searchParams.get("days") || "30");
    const data = await buildPagesReport(env, days);
    return json({ ok: true, data });
  }

  // Google 검색·AI 실적(읽기 전용) — 연결 전이면 { connected: false }
  if (key === "search-console" && method === "GET") {
    try {
      const data = await buildSearchConsoleReport(env, new URL(request.url).searchParams.get("days"));
      return json({ ok: true, data });
    } catch (err) {
      if (!(err instanceof SearchConsoleError)) throw err;
      return json({ ok: false, code: err.code, message: err.message }, 503);
    }
  }

  if (key === "conversions" && method === "GET") {
    const data = await buildConversionsReport(env);
    return json({ ok: true, data });
  }

  if (key === "email" && method === "GET") {
    const logs = await listEmailLogs(env, 100);
    return json({
      ok: true,
      data: {
        logs,
        message: hasKv(env) ? undefined : "메일 로그 저장소 없음",
      },
    });
  }

  // 이메일·텔레그램이 모두 실패해 암호화 보관된 문의 — 관리자만 복호화해 본다
  if (key === "undelivered" && method === "GET") {
    const data = await listUndelivered(env);
    return json({ ok: true, data });
  }

  if (key.startsWith("undelivered/") && method === "DELETE") {
    const id = key.slice("undelivered/".length).split("/")[0];
    if (!/^[0-9a-f]{8,32}$/.test(id)) return json({ ok: false, code: "bad_request" }, 400);
    const removed = await deleteUndelivered(env, id);
    if (!removed) return json({ ok: false, code: "not_found" }, 404);
    await appendAudit(env, {
      id: newId("audit"),
      action: "undelivered_inquiry_done",
      entityType: "inquiry",
      entityId: id,
      createdAt: new Date().toISOString(),
      summary: "미전달 문의 처리 완료",
    });
    return json({ ok: true });
  }

  if (key === "monitoring" && method === "GET") {
    const dash = await buildMonitoring(env);
    return json({
      ok: true,
      data: {
        health: dash.health,
        alerts: dash.alerts,
        generatedAt: dash.generatedAt,
        lastEventAt: dash.lastEventAt,
        lastEventAgeMinutes: dash.lastEventAgeMinutes,
        ingest: dash.ingestToday,
        notice: dash.noticeToday,
        notifyChannels: dash.notifyChannels,
        kpis: {
          visitsToday: dash.kpis.visitsToday,
          sessionsToday: dash.kpis.sessionsToday,
          ctaToday: dash.kpis.ctaToday,
          consultSubmitToday: dash.kpis.consultSubmitToday,
          searchUsedToday: dash.kpis.searchUsedToday,
          toolUsedToday: dash.kpis.toolUsedToday,
          diagnosisCompleteToday: dash.kpis.diagnosisCompleteToday,
          emailSuccessToday: dash.kpis.emailSuccessToday,
          emailFailedToday: dash.kpis.emailFailedToday,
          naverPlaceToday: dash.kpis.naverPlaceToday,
        },
      },
    });
  }

  if (key === "notices" && method === "GET") {
    const notices = await listNotices(env);
    const now = new Date();
    const stats = await getNoticeStatsMap(env, 7);
    return json({
      ok: true,
      data: {
        notices: notices.map((n) => {
          const s = stats[n.id] || { impression: 0, click: 0, dismiss: 0 };
          const ctr =
            s.impression > 0
              ? Math.round((s.click / s.impression) * 1000) / 10
              : null;
          return {
            ...n,
            status: resolveNoticeStatus(n, now),
            stats7d: { ...s, ctr },
          };
        }),
        storageConfigured: hasKv(env),
      },
    });
  }

  if (key === "notices" && method === "POST") {
    if (!hasKv(env)) {
      return json({ ok: false, code: "no_storage", message: "ADMIN_KV가 필요합니다." }, 503);
    }
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ ok: false, code: "bad_request" }, 400);
    }
    const title = sanitizeNoticeText(body?.title, 80);
    const message = sanitizeNoticeText(body?.message, 2000);
    if (!title || !message) {
      return json({ ok: false, code: "validation", message: "제목과 내용이 필요합니다." }, 400);
    }
    const ctaUrl = body?.ctaUrl ? String(body.ctaUrl).trim() : "";
    if (ctaUrl && !isSafeCtaUrl(ctaUrl)) {
      return json({ ok: false, code: "validation", message: "CTA URL이 허용되지 않습니다." }, 400);
    }
    const nowIso = new Date().toISOString();
    const publishedAt = body?.publishedAt
      ? String(body.publishedAt)
      : nowIso;
    let status = body?.publishNow ? "active" : String(body?.status || "draft");
    if (body?.startAt && !body?.publishNow && status === "draft") {
      const startMs = Date.parse(body.startAt);
      if (!Number.isNaN(startMs) && startMs > Date.now()) status = "scheduled";
    }
    const notice = {
      id: newId("notice"),
      title,
      message,
      status,
      publishedAt,
      startAt: body?.startAt || (status === "active" ? nowIso : undefined),
      endAt: body?.endAt || undefined,
      displayScope: body?.displayScope || "all",
      selectedPaths: Array.isArray(body?.selectedPaths)
        ? body.selectedPaths.map(normalizePath).slice(0, 30)
        : undefined,
      position: body?.position || "bottom-left",
      style: body?.style || "notice",
      ctaLabel: body?.ctaLabel
        ? sanitizeNoticeText(body.ctaLabel, 40)
        : undefined,
      ctaUrl: ctaUrl || undefined,
      dismissible: body?.dismissible !== false,
      priority: Number(body?.priority) || 0,
      showPopup: body?.showPopup !== false,
      isPublicArchive: body?.isPublicArchive !== false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    const notices = await listNotices(env);
    notices.unshift(notice);
    await saveNotices(env, notices.slice(0, 100));
    await appendAudit(env, {
      id: newId("audit"),
      action: "notice_create",
      entityType: "notice",
      entityId: notice.id,
      createdAt: nowIso,
      summary: `공지 생성: ${notice.title}`,
    });
    return json({ ok: true, data: notice });
  }

  if (key.startsWith("notices/") && method === "DELETE") {
    if (!hasKv(env)) {
      return json({ ok: false, code: "no_storage" }, 503);
    }
    const id = key.slice("notices/".length).split("/")[0];
    const notices = await listNotices(env);
    const found = notices.find((n) => n.id === id);
    if (!found) return json({ ok: false, code: "not_found" }, 404);
    await saveNotices(
      env,
      notices.filter((n) => n.id !== id),
    );
    await appendAudit(env, {
      id: newId("audit"),
      action: "notice_delete",
      entityType: "notice",
      entityId: id,
      createdAt: new Date().toISOString(),
      summary: `공지 삭제: ${found.title}`,
    });
    return json({ ok: true });
  }

  if (key.startsWith("notices/") && (method === "PATCH" || method === "POST")) {
    if (!hasKv(env)) {
      return json({ ok: false, code: "no_storage" }, 503);
    }
    const id = key.slice("notices/".length).split("/")[0];
    const action = key.includes("/publish")
      ? "publish"
      : key.includes("/archive")
        ? "archive"
        : key.includes("/unpublish")
          ? "unpublish"
          : "patch";
    const notices = await listNotices(env);
    const idx = notices.findIndex((n) => n.id === id);
    if (idx < 0) return json({ ok: false, code: "not_found" }, 404);

    let body = {};
    if (method === "PATCH" || action === "patch") {
      try {
        body = await request.json();
      } catch {
        body = {};
      }
    }

    const current = notices[idx];
    const nowIso = new Date().toISOString();
    const next = { ...current, updatedAt: nowIso };

    if (action === "publish") {
      next.status = "active";
      next.startAt = next.startAt || nowIso;
      next.publishedAt = next.publishedAt || nowIso;
    } else if (action === "archive") {
      next.status = "archived";
    } else if (action === "unpublish") {
      next.status = "archived";
      next.endAt = nowIso;
    } else {
      if (body.title != null) next.title = sanitizeNoticeText(body.title, 80);
      if (body.message != null) next.message = sanitizeNoticeText(body.message, 2000);
      if (body.status != null) next.status = String(body.status);
      if (body.publishedAt !== undefined) next.publishedAt = body.publishedAt || undefined;
      if (body.startAt !== undefined) next.startAt = body.startAt || undefined;
      if (body.endAt !== undefined) next.endAt = body.endAt || undefined;
      if (body.displayScope != null) next.displayScope = body.displayScope;
      if (body.position != null) next.position = body.position;
      if (body.style != null) next.style = body.style;
      if (body.ctaLabel !== undefined) {
        next.ctaLabel = body.ctaLabel
          ? sanitizeNoticeText(body.ctaLabel, 40)
          : undefined;
      }
      if (body.ctaUrl !== undefined) {
        const u = body.ctaUrl ? String(body.ctaUrl).trim() : "";
        if (u && !isSafeCtaUrl(u)) {
          return json({ ok: false, code: "validation", message: "CTA URL이 허용되지 않습니다." }, 400);
        }
        next.ctaUrl = u || undefined;
      }
      if (body.dismissible != null) next.dismissible = Boolean(body.dismissible);
      if (body.priority != null) next.priority = Number(body.priority) || 0;
      if (body.showPopup != null) next.showPopup = Boolean(body.showPopup);
      if (body.isPublicArchive != null) next.isPublicArchive = Boolean(body.isPublicArchive);
      if (Array.isArray(body.selectedPaths)) {
        next.selectedPaths = body.selectedPaths.map(normalizePath).slice(0, 30);
      }
    }

    notices[idx] = next;
    await saveNotices(env, notices);
    await appendAudit(env, {
      id: newId("audit"),
      action: `notice_${action}`,
      entityType: "notice",
      entityId: id,
      createdAt: nowIso,
      summary: `공지 ${action}: ${next.title}`,
    });
    return json({ ok: true, data: next });
  }

  return json({ ok: false, code: "not_found", path: key }, 404);
}
