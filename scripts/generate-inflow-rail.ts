/**
 * '이어서 확인하면 좋은 안내' 레일(InflowIntentRail) 링크를 빌드 때 미리 계산한다(2026-12-06).
 *
 * 레일은 모든 페이지에 깔린 클라이언트 컴포넌트라, 전에는 inflow-policy → page-relations → champion-query와
 * 검색어 담당 표 전체가 모든 페이지 JS에 실렸다(압축 약 25KB). 실제로 레일이 그려지는 경로는 수십 개뿐이므로
 * 경로 → 링크 표만 JSON으로 만들어 브라우저에는 그것만 보낸다. 링크·문구는 getInflowItemsForPath 결과 그대로다.
 *
 * 출력: src/generated/inflow-rail.json (prebuild에서 매번 다시 만든다)
 */
import fs from "node:fs";
import path from "node:path";
import { getInflowItemsForPath } from "../src/lib/seo/inflow-policy";
import { INFLOW_RAIL_ALLOWLIST, normalizeSeoPath } from "../src/lib/seo/champion-query";

const OUT = path.join(process.cwd(), "src/generated/inflow-rail.json");

const table: Record<string, Array<{ href: string; label: string; reason: string }>> = {};
for (const raw of [...INFLOW_RAIL_ALLOWLIST].sort()) {
  const key = normalizeSeoPath(raw);
  const items = getInflowItemsForPath(key);
  if (items.length) table[key] = items.map(({ href, label, reason }) => ({ href, label, reason }));
}

const text = `${JSON.stringify(table, null, 1)}\n`;
const prev = fs.existsSync(OUT) ? fs.readFileSync(OUT, "utf8") : "";
if (prev !== text) fs.writeFileSync(OUT, text);
console.log(`[inflow-rail] 레일 경로 ${Object.keys(table).length}개 → ${path.relative(process.cwd(), OUT)}`);
