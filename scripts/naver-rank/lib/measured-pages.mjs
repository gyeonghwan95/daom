/**
 * 네이버 측정 원본(reports/naver-rank)에서 우리 사이트로 한 번이라도 나온 페이지를 모은다(2026-12-27).
 *
 * 측정 도구가 여러 번 바뀌어 노출 페이지를 적는 칸 이름이 파일마다 다르다
 * (sitePages·webPages·chosen·shownPage·aibOurs·page·path …). 칸 이름을 하나씩 적어 두면 새 도구가 생길 때 빠지므로,
 * '우리 사이트 경로처럼 생긴 값'을 모두 받고 노출이 아니라 목표를 적는 칸(owner·target)만 뺀다.
 */
import fs from "node:fs";
import path from "node:path";

const NOT_SHOWN = new Set(["owner", "target", "expected"]);
const SITE_URL = /(?:xn--2j1br1na42lvxja38mk8r\.kr|다옴법무사사무소\.kr)(?:\s*›\s*|\/)([^\s|"'<>]+)/g;

export function normalizePath(value) {
  let p = value;
  try {
    p = decodeURIComponent(value);
  } catch {
    /* 이미 풀린 주소 */
  }
  p = p.split(/[?#]/)[0].normalize("NFC").replace(/\/+$/, "");
  return p || "/";
}

/** JSON 값 하나에서 노출 페이지를 모은다 */
export function collectPages(json, add) {
  const walk = (value, key) => {
    if (typeof value === "string") {
      if (NOT_SHOWN.has(key)) return;
      if (value.startsWith("/")) return add(normalizePath(value));
      for (const m of value.matchAll(SITE_URL)) add(normalizePath(`/${m[1].replace(/\s*›\s*/g, "/")}`));
      return;
    }
    if (Array.isArray(value)) return value.forEach((item) => walk(item, key));
    if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) walk(v, k);
  };
  walk(json, "");
}

const dateIn = (text) => (String(text ?? "").match(/20\d\d-\d\d-\d\d/g) || []).pop() ?? null;

/**
 * 측정 원본 전체(묶음 폴더 포함)와 관리자 화면 요약에서 노출 페이지 집합을 만든다.
 * until(YYYY-MM-DD)을 주면 그날까지 잰 것만 본다. 날짜를 알 수 없는 원본은 넣는다(안전한 쪽).
 */
export function measuredPages(root = process.cwd(), { until } = {}) {
  const dir = path.join(root, "reports/naver-rank");
  const files = [path.join(root, "src/generated/admin-naver-serp.json")];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      for (const f of fs.readdirSync(path.join(dir, entry.name))) if (f.endsWith(".json")) files.push(path.join(dir, entry.name, f));
    } else if (entry.name.endsWith(".json")) files.push(path.join(dir, entry.name));
  }
  const pages = new Set();
  for (const file of files) {
    let json;
    try {
      json = JSON.parse(fs.readFileSync(file, "utf8"));
    } catch {
      continue; // 측정 중이라 아직 다 쓰이지 않은 묶음
    }
    if (until) {
      // 관리자 요약은 줄마다 잰 날이 다르다
      if (Array.isArray(json.rows) && json.rows.some((r) => r?.measuredAt)) {
        json = { rows: json.rows.filter((r) => (dateIn(r.measuredAt) ?? "") <= until) };
      } else if ((dateIn(path.relative(dir, file)) ?? dateIn(json.measuredAt) ?? dateIn(json.date) ?? "") > until) continue;
    }
    collectPages(json, (p) => pages.add(p));
  }
  return pages;
}
