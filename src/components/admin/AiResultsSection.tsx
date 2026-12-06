"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import serp from "@/generated/admin-naver-serp.json";
import { AdminSection, MetricCard } from "@/components/admin/MetricCard";
import { PageIdentity } from "@/components/admin/PageIdentity";
import { buildChannelSubBreakdown, downloadCsv } from "@/lib/admin/acquisition-view";
import type { AcquisitionReport } from "@/lib/admin-ops/types";

/**
 * 대시보드 'AI 결과' 두 칸(2026-12-06).
 * 1) AI 답변(ChatGPT·Perplexity·Gemini 등)에서 들어온 방문 — 대시보드가 한 번 받은 30일 acquisition 리포트의 ai 채널.
 * 2) 네이버 AI 브리핑 측정 — scripts/naver-rank/serp-check.mjs 결과를 빌드 때 모은 src/generated/admin-naver-serp.json.
 *    검색어가 늘어도 화면이 계속 길어지지 않게 표는 고정 높이 안에서 스크롤한다(머리줄 고정).
 */
export function AiResultsSection({
  report,
  error,
  loading,
  days,
}: {
  report: AcquisitionReport | null;
  error: string | null;
  loading: boolean;
  days: number;
}) {
  return (
    <div id="dash-ai">
      <AiVisitorsPanel report={report} error={error} loading={loading} days={days} />
      <NaverAiBriefingPanel />
    </div>
  );
}

function AiVisitorsPanel({
  report: data,
  error,
  loading,
  days,
}: {
  report: AcquisitionReport | null;
  error: string | null;
  loading: boolean;
  days: number;
}) {
  const ai = data?.channels.find((c) => c.id === "ai");
  const engines = data ? buildChannelSubBreakdown(data, "ai") : [];
  const landings = useMemo(
    () =>
      (data?.landings ?? [])
        .map((row) => ({ path: row.path, sessions: row.mix?.ai ?? 0 }))
        .filter((row) => row.sessions > 0 && row.path !== "(other)")
        .sort((a, b) => b.sessions - a.sessions)
        .slice(0, 8),
    [data],
  );
  const external = data?.channels
    .filter((c) => c.id !== "internal")
    .reduce((n, c) => n + c.sessions, 0);
  const share = ai && external ? Math.round((ai.sessions / external) * 1000) / 10 : null;

  return (
    <AdminSection
      title={`AI 답변에서 들어온 방문 (최근 ${days}일)`}
      action={
        <Link href={`/admin/analytics?days=${days}&channel=ai`} className="admin-section-link">
          자세히 →
        </Link>
      }
    >
      {loading && !data ? (
        <p className="admin-empty">불러오는 중</p>
      ) : error && !data ? (
        <p className="admin-empty">불러오지 못했습니다: {error}</p>
      ) : !data?.storageConfigured ? (
        <p className="admin-empty">아직 측정되지 않음 (ADMIN_KV 필요)</p>
      ) : (
        <>
          <div className="admin-metric-grid" aria-label="AI 유입">
            <MetricCard
              label="AI 방문"
              value={ai?.sessions ?? 0}
              compareValue={ai?.prevSessions ?? null}
              note={share != null ? `외부 유입의 ${share}%` : `이전 ${days}일과 비교`}
            />
            <MetricCard
              label="상담 연결"
              value={ai?.clk ?? 0}
              note="전화·카카오·톡톡·예약"
            />
            <MetricCard label="문의 제출" value={ai?.lead ?? 0} note="AI로 들어와 문의를 남긴 방문" />
          </div>
          {engines.length ? (
            <p className="admin-summary">
              {engines
                .slice(0, 6)
                .map((g) => `${g.label} ${g.sessions}`)
                .join(" · ")}
            </p>
          ) : null}
          {landings.length ? (
            <div className="admin-scroll-table admin-scroll-table--short">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>AI에서 처음 본 페이지</th>
                    <th className="is-num">방문</th>
                  </tr>
                </thead>
                <tbody>
                  {landings.map((row) => (
                    <tr key={row.path}>
                      <td>
                        <PageIdentity path={row.path} showIntent />
                      </td>
                      <td className="is-num">{row.sessions}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="admin-empty">최근 {days}일 동안 AI 답변에서 들어온 방문이 없습니다.</p>
          )}
          <p className="admin-prose" style={{ marginTop: 8 }}>
            AI 답변 속 링크를 눌러 들어온 방문만 셉니다. 링크 없이 사무소 이름을 보고 검색해 들어오면 네이버·구글로
            잡히고, 출처를 남기지 않는 앱에서 열면 &lsquo;직접&rsquo;으로 잡혀 실제보다 적게 보일 수 있습니다.
          </p>
        </>
      )}
    </AdminSection>
  );
}

type SerpRow = (typeof serp.rows)[number];
type Filter = "all" | "cited" | "mismatch" | "weak" | "absent" | "moved";
type SortKey = "keyword" | "web" | "aib" | "place";

const isAbsent = (r: SerpRow) =>
  r.webRank == null && r.placeRank == null && r.aib !== "cited" && r.blogRank == null;
const isMoved = (r: SerpRow) => r.hasPrev && r.prevWebRank !== r.webRank;

const FILTERS: Array<{ id: Filter; label: string; test: (r: SerpRow) => boolean }> = [
  { id: "all", label: "전체", test: () => true },
  { id: "cited", label: "AI 브리핑 인용", test: (r) => r.aib === "cited" },
  { id: "mismatch", label: "다른 페이지가 뜸", test: (r) => r.intentMatch === false },
  { id: "weak", label: "웹 1위 아님", test: (r) => r.webRank !== 1 },
  { id: "absent", label: "어디에도 없음", test: isAbsent },
  { id: "moved", label: "순위 변동", test: isMoved },
];

const AIB_ORDER: Record<string, number> = { cited: 0, shown: 1, none: 2 };

function aibLabel(r: SerpRow): string {
  if (r.aib === "cited") {
    const pages = [...r.aibPages, ...(r.aibBlog ? ["블로그"] : [])];
    return `인용 ${pages.slice(0, 2).join(", ")}${pages.length > 2 ? ` 외 ${pages.length - 2}` : ""}`;
  }
  return r.aib === "shown" ? "떴지만 인용 없음" : "—";
}

function rankChange(r: SerpRow): { text: string; dir: "up" | "down" | "flat" } | null {
  if (!r.hasPrev) return null;
  const prev = r.prevWebRank;
  const cur = r.webRank;
  if (prev === cur) return null;
  if (prev == null) return { text: "새로 진입", dir: "up" };
  if (cur == null) return { text: `이전 ${prev}위`, dir: "down" };
  return cur < prev ? { text: `▲${prev - cur}`, dir: "up" } : { text: `▼${cur - prev}`, dir: "down" };
}

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" });
}

/** "yeinlaw.com /부산-상속" → "yeinlaw.com" (1위 경쟁 사이트 집계용) */
function siteOf(top1: string): string {
  return top1.split(" ")[0] === "블로그" ? top1 : top1.split(" ")[0];
}

function NaverAiBriefingPanel() {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "web", dir: 1 });
  const s = serp.summary;
  // 화면을 연 시각 기준(렌더마다 바뀌지 않게 한 번만 잡는다)
  const [openedAt] = useState(() => Date.now());

  const ageDays = s.lastMeasuredAt
    ? Math.floor((openedAt - Date.parse(s.lastMeasuredAt)) / 86_400_000)
    : null;

  /** 웹 1위를 가져간 다른 사이트 상위 6곳 */
  const rivals = useMemo(() => {
    const count = new Map<string, number>();
    for (const r of serp.rows) {
      if (!r.top1 || r.top1Own) continue;
      const site = siteOf(r.top1);
      count.set(site, (count.get(site) ?? 0) + 1);
    }
    return [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, []);

  const moved = useMemo(() => {
    let up = 0;
    let down = 0;
    for (const r of serp.rows) {
      const c = rankChange(r);
      if (c?.dir === "up") up += 1;
      if (c?.dir === "down") down += 1;
    }
    return { up, down };
  }, []);

  const active = FILTERS.find((f) => f.id === filter) ?? FILTERS[0];
  const rows = useMemo(() => {
    const q = query.replace(/\s+/g, "").toLowerCase();
    const list = serp.rows.filter(
      (r) =>
        active.test(r) &&
        (!q ||
          r.keyword.replace(/\s+/g, "").toLowerCase().includes(q) ||
          (r.webPage ?? "").includes(query.trim()) ||
          (r.owner ?? "").includes(query.trim())),
    );
    const val = (r: SerpRow): number | string | null =>
      sort.key === "keyword"
        ? r.keyword
        : sort.key === "web"
          ? r.webRank
          : sort.key === "place"
            ? r.placeRank
            : AIB_ORDER[r.aib] ?? 3;
    return [...list].sort((a, b) => {
      const va = val(a);
      const vb = val(b);
      if (va == null && vb == null) return a.keyword.localeCompare(b.keyword, "ko");
      if (va == null) return 1;
      if (vb == null) return -1;
      const d =
        typeof va === "string" || typeof vb === "string"
          ? String(va).localeCompare(String(vb), "ko")
          : va - vb;
      return d * sort.dir || a.keyword.localeCompare(b.keyword, "ko");
    });
  }, [active, query, sort]);

  const sortBy = (key: SortKey) =>
    setSort((cur) => (cur.key === key ? { key, dir: cur.dir === 1 ? -1 : 1 } : { key, dir: 1 }));
  const sortMark = (key: SortKey) => (sort.key === key ? (sort.dir === 1 ? " ↑" : " ↓") : "");
  const ariaSort = (key: SortKey) =>
    sort.key === key ? (sort.dir === 1 ? "ascending" : "descending") : "none";

  const exportCsv = () =>
    downloadCsv(
      `naver-serp-${(s.lastMeasuredAt ?? "").slice(0, 10) || "latest"}.csv`,
      ["검색어", "AI 브리핑", "웹 순위", "이전 웹 순위", "플레이스", "블로그", "뜬 페이지", "담당 페이지", "의도 일치", "1위", "측정 시각"],
      rows.map((r) => [
        r.keyword,
        aibLabel(r),
        r.webRank,
        r.hasPrev ? r.prevWebRank : null,
        r.placeRank,
        r.blogRank,
        r.webPage,
        r.owner,
        r.intentMatch == null ? "" : r.intentMatch ? "예" : "아니오",
        r.top1,
        r.measuredAt,
      ]),
    );

  return (
    <AdminSection
      title="네이버 AI 브리핑 측정"
      action={
        s.keywords ? (
          <button type="button" className="admin-btn admin-btn--ghost" onClick={exportCsv}>
            CSV 내려받기
          </button>
        ) : null
      }
    >
      {s.keywords === 0 ? (
        <p className="admin-empty">아직 측정 결과가 없습니다.</p>
      ) : (
        <>
          <ul className="admin-stat-strip">
            <li>
              <span className="admin-stat-strip__label">측정 검색어</span>
              <strong>{s.keywords}</strong>
              <span className="admin-stat-strip__note">
                {formatDate(s.lastMeasuredAt)} 기준
                {ageDays != null && ageDays >= 14 ? (
                  <span className="admin-acq-delta admin-acq-delta--down"> · {ageDays}일 지남, 다시 잴 때</span>
                ) : null}
              </span>
            </li>
            <li>
              <span className="admin-stat-strip__label">AI 브리핑 인용</span>
              <strong>{s.aibCited}</strong>
              <span className="admin-stat-strip__note">AI 브리핑이 뜬 {s.aibShown}개 중</span>
            </li>
            <li>
              <span className="admin-stat-strip__label">웹 1위</span>
              <strong>{s.web1}</strong>
              <span className="admin-stat-strip__note">
                2~5위 {s.web2to5} · 비율 {Math.round((s.web1 / s.keywords) * 100)}%
              </span>
            </li>
            <li>
              <span className="admin-stat-strip__label">다른 페이지가 뜸</span>
              <strong>{s.mismatch}</strong>
              <span className="admin-stat-strip__note">담당 페이지가 아닌 우리 페이지</span>
            </li>
            <li>
              <span className="admin-stat-strip__label">어디에도 없음</span>
              <strong>{s.absent}</strong>
              <span className="admin-stat-strip__note">
                {moved.up || moved.down ? `지난 측정 대비 ▲${moved.up} ▼${moved.down}` : "웹·플레이스·블로그·AI 모두 없음"}
              </span>
            </li>
          </ul>

          {rivals.length ? (
            <p className="admin-summary admin-rivals">
              <span className="admin-rivals__label">웹 1위를 가져간 다른 곳</span>
              {rivals.map(([site, n]) => (
                <span key={site} className="admin-acq-chip">
                  {site} {n}
                </span>
              ))}
            </p>
          ) : null}

          <div className="admin-table-toolbar">
            <input
              type="search"
              className="admin-input admin-table-toolbar__search"
              placeholder="검색어·페이지 찾기"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="측정 검색어 찾기"
            />
            <span className="admin-table-toolbar__count">
              {rows.length}개 / {serp.rows.length}개
            </span>
          </div>

          <div className="admin-filter-chips" role="tablist" aria-label="측정 결과 보기">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={filter === f.id}
                className={filter === f.id ? "is-active" : undefined}
                onClick={() => setFilter(f.id)}
              >
                {f.label} {serp.rows.filter(f.test).length}
              </button>
            ))}
          </div>

          {rows.length ? (
            <div className="admin-scroll-table" tabIndex={0} aria-label="네이버 측정 결과 표">
              <table className="admin-table admin-table--dense">
                <thead>
                  <tr>
                    <th aria-sort={ariaSort("keyword")}>
                      <button type="button" className="admin-th-sort" onClick={() => sortBy("keyword")}>
                        검색어{sortMark("keyword")}
                      </button>
                    </th>
                    <th aria-sort={ariaSort("aib")}>
                      <button type="button" className="admin-th-sort" onClick={() => sortBy("aib")}>
                        AI 브리핑{sortMark("aib")}
                      </button>
                    </th>
                    <th aria-sort={ariaSort("web")}>
                      <button type="button" className="admin-th-sort" onClick={() => sortBy("web")}>
                        웹 순위{sortMark("web")}
                      </button>
                    </th>
                    <th aria-sort={ariaSort("place")} className="admin-hide-sm">
                      <button type="button" className="admin-th-sort" onClick={() => sortBy("place")}>
                        플레이스{sortMark("place")}
                      </button>
                    </th>
                    <th className="admin-hide-sm">뜬 페이지</th>
                    <th className="admin-hide-sm">1위</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const change = rankChange(r);
                    return (
                      <tr key={r.keyword}>
                        <td>{r.keyword}</td>
                        <td>
                          {r.aib === "cited" ? (
                            <span className="admin-badge admin-badge--ok">{aibLabel(r)}</span>
                          ) : (
                            aibLabel(r)
                          )}
                        </td>
                        <td>
                          {r.webRank != null ? <strong>{r.webRank}위</strong> : "—"}
                          {change ? (
                            <span className={`admin-acq-delta admin-acq-delta--${change.dir}`}> {change.text}</span>
                          ) : null}
                        </td>
                        <td className="admin-hide-sm">{r.placeRank != null ? `${r.placeRank}위` : "—"}</td>
                        <td className="admin-hide-sm">
                          {r.webPage ?? "—"}
                          {r.intentMatch === false && r.owner ? (
                            <span className="admin-muted"> (담당 {r.owner})</span>
                          ) : null}
                        </td>
                        <td className="admin-hide-sm">{r.top1Own ? <strong>{r.top1}</strong> : r.top1 ?? "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="admin-empty">조건에 맞는 검색어가 없습니다.</p>
          )}
          <p className="admin-prose" style={{ marginTop: 8 }}>
            PC에서 <code>scripts/naver-rank/serp-check.mjs</code>로 잰 결과입니다(한 번에 24개 이하, 묶음 사이
            30~40분). 결과 파일을 커밋·배포하면 이 표가 바뀝니다. 순위는 측정 시점 값이며 네이버 화면은 수시로
            바뀝니다. 머리줄을 누르면 정렬됩니다.
          </p>
        </>
      )}
    </AdminSection>
  );
}
