/**
 * ADMIN_KV store — notices, daily aggregates, email logs, audit.
 * Low-traffic single-admin design. No PII in analytics aggregates.
 */

import {
  addKstDays,
  formatKstDate,
  formatKstDateTime,
  getKstHour,
  isExcludedAnalyticsPath,
  kstDateRange,
  newId,
  normalizePath,
} from "./crypto";
import { invalidatePublicNoticeCache } from "./edge-cache";
import {
  ACQ_VERSION,
  applyAcquisition,
  buildAcquisitionPayload,
  dateRangeEnding,
  mergeAcquisition,
  slimDayForAcquisition,
} from "./acquisition";
import { countUndelivered } from "../quick-inquiry/undelivered";

/** Same-isolate GET memo. Does not reduce billed ops across isolates. */
const READ_MEMO_MS = 15_000;

const KEYS = {
  notices: "notices:all",
  emailLogs: "email:logs",
  audit: "audit:logs",
  jobs: "jobs:runs",
  recentActivity: "analytics:recent",
};

function ingestKey(date) {
  return `analytics:ingest:${date}`;
}

function emptyIngest(date) {
  return {
    date,
    skippedAdminSession: 0,
    skippedDedupe: 0,
    skippedAdminPath: 0,
    skippedEmptyUa: 0,
    skippedNoKv: 0,
    badRequest: 0,
    invalidType: 0,
    rateLimited: 0,
    storeError: 0,
    lastAt: null,
    lastReason: null,
  };
}

export async function bumpIngest(env, reason) {
  // Skip-path counters used to be GET+PUT on every rejected collect.
  // That turned bot/spam/dedupe into billed writes. Only persist store errors.
  if (reason !== "store_error") return;
  if (!hasKv(env)) return;
  try {
    const date = formatKstDate();
    const row = await getJson(env.ADMIN_KV, ingestKey(date), emptyIngest(date));
    row.storeError = (row.storeError || 0) + 1;
    row.lastAt = new Date().toISOString();
    row.lastReason = reason;
    await putJson(env.ADMIN_KV, ingestKey(date), row);
  } catch {
    /* never block collect */
  }
}

export async function getIngest(env, date) {
  if (!hasKv(env)) return emptyIngest(date);
  return getJson(env.ADMIN_KV, ingestKey(date), emptyIngest(date));
}

/** KV read-modify-write 충돌을 줄이기 위한 일별 샤드 수. 레거시 키도 읽기 병합. */
const ANALYTICS_SHARDS = 8;

function analyticsShard(ip) {
  const s = String(ip || "unknown");
  let h = 0;
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h % ANALYTICS_SHARDS;
}

function dayKey(date, shard) {
  return shard == null ? `analytics:day:${date}` : `analytics:day:${date}:s${shard}`;
}

function hourlyKey(date, shard) {
  return shard == null
    ? `analytics:hourly:${date}`
    : `analytics:hourly:${date}:s${shard}`;
}

function emptyDay(date) {
  return {
    date,
    visits: 0,
    sessions: 0,
    cta: 0,
    consultStart: 0,
    consultSubmit: 0,
    naverPlace: 0,
    naverPlaceReservation: 0,
    naverPlaceMap: 0,
    naverPlaceReview: 0,
    naverPlaceOther: 0,
    paths: {},
    sources: {},
    devices: { mobile: 0, desktop: 0, unknown: 0 },
    naverPlacePlacements: {},
    notices: {},
    destinations: {},
    searchUsed: 0,
    toolUsed: 0,
    diagnosisComplete: 0,
    eventsStored: 0,
    lastEventAt: null,
    hours: {},
  };
}

function emptyHourlyDay(date) {
  const hours = {};
  for (let h = 0; h < 24; h += 1) {
    hours[String(h)] = {
      pageViews: 0,
      cta: 0,
      consultSubmit: 0,
      naverPlace: 0,
      sources: {},
    };
  }
  return { date, hours };
}

function mergePathRow(target, source) {
  target.visits += source.visits || 0;
  target.cta += source.cta || 0;
  target.phone += source.phone || 0;
  target.kakao += source.kakao || 0;
  target.naver += source.naver || 0;
  target.consultStart += source.consultStart || 0;
  target.consultSubmit += source.consultSubmit || 0;
  target.naverPlace = (target.naverPlace || 0) + (source.naverPlace || 0);
  target.naverPlaceReservation =
    (target.naverPlaceReservation || 0) + (source.naverPlaceReservation || 0);
  target.mobile = (target.mobile || 0) + (source.mobile || 0);
  target.desktop = (target.desktop || 0) + (source.desktop || 0);
}

/** Merge encoded/decoded duplicate path keys for display aggregation */
export function mergePathStats(paths) {
  const merged = {};
  for (const [rawPath, stats] of Object.entries(paths || {})) {
    const key = normalizePath(rawPath);
    if (!merged[key]) merged[key] = emptyPath();
    mergePathRow(merged[key], stats);
  }
  return merged;
}

function emptyPath() {
  return {
    visits: 0,
    cta: 0,
    phone: 0,
    kakao: 0,
    naver: 0,
    consultStart: 0,
    consultSubmit: 0,
    naverPlace: 0,
    naverPlaceReservation: 0,
    mobile: 0,
    desktop: 0,
  };
}

/** Drop /admin·/api keys from a merged day so the owner is not a visitor. */
export function omitExcludedAnalyticsPaths(day) {
  if (!day?.paths) return day;
  const paths = {};
  let removedVisits = 0;
  let removedCta = 0;
  let removedConsultStart = 0;
  let removedConsultSubmit = 0;
  let removedNaverPlace = 0;
  let removedMobile = 0;
  let removedDesktop = 0;
  for (const [path, stats] of Object.entries(day.paths)) {
    if (isExcludedAnalyticsPath(path)) {
      removedVisits += stats?.visits || 0;
      removedCta += stats?.cta || 0;
      removedConsultStart += stats?.consultStart || 0;
      removedConsultSubmit += stats?.consultSubmit || 0;
      removedNaverPlace += stats?.naverPlace || 0;
      removedMobile += stats?.mobile || 0;
      removedDesktop += stats?.desktop || 0;
      continue;
    }
    paths[path] = stats;
  }
  day.paths = paths;
  day.visits = Math.max(0, (day.visits || 0) - removedVisits);
  day.cta = Math.max(0, (day.cta || 0) - removedCta);
  day.consultStart = Math.max(0, (day.consultStart || 0) - removedConsultStart);
  day.consultSubmit = Math.max(0, (day.consultSubmit || 0) - removedConsultSubmit);
  day.naverPlace = Math.max(0, (day.naverPlace || 0) - removedNaverPlace);
  if (day.devices) {
    day.devices.mobile = Math.max(0, (day.devices.mobile || 0) - removedMobile);
    day.devices.desktop = Math.max(0, (day.devices.desktop || 0) - removedDesktop);
  }
  return day;
}

function addNum(a, b) {
  return (a || 0) + (b || 0);
}

function mergeDay(target, source) {
  if (!source) return target;
  target.visits = addNum(target.visits, source.visits);
  target.sessions = addNum(target.sessions, source.sessions);
  target.cta = addNum(target.cta, source.cta);
  target.consultStart = addNum(target.consultStart, source.consultStart);
  target.consultSubmit = addNum(target.consultSubmit, source.consultSubmit);
  target.naverPlace = addNum(target.naverPlace, source.naverPlace);
  target.naverPlaceReservation = addNum(
    target.naverPlaceReservation,
    source.naverPlaceReservation,
  );
  target.naverPlaceMap = addNum(target.naverPlaceMap, source.naverPlaceMap);
  target.naverPlaceReview = addNum(target.naverPlaceReview, source.naverPlaceReview);
  target.naverPlaceOther = addNum(target.naverPlaceOther, source.naverPlaceOther);
  if (!target.devices) target.devices = { mobile: 0, desktop: 0, unknown: 0 };
  if (source.devices) {
    target.devices.mobile = addNum(target.devices.mobile, source.devices.mobile);
    target.devices.desktop = addNum(target.devices.desktop, source.devices.desktop);
    target.devices.unknown = addNum(target.devices.unknown, source.devices.unknown);
  }
  if (!target.sources) target.sources = {};
  for (const [k, v] of Object.entries(source.sources || {})) {
    target.sources[k] = addNum(target.sources[k], v);
  }
  if (!target.naverPlacePlacements) target.naverPlacePlacements = {};
  for (const [k, v] of Object.entries(source.naverPlacePlacements || {})) {
    target.naverPlacePlacements[k] = addNum(target.naverPlacePlacements[k], v);
  }
  if (!target.notices) target.notices = {};
  for (const [id, row] of Object.entries(source.notices || {})) {
    if (!target.notices[id]) target.notices[id] = { impression: 0, click: 0, dismiss: 0 };
    target.notices[id].impression = addNum(target.notices[id].impression, row.impression);
    target.notices[id].click = addNum(target.notices[id].click, row.click);
    target.notices[id].dismiss = addNum(target.notices[id].dismiss, row.dismiss);
  }
  if (!target.destinations) target.destinations = {};
  for (const [k, v] of Object.entries(source.destinations || {})) {
    target.destinations[k] = addNum(target.destinations[k], v);
  }
  if (!target.paths) target.paths = {};
  for (const [path, stats] of Object.entries(source.paths || {})) {
    if (!target.paths[path]) target.paths[path] = emptyPath();
    mergePathRow(target.paths[path], stats);
  }
  target.searchUsed = addNum(target.searchUsed, source.searchUsed);
  target.toolUsed = addNum(target.toolUsed, source.toolUsed);
  target.diagnosisComplete = addNum(
    target.diagnosisComplete,
    source.diagnosisComplete,
  );
  target.eventsStored = addNum(target.eventsStored, source.eventsStored);
  if (source.lastEventAt) {
    if (!target.lastEventAt || source.lastEventAt > target.lastEventAt) {
      target.lastEventAt = source.lastEventAt;
    }
  }
  if (source.hours) {
    if (!target.hours) target.hours = {};
    mergeHourly(target, source);
  }
  if (source.acq) mergeAcquisition(target, source.acq);
  return target;
}

function mergeHourly(target, source) {
  if (!source?.hours) return target;
  if (!target.hours) target.hours = emptyHourlyDay(target.date).hours;
  for (const [hour, row] of Object.entries(source.hours)) {
    if (!target.hours[hour]) {
      target.hours[hour] = {
        pageViews: 0,
        cta: 0,
        consultSubmit: 0,
        naverPlace: 0,
        sources: {},
      };
    }
    target.hours[hour].pageViews = addNum(target.hours[hour].pageViews, row.pageViews);
    target.hours[hour].cta = addNum(target.hours[hour].cta, row.cta);
    target.hours[hour].consultSubmit = addNum(
      target.hours[hour].consultSubmit,
      row.consultSubmit,
    );
    target.hours[hour].naverPlace = addNum(target.hours[hour].naverPlace, row.naverPlace);
    if (!target.hours[hour].sources) target.hours[hour].sources = {};
    for (const [k, v] of Object.entries(row.sources || {})) {
      target.hours[hour].sources[k] = addNum(target.hours[hour].sources[k], v);
    }
  }
  return target;
}

export function hasKv(env) {
  return Boolean(env?.ADMIN_KV);
}

function readMemo(kv) {
  if (!kv.__daomReadMemo) kv.__daomReadMemo = new Map();
  return kv.__daomReadMemo;
}

function cloneJson(value) {
  if (value == null) return value;
  return JSON.parse(JSON.stringify(value));
}

async function getJson(kv, key, fallback) {
  const memo = readMemo(kv);
  const hit = memo.get(key);
  if (hit && Date.now() - hit.at < READ_MEMO_MS) {
    if (hit.value == null) return cloneJson(fallback);
    return cloneJson(hit.value);
  }
  const raw = await kv.get(key);
  let value = fallback;
  if (raw) {
    try {
      value = JSON.parse(raw);
    } catch {
      value = fallback;
    }
  }
  memo.set(key, { at: Date.now(), value });
  return cloneJson(value);
}

async function putJson(kv, key, value) {
  const memo = readMemo(kv);
  memo.set(key, { at: Date.now(), value });
  await kv.put(key, JSON.stringify(value));
}

export async function listNotices(env) {
  if (!hasKv(env)) return [];
  return getJson(env.ADMIN_KV, KEYS.notices, []);
}

export async function listNoticesSafe(env) {
  try {
    return await listNotices(env);
  } catch {
    return [];
  }
}

export async function saveNotices(env, notices) {
  await putJson(env.ADMIN_KV, KEYS.notices, notices);
  await invalidatePublicNoticeCache();
}

export function resolveNoticeStatus(notice, now = new Date()) {
  if (notice.status === "archived" || notice.status === "draft") return notice.status;
  const t = now.getTime();
  const start = notice.startAt ? Date.parse(notice.startAt) : null;
  const end = notice.endAt ? Date.parse(notice.endAt) : null;
  if (start && !Number.isNaN(start) && t < start) return "scheduled";
  if (end && !Number.isNaN(end) && t > end) return "expired";
  if (notice.status === "scheduled" && start && t >= start) return "active";
  if (notice.status === "active") return "active";
  if (!notice.startAt && notice.status === "active") return "active";
  return notice.status;
}

export function toPublicNotice(notice) {
  const publishedAt =
    notice.publishedAt || notice.startAt || notice.createdAt || notice.updatedAt;
  return {
    id: notice.id,
    title: notice.title,
    message: notice.message,
    style: notice.style || "notice",
    ctaLabel: notice.ctaLabel,
    ctaUrl: notice.ctaUrl,
    dismissible: notice.dismissible !== false,
    priority: notice.priority || 0,
    publishedAt,
    updatedAt: notice.updatedAt,
    detailPath: `/공지사항/보기?id=${encodeURIComponent(notice.id)}`,
  };
}

export function filterActivePublicNotices(all, path = "/") {
  const now = new Date();
  const p = normalizePath(path);
  return (all || [])
    .map((n) => ({ ...n, status: resolveNoticeStatus(n, now) }))
    .filter((n) => n.status === "active")
    .filter((n) => n.showPopup !== false)
    .filter((n) => {
      if (n.displayScope === "all") return true;
      if (n.displayScope === "home") return p === "/";
      if (n.displayScope === "selected-pages") {
        return (n.selectedPaths || []).some((x) => normalizePath(x) === p);
      }
      return false;
    })
    .sort((a, b) => b.priority - a.priority || b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 1)
    .map(toPublicNotice);
}

export async function getActivePublicNotices(env, path = "/") {
  const all = await listNoticesSafe(env);
  return filterActivePublicNotices(all, path);
}

/** Notices eligible for public archive list / detail. */
export function isPublicListable(notice, now = new Date()) {
  const status = resolveNoticeStatus(notice, now);
  if (status === "draft" || status === "scheduled") return false;
  if (status === "active") return true;
  if (status === "expired" || status === "archived") {
    return notice.isPublicArchive !== false;
  }
  return false;
}

export function mapPublicNoticeList(all) {
  const now = new Date();
  return (all || [])
    .map((n) => ({ ...n, status: resolveNoticeStatus(n, now) }))
    .filter((n) => isPublicListable(n, now))
    .sort((a, b) => {
      const pa = a.publishedAt || a.createdAt || "";
      const pb = b.publishedAt || b.createdAt || "";
      return pb.localeCompare(pa);
    })
    .map((n) => ({
      id: n.id,
      title: n.title,
      publishedAt: n.publishedAt || n.startAt || n.createdAt,
      status: n.status === "active" ? "active" : n.status === "expired" ? "expired" : "archived",
      summary: String(n.message || "").slice(0, 120),
    }));
}

export function findPublicNoticeById(all, id) {
  if (!id) return null;
  const now = new Date();
  const found = (all || []).find((n) => n.id === id);
  if (!found) return null;
  const withStatus = { ...found, status: resolveNoticeStatus(found, now) };
  if (!isPublicListable(withStatus, now)) return null;
  return toPublicNotice(withStatus);
}

export async function listPublicNotices(env) {
  return mapPublicNoticeList(await listNoticesSafe(env));
}

export async function getPublicNoticeById(env, id) {
  return findPublicNoticeById(await listNoticesSafe(env), id);
}

export async function deleteNotice(env, id) {
  const notices = await listNotices(env);
  const next = notices.filter((n) => n.id !== id);
  if (next.length === notices.length) return false;
  await saveNotices(env, next);
  return true;
}

export async function getDaily(env, date) {
  if (!hasKv(env)) return emptyDay(date);
  const keys = [
    dayKey(date),
    ...Array.from({ length: ANALYTICS_SHARDS }, (_, i) => dayKey(date, i)),
  ];
  const parts = await Promise.all(
    keys.map((key) => getJson(env.ADMIN_KV, key, null)),
  );
  const day = emptyDay(date);
  for (const part of parts) mergeDay(day, part);
  day.paths = mergePathStats(day.paths);
  omitExcludedAnalyticsPaths(day);
  return day;
}

async function getHourly(env, date) {
  if (!hasKv(env)) return emptyHourlyDay(date);
  const row = emptyHourlyDay(date);
  const dayKeys = [
    dayKey(date),
    ...Array.from({ length: ANALYTICS_SHARDS }, (_, i) => dayKey(date, i)),
  ];
  const hourlyKeys = [
    hourlyKey(date),
    ...Array.from({ length: ANALYTICS_SHARDS }, (_, i) => hourlyKey(date, i)),
  ];
  const parts = await Promise.all(
    [...dayKeys, ...hourlyKeys].map((key) => getJson(env.ADMIN_KV, key, null)),
  );
  for (const part of parts) mergeHourly(row, part);
  return row;
}

/** Nested on the daily shard — one PUT instead of a second hourly key. */
function applyHourly(day, hour, event) {
  const type = event?.type;
  const tracked =
    type === "page_view" ||
    type === "cta_click" ||
    type === "phone_click" ||
    type === "kakao_click" ||
    type === "naver_click" ||
    type === "consultation_submit" ||
    type === "collaboration_submit" ||
    type === "lecture_inquiry_submit" ||
    type === "naver_place_click";
  if (!tracked) return;
  if (!day.hours) day.hours = {};
  const key = String(hour);
  if (!day.hours[key]) {
    day.hours[key] = {
      pageViews: 0,
      cta: 0,
      consultSubmit: 0,
      naverPlace: 0,
      sources: {},
    };
  }
  const h = day.hours[key];
  if (!h.sources) h.sources = {};
  switch (type) {
    case "page_view":
      h.pageViews += 1;
      {
        const source = event.referrerType || event.referrerHost || "direct";
        h.sources[source] = (h.sources[source] || 0) + 1;
      }
      break;
    case "cta_click":
    case "phone_click":
    case "kakao_click":
    case "naver_click":
      h.cta += 1;
      break;
    case "consultation_submit":
    case "collaboration_submit":
    case "lecture_inquiry_submit":
      h.consultSubmit += 1;
      break;
    case "naver_place_click":
      h.naverPlace += 1;
      break;
    default:
      break;
  }
}

const ACTIVITY_EVENTS = new Set([
  "cta_click",
  "phone_click",
  "kakao_click",
  "naver_click",
  "consultation_start",
  "consultation_submit",
  "collaboration_submit",
  "lecture_inquiry_submit",
  "naver_place_click",
  "search_used",
  "tool_used",
  "diagnosis_complete",
  "notice_click",
]);

function activityMeta(meta) {
  if (!meta || typeof meta !== "object") return undefined;
  const out = {};
  for (const [k, v] of Object.entries(meta)) {
    if (k === "sid") continue;
    out[k] = String(v).slice(0, k === "dest" ? 160 : 80);
  }
  return Object.keys(out).length ? out : undefined;
}

async function pushRecentActivity(env, event, path) {
  if (!ACTIVITY_EVENTS.has(event.type)) return;
  const list = await getJson(env.ADMIN_KV, KEYS.recentActivity, []);
  const device =
    event.deviceType === "mobile" || event.deviceType === "desktop"
      ? event.deviceType
      : "unknown";
  list.unshift({
    id: newId("act"),
    at: new Date().toISOString(),
    path,
    eventType: event.type,
    referrerType: event.referrerType || "direct",
    deviceType: device,
    meta: activityMeta(event.meta),
  });
  await putJson(env.ADMIN_KV, KEYS.recentActivity, list.slice(0, 80));
}

function noteSession(day, sid) {
  if (!sid) return;
  if (!day.sessionSeen) day.sessionSeen = {};
  if (day.sessionSeen[sid]) return;
  if (Object.keys(day.sessionSeen).length >= 2000) return;
  day.sessionSeen[sid] = 1;
  day.sessions = (day.sessions || 0) + 1;
}

function bumpDestination(day, event) {
  const dest = String(event.meta?.dest || "").slice(0, 160);
  if (!dest) return;
  const click = new Set([
    "cta_click",
    "phone_click",
    "kakao_click",
    "naver_click",
    "naver_place_click",
    "consultation_start",
  ]);
  if (!click.has(event.type)) return;
  const kind = String(event.meta?.kind || event.type).slice(0, 40);
  const key = `${kind}|${dest}`.slice(0, 180);
  if (!day.destinations) day.destinations = {};
  if (day.destinations[key] == null && Object.keys(day.destinations).length >= 80) {
    return;
  }
  day.destinations[key] = (day.destinations[key] || 0) + 1;
}

export async function listRecentActivity(env, limit = 20) {
  if (!hasKv(env)) return [];
  const list = await getJson(env.ADMIN_KV, KEYS.recentActivity, []);
  return list
    .filter((row) => !isExcludedAnalyticsPath(row?.path || ""))
    .slice(0, limit);
}

export async function recordAnalyticsEvent(env, event) {
  if (!hasKv(env)) return { ok: false, reason: "no_storage" };
  const now = new Date();
  const date = formatKstDate(now);
  const hour = getKstHour(now);
  const shard = analyticsShard(event.ip);
  const day = await getJson(env.ADMIN_KV, dayKey(date, shard), emptyDay(date));
  const path = normalizePath(event.path || "/");
  if (isExcludedAnalyticsPath(path)) {
    return { ok: true, skipped: true, reason: "admin_path" };
  }
  if (!day.paths) day.paths = {};
  if (!day.paths[path]) day.paths[path] = emptyPath();
  const row = day.paths[path];
  day.lastEventAt = now.toISOString();
  day.eventsStored = (day.eventsStored || 0) + 1;

  switch (event.type) {
    case "page_view":
      day.visits += 1;
      row.visits += 1;
      noteSession(day, event.sid);
      if (event.deviceType === "mobile") {
        day.devices.mobile += 1;
        row.mobile = (row.mobile || 0) + 1;
      } else if (event.deviceType === "desktop") {
        day.devices.desktop += 1;
        row.desktop = (row.desktop || 0) + 1;
      } else {
        day.devices.unknown += 1;
      }
      break;
    case "cta_click":
      day.cta += 1;
      row.cta += 1;
      break;
    case "phone_click":
      day.cta += 1;
      row.phone += 1;
      row.cta += 1;
      break;
    case "kakao_click":
      day.cta += 1;
      row.kakao += 1;
      row.cta += 1;
      break;
    case "naver_click":
      day.cta += 1;
      row.naver += 1;
      row.cta += 1;
      break;
    case "consultation_start":
      day.consultStart += 1;
      row.consultStart += 1;
      break;
    case "consultation_submit":
    case "collaboration_submit":
    case "lecture_inquiry_submit":
      day.consultSubmit += 1;
      row.consultSubmit += 1;
      break;
    case "naver_place_click": {
      day.naverPlace = (day.naverPlace || 0) + 1;
      row.naverPlace = (row.naverPlace || 0) + 1;
      const variant = String(event.meta?.variant || "place");
      const placement = String(event.meta?.placement || "other").slice(0, 40);
      if (variant === "reservation") {
        day.naverPlaceReservation = (day.naverPlaceReservation || 0) + 1;
        row.naverPlaceReservation = (row.naverPlaceReservation || 0) + 1;
      } else if (variant === "map") {
        day.naverPlaceMap = (day.naverPlaceMap || 0) + 1;
      } else if (variant === "review") {
        day.naverPlaceReview = (day.naverPlaceReview || 0) + 1;
      } else {
        day.naverPlaceOther = (day.naverPlaceOther || 0) + 1;
      }
      if (!day.naverPlacePlacements) day.naverPlacePlacements = {};
      day.naverPlacePlacements[placement] =
        (day.naverPlacePlacements[placement] || 0) + 1;
      break;
    }
    case "notice_impression":
    case "notice_click":
    case "notice_dismiss": {
      if (!day.notices) day.notices = {};
      const noticeId = String(event.meta?.noticeId || "unknown").slice(0, 64);
      if (!day.notices[noticeId]) {
        day.notices[noticeId] = { impression: 0, click: 0, dismiss: 0 };
      }
      if (event.type === "notice_impression") day.notices[noticeId].impression += 1;
      if (event.type === "notice_click") day.notices[noticeId].click += 1;
      if (event.type === "notice_dismiss") day.notices[noticeId].dismiss += 1;
      break;
    }
    case "search_used":
      day.searchUsed = (day.searchUsed || 0) + 1;
      break;
    case "tool_used":
      day.toolUsed = (day.toolUsed || 0) + 1;
      break;
    case "diagnosis_complete":
      day.diagnosisComplete = (day.diagnosisComplete || 0) + 1;
      break;
    default:
      break;
  }

  const source = event.referrerType || event.referrerHost || "direct";
  day.sources[source] = (day.sources[source] || 0) + (event.type === "page_view" ? 1 : 0);
  bumpDestination(day, event);
  applyHourly(day, hour, event);
  applyAcquisition(day, event);

  await putJson(env.ADMIN_KV, dayKey(date, shard), day);
  await pushRecentActivity(env, event, path);
  return { ok: true };
}

export async function appendEmailLog(env, entry) {
  if (!hasKv(env)) return;
  const logs = await getJson(env.ADMIN_KV, KEYS.emailLogs, []);
  logs.unshift(entry);
  await putJson(env.ADMIN_KV, KEYS.emailLogs, logs.slice(0, 500));
}

export async function listEmailLogs(env, limit = 50) {
  if (!hasKv(env)) return [];
  const logs = await getJson(env.ADMIN_KV, KEYS.emailLogs, []);
  return logs.slice(0, limit);
}

export async function appendAudit(env, entry) {
  if (!hasKv(env)) return;
  const logs = await getJson(env.ADMIN_KV, KEYS.audit, []);
  logs.unshift(entry);
  await putJson(env.ADMIN_KV, KEYS.audit, logs.slice(0, 200));
}

export async function listAudit(env, limit = 30) {
  if (!hasKv(env)) return [];
  const logs = await getJson(env.ADMIN_KV, KEYS.audit, []);
  return logs.slice(0, limit);
}

function sumNoticeStats(day) {
  let impression = 0;
  let click = 0;
  let dismiss = 0;
  for (const row of Object.values(day?.notices || {})) {
    impression += row?.impression || 0;
    click += row?.click || 0;
    dismiss += row?.dismiss || 0;
  }
  return { impression, click, dismiss };
}

export async function buildDashboard(env) {
  const storageConfigured = hasKv(env);
  const today = formatKstDate();
  const yesterday = addKstDays(today, -1);
  const last7 = kstDateRange(7);
  const prev7 = kstDateRange(14).slice(0, 7);

  let visitsToday = null;
  let visitsYesterday = null;
  let visits7d = null;
  let visitsPrev7d = null;
  let sessionsToday = null;
  let sessionsYesterday = null;
  let sessions7d = null;
  let consultSubmitToday = null;
  let ctaToday = null;
  let consultStartToday = null;
  let emailSuccessToday = null;
  let emailFailedToday = null;
  let visitsByDay = [];
  let topPathsToday = [];
  let emailRecent = [];
  let recentAudit = [];
  let notices = [];
  let naverPlaceToday = null;
  let naverPlace7d = null;
  let naverReservationToday = null;
  let naverPlaceByPlacement = [];
  let naverPlaceTopPaths = [];
  let sourcesToday = [];
  let devicesToday = null;
  let hourlyToday = null;
  let hourlyYesterday = null;
  let hourly7DayAvg = null;
  let hourlyInsights = null;
  let recentActivity = [];
  let funnelToday = null;
  let lastEventAt = null;
  let visitsSameHourAvg7d = null;
  let searchUsedToday = null;
  let toolUsedToday = null;
  let diagnosisCompleteToday = null;
  let noticeToday = null;
  let ingestToday = null;
  let lastEventAgeMinutes = null;
  const notifyChannels = {
    telegram: Boolean(
      env.TELEGRAM_BOT_TOKEN?.trim() && env.TELEGRAM_CHAT_ID?.trim(),
    ),
    email: Boolean(
      env.RESEND_API_KEY?.trim() &&
        String(env.INQUIRY_FROM_EMAIL || "").includes("@") &&
        env.INQUIRY_TO_EMAIL?.trim(),
    ),
  };

  if (storageConfigured) {
    const dayToday = await getDaily(env, today);
    const dayY = await getDaily(env, yesterday);
    visitsToday = dayToday.visits;
    visitsYesterday = dayY.visits;
    sessionsToday = dayToday.sessions || 0;
    sessionsYesterday = dayY.sessions || 0;
    consultSubmitToday = dayToday.consultSubmit;
    ctaToday = dayToday.cta;
    consultStartToday = dayToday.consultStart;
    naverPlaceToday = dayToday.naverPlace || 0;
    naverReservationToday = dayToday.naverPlaceReservation || 0;
    lastEventAt = dayToday.lastEventAt || null;
    devicesToday = dayToday.devices || { mobile: 0, desktop: 0, unknown: 0 };
    searchUsedToday = dayToday.searchUsed || 0;
    toolUsedToday = dayToday.toolUsed || 0;
    diagnosisCompleteToday = dayToday.diagnosisComplete || 0;
    noticeToday = sumNoticeStats(dayToday);
    if (lastEventAt) {
      lastEventAgeMinutes = Math.max(
        0,
        Math.round((Date.now() - Date.parse(lastEventAt)) / 60000),
      );
    }
    const ingestRow = await getIngest(env, today);
    ingestToday = {
      ...ingestRow,
      stored: dayToday.eventsStored || 0,
    };

    sourcesToday = Object.entries(dayToday.sources || {})
      .map(([source, count]) => ({ source, count }))
      .sort((a, b) => b.count - a.count);

    funnelToday = {
      pageViews: dayToday.visits,
      cta: dayToday.cta,
      consultStart: dayToday.consultStart,
      consultSubmit: dayToday.consultSubmit,
      mailSuccess: null,
    };

    const mapHourly = (hourlyRow) =>
      Object.entries(hourlyRow.hours || {}).map(([hour, v]) => ({
        hour: Number(hour),
        pageViews: v.pageViews || 0,
        cta: v.cta || 0,
        consultSubmit: v.consultSubmit || 0,
        naverPlace: v.naverPlace || 0,
        sources: v.sources || {},
      }));
    const [hourlyRow, hourlyYRow] = await Promise.all([
      getHourly(env, today),
      getHourly(env, yesterday),
    ]);
    hourlyToday = mapHourly(hourlyRow);
    hourlyYesterday = mapHourly(hourlyYRow);

    const avgBuckets = {};
    for (let h = 0; h < 24; h += 1) avgBuckets[h] = { pageViews: 0, days: 0 };
    for (const d of last7) {
      const row = await getHourly(env, d);
      for (const [hour, v] of Object.entries(row.hours || {})) {
        const n = Number(hour);
        avgBuckets[n].pageViews += v.pageViews || 0;
        avgBuckets[n].days += 1;
      }
    }
    hourly7DayAvg = Object.entries(avgBuckets).map(([hour, v]) => ({
      hour: Number(hour),
      pageViews: v.days > 0 ? Math.round((v.pageViews / v.days) * 10) / 10 : 0,
    }));

    const currentHour = getKstHour();
    let sumTodayToNow = 0;
    let sumAvgToNow = 0;
    for (let h = 0; h <= currentHour; h += 1) {
      sumTodayToNow += hourlyToday.find((x) => x.hour === h)?.pageViews || 0;
      sumAvgToNow += hourly7DayAvg.find((x) => x.hour === h)?.pageViews || 0;
    }
    if (sumAvgToNow > 0) {
      visitsSameHourAvg7d = Math.round((sumTodayToNow / sumAvgToNow - 1) * 1000) / 10;
    }

    let peakHour = null;
    let peakViews = 0;
    for (const row of hourlyToday) {
      if (row.pageViews > peakViews) {
        peakViews = row.pageViews;
        peakHour = row.hour;
      }
    }
    let avgPeakHour = null;
    let avgPeakViews = 0;
    for (const row of hourly7DayAvg) {
      if (row.pageViews > avgPeakViews) {
        avgPeakViews = row.pageViews;
        avgPeakHour = row.hour;
      }
    }
    let yPeakHour = null;
    let yPeakViews = 0;
    for (const row of hourlyYesterday) {
      if (row.pageViews > yPeakViews) {
        yPeakViews = row.pageViews;
        yPeakHour = row.hour;
      }
    }
    hourlyInsights = {
      peakHourToday: peakHour,
      peakViewsToday: peakViews,
      peakHourYesterday: yPeakHour,
      peakViewsYesterday: yPeakViews,
      peakHour7DayAvg: avgPeakHour,
      visitsSameHourVs7DayAvgPct: visitsSameHourAvg7d,
    };

    let v7 = 0;
    let vp = 0;
    let np7 = 0;
    let s7 = 0;
    const series = [];
    for (const d of last7) {
      const day = await getDaily(env, d);
      v7 += day.visits;
      s7 += day.sessions || 0;
      np7 += day.naverPlace || 0;
      series.push({
        date: d,
        visits: day.visits,
        sessions: day.sessions || 0,
        submits: day.consultSubmit,
        cta: day.cta,
        naverPlace: day.naverPlace || 0,
        mobile: day.devices?.mobile || 0,
        desktop: day.devices?.desktop || 0,
        sources: day.sources || {},
      });
    }
    for (const d of prev7) {
      const day = await getDaily(env, d);
      vp += day.visits;
    }
    visits7d = v7;
    visitsPrev7d = vp;
    sessions7d = s7;
    naverPlace7d = np7;
    visitsByDay = series;

    topPathsToday = Object.entries(dayToday.paths)
      .map(([path, s]) => ({
        path,
        visits: s.visits,
        cta: s.cta,
        consultSubmit: s.consultSubmit || 0,
        naverPlace: s.naverPlace || 0,
        mobile: s.mobile || 0,
        desktop: s.desktop || 0,
      }))
      .sort((a, b) => b.visits - a.visits)
      .slice(0, 10);

    naverPlaceTopPaths = Object.entries(dayToday.paths)
      .map(([path, s]) => ({
        path,
        visits: s.visits || 0,
        naverPlace: s.naverPlace || 0,
        reservation: s.naverPlaceReservation || 0,
        ctr:
          s.visits > 0
            ? Math.round(((s.naverPlace || 0) / s.visits) * 1000) / 10
            : null,
      }))
      .filter((r) => r.naverPlace > 0)
      .sort((a, b) => b.naverPlace - a.naverPlace)
      .slice(0, 15);

    naverPlaceByPlacement = Object.entries(dayToday.naverPlacePlacements || {})
      .map(([placement, count]) => ({ placement, count }))
      .sort((a, b) => b.count - a.count);

    emailRecent = await listEmailLogs(env, 200);
    const allEmail = emailRecent;
    emailSuccessToday = allEmail.filter(
      (e) => e.status === "success" && isSameKstDay(e.timestamp, today),
    ).length;
    emailFailedToday = allEmail.filter(
      (e) => e.status === "failed" && isSameKstDay(e.timestamp, today),
    ).length;
    if (funnelToday) funnelToday.mailSuccess = emailSuccessToday;

    recentAudit = await listAudit(env, 15);
    notices = await listNotices(env);
    recentActivity = await listRecentActivity(env, 80);
  }

  const now = new Date();
  const activeNotices = notices
    .map((n) => ({ ...n, status: resolveNoticeStatus(n, now) }))
    .filter((n) => n.status === "active");

  const alerts = [];
  if (!storageConfigured) {
    alerts.push({
      id: "no-kv",
      level: "warning",
      title: "ADMIN_KV 미연결",
      detail: "Cloudflare KV 바인딩 ADMIN_KV를 연결하면 통계·공지·메일 로그가 저장됩니다.",
    });
  }
  if (emailFailedToday && emailFailedToday > 0) {
    alerts.push({
      id: "email-fail",
      level: "critical",
      title: `상담메일 실패 ${emailFailedToday}건`,
      detail: "Resend/Telegram 설정·도메인 인증·Secret을 확인하세요.",
      href: "/admin/email",
    });
  }
  // 이메일·텔레그램이 모두 실패해 보관함에 남은 문의(src/lib/quick-inquiry/core/undelivered.ts)
  const undeliveredCount = storageConfigured ? await countUndelivered(env) : 0;
  if (undeliveredCount > 0) {
    alerts.push({
      id: "undelivered-inquiry",
      level: "critical",
      title: `전달되지 않은 문의 ${undeliveredCount}건`,
      detail: "메일·텔레그램 전달이 모두 실패해 보관된 문의입니다. 내용을 확인해 연락한 뒤 처리 완료로 지우세요.",
      href: "/admin/email#undelivered",
    });
  }
  if (lastEventAt) {
    const ageMs = Date.now() - Date.parse(lastEventAt);
    if (ageMs > 6 * 60 * 60 * 1000) {
      alerts.push({
        id: "analytics-stale",
        level: "warning",
        title: "Analytics 데이터 지연",
        detail: `마지막 이벤트 ${formatKstDateTime(new Date(lastEventAt))} — 6시간 이상 새 이벤트 없음`,
        href: "/admin/monitoring",
      });
    }
  }
  if (ingestToday?.storeError > 0) {
    alerts.push({
      id: "ingest-error",
      level: "warning",
      title: `수집 저장 실패 ${ingestToday.storeError}건`,
      detail: "오늘 KV 기록 중 오류가 있었습니다. 바인딩·용량을 확인하세요.",
      href: "/admin/monitoring",
    });
  }
  if (!notifyChannels.telegram && !notifyChannels.email) {
    alerts.push({
      id: "notify-channel",
      level: "warning",
      title: "문의 전달 채널 미설정",
      detail: "Telegram 또는 Resend 환경변수가 없어 문의가 전달되지 않습니다.",
      href: "/admin/settings",
    });
  }

  const analyticsStatus = !storageConfigured
    ? "unknown"
    : lastEventAgeMinutes != null && lastEventAgeMinutes > 6 * 60
      ? "warn"
      : "ok";
  const emailStatus =
    emailFailedToday > 0 ? "warn" : storageConfigured ? "ok" : "unknown";
  const notifyStatus =
    notifyChannels.telegram || notifyChannels.email ? "ok" : "warn";

  const health = [
    {
      id: "public-site",
      label: "공개 사이트",
      status: "ok",
      detail: "정적 배포(Pages)",
      checkedAt: formatKstDateTime(),
    },
    {
      id: "storage",
      label: "저장소",
      status: storageConfigured ? "ok" : "warn",
      detail: storageConfigured ? "ADMIN_KV 연결됨" : "ADMIN_KV 없음",
      checkedAt: formatKstDateTime(),
    },
    {
      id: "analytics",
      label: "수집",
      status: analyticsStatus,
      detail: storageConfigured
        ? lastEventAt
          ? `마지막 ${formatKstDateTime(new Date(lastEventAt))}`
          : "오늘 이벤트 없음"
        : "수집 대기(KV 필요)",
      checkedAt: formatKstDateTime(),
    },
    {
      id: "email",
      label: "문의 전달",
      status: emailStatus,
      detail: storageConfigured
        ? emailSuccessToday || emailFailedToday
          ? `오늘 성공 ${emailSuccessToday ?? 0} / 실패 ${emailFailedToday ?? 0}`
          : "오늘 발송 없음"
        : "로그 저장소 없음",
      checkedAt: formatKstDateTime(),
    },
    {
      id: "notify",
      label: "전달 채널",
      status: notifyStatus,
      detail: [
        notifyChannels.telegram ? "Telegram" : null,
        notifyChannels.email ? "Resend" : null,
      ]
        .filter(Boolean)
        .join(" · ") || "미설정",
      checkedAt: formatKstDateTime(),
    },
  ];

  const summaryParts = [
    `오늘 페이지뷰 ${visitsToday ?? "—"}`,
    `세션 ${sessionsToday ?? "—"}`,
    `CTA ${ctaToday ?? "—"}`,
    `상담제출 ${consultSubmitToday ?? "—"}`,
    `네이버이동 ${naverPlaceToday ?? "—"}`,
    `메일실패 ${emailFailedToday ?? "—"}`,
    `경고 ${alerts.length}`,
  ];

  return {
    generatedAt: new Date().toISOString(),
    timezone: "Asia/Seoul",
    storageConfigured,
    kpis: {
      visitsToday,
      visitsYesterday,
      visits7d,
      visitsPrev7d,
      sessionsToday,
      sessionsYesterday,
      sessions7d,
      ctaToday,
      consultStartToday,
      consultSubmitToday,
      emailSuccessToday,
      emailFailedToday,
      activeNotices: activeNotices.length,
      alertCount: alerts.length,
      naverPlaceToday,
      naverPlace7d,
      naverReservationToday,
      visitsSameHourVs7DayAvgPct: visitsSameHourAvg7d,
      searchUsedToday,
      toolUsedToday,
      diagnosisCompleteToday,
    },
    summaryLine: summaryParts.join(" · "),
    alerts,
    topPathsToday,
    visitsByDay,
    emailRecent: emailRecent.slice(0, 10),
    activeNotices,
    health,
    recentAudit,
    naverPlaceByPlacement,
    naverPlaceTopPaths,
    sourcesToday,
    devicesToday,
    hourlyToday,
    hourlyYesterday,
    hourly7DayAvg,
    hourlyInsights,
    recentActivity,
    funnelToday,
    lastEventAt,
    lastEventAgeMinutes,
    ingestToday,
    noticeToday,
    notifyChannels,
  };
}

function isSameKstDay(timestamp, ymd) {
  if (!timestamp) return false;
  if (timestamp.startsWith(ymd)) return true;
  // ko-KR format: 2026. 08. 11. ...
  const compact = ymd.replace(/-/g, "");
  const digits = String(timestamp).replace(/\D/g, "").slice(0, 8);
  return digits === compact;
}

/** Monitoring page does not need the full 7-day hourly fan-out. */
export async function buildMonitoring(env) {
  const storageConfigured = hasKv(env);
  const today = formatKstDate();
  const notifyChannels = {
    telegram: Boolean(
      env.TELEGRAM_BOT_TOKEN?.trim() && env.TELEGRAM_CHAT_ID?.trim(),
    ),
    email: Boolean(
      env.RESEND_API_KEY?.trim() &&
        String(env.INQUIRY_FROM_EMAIL || "").includes("@") &&
        env.INQUIRY_TO_EMAIL?.trim(),
    ),
  };

  let visitsToday = null;
  let sessionsToday = null;
  let ctaToday = null;
  let consultSubmitToday = null;
  let searchUsedToday = null;
  let toolUsedToday = null;
  let diagnosisCompleteToday = null;
  let naverPlaceToday = null;
  let lastEventAt = null;
  let lastEventAgeMinutes = null;
  let ingestToday = null;
  let noticeToday = null;
  let emailSuccessToday = null;
  let emailFailedToday = null;
  let notices = [];

  if (storageConfigured) {
    const dayToday = await getDaily(env, today);
    visitsToday = dayToday.visits;
    sessionsToday = dayToday.sessions || 0;
    ctaToday = dayToday.cta;
    consultSubmitToday = dayToday.consultSubmit;
    searchUsedToday = dayToday.searchUsed || 0;
    toolUsedToday = dayToday.toolUsed || 0;
    diagnosisCompleteToday = dayToday.diagnosisComplete || 0;
    naverPlaceToday = dayToday.naverPlace || 0;
    lastEventAt = dayToday.lastEventAt || null;
    noticeToday = sumNoticeStats(dayToday);
    if (lastEventAt) {
      lastEventAgeMinutes = Math.max(
        0,
        Math.round((Date.now() - Date.parse(lastEventAt)) / 60000),
      );
    }
    const ingestRow = await getIngest(env, today);
    ingestToday = { ...ingestRow, stored: dayToday.eventsStored || 0 };
    const allEmail = await listEmailLogs(env, 200);
    emailSuccessToday = allEmail.filter(
      (e) => e.status === "success" && isSameKstDay(e.timestamp, today),
    ).length;
    emailFailedToday = allEmail.filter(
      (e) => e.status === "failed" && isSameKstDay(e.timestamp, today),
    ).length;
    notices = await listNotices(env);
  }

  const now = new Date();
  const activeNotices = notices
    .map((n) => ({ ...n, status: resolveNoticeStatus(n, now) }))
    .filter((n) => n.status === "active");

  const alerts = [];
  if (!storageConfigured) {
    alerts.push({
      id: "no-kv",
      level: "warning",
      title: "ADMIN_KV 미연결",
      detail: "Cloudflare KV 바인딩 ADMIN_KV를 연결하면 통계·공지·메일 로그가 저장됩니다.",
    });
  }
  if (emailFailedToday && emailFailedToday > 0) {
    alerts.push({
      id: "email-fail",
      level: "critical",
      title: `상담메일 실패 ${emailFailedToday}건`,
      detail: "Resend/Telegram 설정·도메인 인증·Secret을 확인하세요.",
      href: "/admin/email",
    });
  }
  if (!notifyChannels.telegram && !notifyChannels.email) {
    alerts.push({
      id: "notify-channel",
      level: "warning",
      title: "문의 전달 채널 미설정",
      detail: "Telegram 또는 Resend 환경변수가 없어 문의가 전달되지 않습니다.",
      href: "/admin/settings",
    });
  }

  const analyticsStatus = !storageConfigured
    ? "unknown"
    : lastEventAgeMinutes != null && lastEventAgeMinutes > 6 * 60
      ? "warn"
      : "ok";
  const emailStatus =
    emailFailedToday > 0 ? "warn" : storageConfigured ? "ok" : "unknown";
  const notifyStatus =
    notifyChannels.telegram || notifyChannels.email ? "ok" : "warn";

  return {
    generatedAt: new Date().toISOString(),
    storageConfigured,
    lastEventAt,
    lastEventAgeMinutes,
    ingestToday,
    noticeToday,
    notifyChannels,
    alerts,
    health: [
      {
        id: "public-site",
        label: "공개 사이트",
        status: "ok",
        detail: "정적 배포(Pages)",
        checkedAt: formatKstDateTime(),
      },
      {
        id: "storage",
        label: "저장소",
        status: storageConfigured ? "ok" : "warn",
        detail: storageConfigured ? "ADMIN_KV 연결됨" : "ADMIN_KV 없음",
        checkedAt: formatKstDateTime(),
      },
      {
        id: "analytics",
        label: "수집",
        status: analyticsStatus,
        detail: storageConfigured
          ? lastEventAt
            ? `마지막 ${formatKstDateTime(new Date(lastEventAt))}`
            : "오늘 전환 이벤트 없음"
          : "수집 대기(KV 필요)",
        checkedAt: formatKstDateTime(),
      },
      {
        id: "email",
        label: "문의 전달",
        status: emailStatus,
        detail: storageConfigured
          ? emailSuccessToday || emailFailedToday
            ? `오늘 성공 ${emailSuccessToday ?? 0} / 실패 ${emailFailedToday ?? 0}`
            : "오늘 발송 없음"
          : "로그 저장소 없음",
        checkedAt: formatKstDateTime(),
      },
      {
        id: "notify",
        label: "전달 채널",
        status: notifyStatus,
        detail:
          [notifyChannels.telegram ? "Telegram" : null, notifyChannels.email ? "Resend" : null]
            .filter(Boolean)
            .join(" · ") || "미설정",
        checkedAt: formatKstDateTime(),
      },
    ],
    kpis: {
      visitsToday,
      sessionsToday,
      ctaToday,
      consultSubmitToday,
      searchUsedToday,
      toolUsedToday,
      diagnosisCompleteToday,
      emailSuccessToday,
      emailFailedToday,
      naverPlaceToday,
      activeNotices: activeNotices.length,
      alertCount: alerts.length,
    },
  };
}

export { emptyDay, KEYS, newId, formatKstDateTime, formatKstDate, kstDateRange };

/** 지난 날짜 집계는 바뀌지 않으므로 colo 캐시에 둔다. 응답 캐시가 아닌 내부 집계, PII 없음. */
const ACQ_DAY_CACHE_ORIGIN = "https://daom-admin-acq-cache.invalid";
const ACQ_DAY_CACHE_TTL_S = 6 * 60 * 60;
/** KV 작업은 호출당 1,000회 한도. 9키×일수×(현재+비교) 가 넘지 않도록 비교는 30일까지만. */
const ACQ_PERIODS = [1, 7, 14, 30, 90];
const ACQ_COMPARE_MAX_DAYS = 30;

async function getDayForAcquisition(env, date, today, waitUntil) {
  const cacheable = date < today && typeof caches !== "undefined";
  const cacheKey = cacheable
    ? new Request(`${ACQ_DAY_CACHE_ORIGIN}/day/${date}?v=${ACQ_VERSION}`)
    : null;
  if (cacheKey) {
    try {
      const hit = await caches.default.match(cacheKey);
      if (hit) return await hit.json();
    } catch {
      /* cache miss path */
    }
  }
  const slim = slimDayForAcquisition(await getDaily(env, date));
  if (cacheKey) {
    try {
      const task = caches.default.put(
        cacheKey,
        new Response(JSON.stringify(slim), {
          headers: {
            "Content-Type": "application/json",
            "Cache-Control": `max-age=${ACQ_DAY_CACHE_TTL_S}`,
          },
        }),
      );
      if (waitUntil) waitUntil(task);
      else await task;
    } catch {
      /* best effort */
    }
  }
  return slim;
}

export async function buildAcquisitionReport(env, requestedDays, options = {}) {
  const days = ACQ_PERIODS.includes(requestedDays) ? requestedDays : 30;
  const today = formatKstDate();
  const dates = dateRangeEnding(today, days);
  const compare = days <= ACQ_COMPARE_MAX_DAYS;
  const prevDates = compare ? dateRangeEnding(addKstDays(dates[0], -1), days) : [];
  const load = (date) => getDayForAcquisition(env, date, today, options.waitUntil);
  const [cur, prev] = await Promise.all([
    Promise.all(dates.map(load)),
    Promise.all(prevDates.map(load)),
  ]);
  return {
    generatedAt: new Date().toISOString(),
    timezone: "Asia/Seoul",
    storageConfigured: hasKv(env),
    periods: ACQ_PERIODS,
    ...buildAcquisitionPayload({
      days: cur,
      prevDays: compare ? prev : null,
      range: { start: dates[0], end: today, days },
      compareRange: compare
        ? { start: prevDates[0], end: prevDates[prevDates.length - 1] }
        : null,
    }),
  };
}

export async function buildPagesReport(env, days = 30) {
  if (!hasKv(env)) {
    return { rows: [], message: "아직 측정되지 않음" };
  }
  const today = formatKstDate();
  const span = Math.min(Math.max(days, 1), 90);
  const range = kstDateRange(span);
  const last7 = kstDateRange(7);
  const prev7 = kstDateRange(14).slice(0, 7);

  const agg = {};
  const agg7 = {};
  const todayAgg = {};
  const byDate = new Map();
  const loadDay = async (d) => {
    if (byDate.has(d)) return byDate.get(d);
    const day = await getDaily(env, d);
    byDate.set(d, day);
    return day;
  };

  for (const d of range) {
    const day = await loadDay(d);
    for (const [path, s] of Object.entries(day.paths || {})) {
      if (!agg[path]) {
        agg[path] = {
          visits: 0,
          cta: 0,
          consultSubmit: 0,
          naverPlace: 0,
          phone: 0,
          kakao: 0,
          naver: 0,
          mobile: 0,
          desktop: 0,
        };
      }
      agg[path].visits += s.visits || 0;
      agg[path].cta += s.cta || 0;
      agg[path].consultSubmit += s.consultSubmit || 0;
      agg[path].naverPlace += s.naverPlace || 0;
      agg[path].phone += s.phone || 0;
      agg[path].kakao += s.kakao || 0;
      agg[path].naver += s.naver || 0;
      agg[path].mobile += s.mobile || 0;
      agg[path].desktop += s.desktop || 0;
      if (d === today) todayAgg[path] = s;
    }
  }

  for (const d of last7) {
    const day = await loadDay(d);
    for (const [path, s] of Object.entries(day.paths || {})) {
      if (!agg7[path]) agg7[path] = 0;
      agg7[path] += s.visits || 0;
    }
  }

  const prevAgg = {};
  for (const d of prev7) {
    const day = await loadDay(d);
    for (const [path, s] of Object.entries(day.paths || {})) {
      prevAgg[path] = (prevAgg[path] || 0) + (s.visits || 0);
    }
  }

  const rows = Object.entries(agg).map(([path, s]) => {
    const todayRow = todayAgg[path];
    const visits7d = agg7[path] || 0;
    const visitsPrev = prevAgg[path] || 0;
    let trend = "low_data";
    if (visits7d >= 20 && visitsPrev > 0) {
      const ch = ((visits7d - visitsPrev) / visitsPrev) * 100;
      if (ch > 15) trend = "up";
      else if (ch < -15) trend = "down";
      else trend = "stable";
    }
    const conversionRate =
      s.visits >= 5 && s.consultSubmit > 0
        ? Math.round((s.consultSubmit / s.visits) * 1000) / 10
        : null;
    return {
      path,
      visitsToday: todayRow?.visits || 0,
      visits7d,
      visits30d: s.visits,
      visitsPrevPeriod: visitsPrev,
      trend,
      cta: s.cta,
      consultSubmit: s.consultSubmit,
      naverPlace: s.naverPlace,
      phone: s.phone,
      kakao: s.kakao,
      naver: s.naver,
      mobileToday: todayRow?.mobile || 0,
      desktopToday: todayRow?.desktop || 0,
      mobile30d: s.mobile || 0,
      desktop30d: s.desktop || 0,
      conversionRate,
    };
  });

  rows.sort((a, b) => b.visits30d - a.visits30d);
  return { date: today, days: span, rows };
}

export async function getNoticeStatsMap(env, days = 7) {
  const map = {};
  if (!hasKv(env)) return map;
  const range = kstDateRange(Math.min(Math.max(days, 1), 30));
  for (const d of range) {
    const day = await getDaily(env, d);
    for (const [id, s] of Object.entries(day.notices || {})) {
      if (!map[id]) map[id] = { impression: 0, click: 0, dismiss: 0 };
      map[id].impression += s.impression || 0;
      map[id].click += s.click || 0;
      map[id].dismiss += s.dismiss || 0;
    }
  }
  return map;
}

export async function buildConversionsReport(env) {
  if (!hasKv(env)) {
    return {
      funnel: null,
      channels: [],
      topCtaPages: [],
      naverPlaceByPlacement: [],
      naverPlaceTopPaths: [],
      message: "아직 측정되지 않음 (ADMIN_KV 필요)",
    };
  }

  const today = formatKstDate();
  const last7 = kstDateRange(7);
  const dayToday = await getDaily(env, today);

  let phone = 0;
  let kakao = 0;
  let naver = 0;
  let ctaGeneric = 0;
  const consultStart = dayToday.consultStart || 0;
  const consultSubmit = dayToday.consultSubmit || 0;
  const visits = dayToday.visits || 0;
  const cta = dayToday.cta || 0;
  const naverPlace = dayToday.naverPlace || 0;

  const pathAgg = {};
  for (const [path, s] of Object.entries(dayToday.paths || {})) {
    phone += s.phone || 0;
    kakao += s.kakao || 0;
    naver += s.naver || 0;
    pathAgg[path] = {
      path,
      visits: s.visits || 0,
      cta: s.cta || 0,
      phone: s.phone || 0,
      kakao: s.kakao || 0,
      naver: s.naver || 0,
      consultSubmit: s.consultSubmit || 0,
      naverPlace: s.naverPlace || 0,
      mobile: s.mobile || 0,
      desktop: s.desktop || 0,
    };
  }
  ctaGeneric = Math.max(0, cta - phone - kakao - naver);

  let visits7 = 0;
  let cta7 = 0;
  let submit7 = 0;
  let naverPlace7 = 0;
  for (const d of last7) {
    const day = await getDaily(env, d);
    visits7 += day.visits || 0;
    cta7 += day.cta || 0;
    submit7 += day.consultSubmit || 0;
    naverPlace7 += day.naverPlace || 0;
  }

  const emailRecent = await listEmailLogs(env, 200);
  const mailSuccess = emailRecent.filter(
    (e) => e.status === "success" && isSameKstDay(e.timestamp, today),
  ).length;

  const rate = (num, den) =>
    den > 0 ? Math.round((num / den) * 1000) / 10 : null;

  const channels = [
    {
      channel: "전화",
      clicks: phone,
      topPage:
        Object.values(pathAgg).sort((a, b) => b.phone - a.phone)[0]?.path || null,
    },
    {
      channel: "카카오톡",
      clicks: kakao,
      topPage:
        Object.values(pathAgg).sort((a, b) => b.kakao - a.kakao)[0]?.path || null,
    },
    {
      channel: "네이버톡톡",
      clicks: naver,
      topPage:
        Object.values(pathAgg).sort((a, b) => b.naver - a.naver)[0]?.path || null,
    },
    {
      channel: "기타 CTA",
      clicks: ctaGeneric,
      topPage: null,
    },
    {
      channel: "네이버 플레이스 이동",
      clicks: naverPlace,
      topPage:
        Object.values(pathAgg)
          .sort((a, b) => b.naverPlace - a.naverPlace)[0]?.path || null,
    },
    {
      channel: "상담폼 제출",
      clicks: consultSubmit,
      topPage:
        Object.values(pathAgg)
          .sort((a, b) => b.consultSubmit - a.consultSubmit)[0]?.path || null,
    },
  ];

  const topCtaPages = Object.values(pathAgg)
    .filter((r) => r.cta > 0 || r.consultSubmit > 0 || r.naverPlace > 0)
    .sort(
      (a, b) =>
        b.cta + b.consultSubmit + b.naverPlace - (a.cta + a.consultSubmit + a.naverPlace),
    )
    .slice(0, 15);

  return {
    timezone: "Asia/Seoul",
    date: today,
    funnel: {
      pageViews: visits,
      cta,
      consultStart,
      consultSubmit,
      mailSuccess,
      rates: {
        viewToCta: rate(cta, visits),
        ctaToStart: rate(consultStart, cta),
        startToSubmit: rate(consultSubmit, consultStart || cta),
        submitToMail: rate(mailSuccess, consultSubmit),
      },
    },
    last7: {
      pageViews: visits7,
      cta: cta7,
      consultSubmit: submit7,
      naverPlace: naverPlace7,
    },
    channels,
    topCtaPages,
    naverPlaceByPlacement: Object.entries(dayToday.naverPlacePlacements || {})
      .map(([placement, count]) => ({ placement, count }))
      .sort((a, b) => b.count - a.count),
    naverPlaceTopPaths: Object.values(pathAgg)
      .filter((r) => r.naverPlace > 0)
      .sort((a, b) => b.naverPlace - a.naverPlace)
      .slice(0, 10)
      .map((r) => ({
        path: r.path,
        visits: r.visits,
        naverPlace: r.naverPlace,
        ctr: r.visits > 0 ? Math.round((r.naverPlace / r.visits) * 1000) / 10 : null,
      })),
    destinations: Object.entries(dayToday.destinations || {})
      .map(([key, count]) => {
        const sep = key.indexOf("|");
        const kind = sep >= 0 ? key.slice(0, sep) : key;
        const dest = sep >= 0 ? key.slice(sep + 1) : "";
        return { kind, dest, clicks: count };
      })
      .sort((a, b) => b.clicks - a.clicks)
      .slice(0, 20),
  };
}
