"use client";

import { useState } from "react";
import { AdminTableWrap } from "@/components/admin/AdminActionGrid";
import { AdminSection, MetricCard } from "@/components/admin/MetricCard";
import { PageIdentity } from "@/components/admin/PageIdentity";
import { useAdminResource } from "@/components/admin/useAdminResource";
import { downloadCsv } from "@/lib/admin/acquisition-view";

/** functions/_lib/admin-ops/search-console.ts가 돌려주는 값 */
type Total = { clicks: number; impressions: number; ctr: number; position: number | null };
type Row = Total & { key: string };
type ComparedRow = Row & { prevClicks: number; prevImpressions: number; prevPosition: number | null };
type Report =
  | { connected: false }
  | {
      connected: true;
      days: number;
      range: { startDate: string; endDate: string };
      total: Total;
      previousTotal: Total;
      ai: { total: Total; previousTotal: Total | null; pages: Row[] };
      pagesWithImpressions: number;
      topPages: ComparedRow[];
      topQueries: ComparedRow[];
      fallingPages: ComparedRow[];
      nearQueries: ComparedRow[];
    };
type Connected = Extract<Report, { connected: true }>;

const PERIODS = [7, 28, 90];

const VIEWS = [
  { id: "falling", label: "내려간 페이지", kind: "page", rows: (r: Connected) => r.fallingPages, empty: "앞 기간보다 뚜렷하게 내려간 페이지가 없습니다." },
  { id: "near", label: "조금 더 올리면 될 검색어", kind: "query", rows: (r: Connected) => r.nearQueries, empty: "4~15위에 있는 검색어가 없습니다." },
  { id: "ai", label: "AI 답변에 나온 페이지", kind: "page", rows: (r: Connected) => r.ai.pages, empty: "이 기간에 Google AI 답변에 나온 기록이 없습니다." },
  { id: "pages", label: "많이 누른 페이지", kind: "page", rows: (r: Connected) => r.topPages, empty: "기록이 없습니다." },
  { id: "queries", label: "많이 누른 검색어", kind: "query", rows: (r: Connected) => r.topQueries, empty: "기록이 없습니다." },
] as const;

const isCompared = (row: Row | ComparedRow): row is ComparedRow => "prevClicks" in row;
const number = (value: number) => value.toLocaleString("ko-KR");
const withPrevious = (now: string, before: string | null) => (before == null ? now : `${now} (앞 ${before})`);

/**
 * Google 검색 실적(2026-12-27) — 클릭·노출·순위와 AI 답변 노출을 앞 기간과 견준다.
 * 페이지를 고치거나 합칠지 정하기 전에 근거로 보는 화면이라, 여기서 바꾸는 기능은 두지 않는다.
 */
export function SearchPerformancePanel() {
  const [days, setDays] = useState(28);
  const { data, error, loading, retry } = useAdminResource<Report>(`/api/admin/search-console?days=${days}`);

  return (
    <AdminSection title="Google 검색 실적" id="search-performance">
      {error ? (
        <p className="admin-empty">
          {error}{" "}
          <button type="button" className="admin-btn admin-btn--ghost" onClick={retry}>
            다시 불러오기
          </button>
        </p>
      ) : loading || !data ? (
        <p className="admin-empty">불러오는 중</p>
      ) : data.connected ? (
        <>
          <div className="admin-filter-chips" role="group" aria-label="기간">
            {PERIODS.map((period) => (
              <button
                key={period}
                type="button"
                aria-pressed={days === period}
                className={days === period ? "is-active" : undefined}
                onClick={() => setDays(period)}
              >
                {period}일
              </button>
            ))}
          </div>
          <PerformanceReport report={data} />
        </>
      ) : (
        <ConnectGuide />
      )}
    </AdminSection>
  );
}

function PerformanceReport({ report }: { report: Connected }) {
  const [viewId, setViewId] = useState<(typeof VIEWS)[number]["id"]>("falling");
  const view = VIEWS.find((v) => v.id === viewId) ?? VIEWS[0];
  const rows: readonly (Row | ComparedRow)[] = view.rows(report);
  const { total, previousTotal, ai } = report;

  const exportCsv = () =>
    downloadCsv(
      `google-${view.id}-${report.range.endDate}.csv`,
      [view.kind === "page" ? "페이지" : "검색어", "클릭", "앞 기간 클릭", "노출", "앞 기간 노출", "CTR(%)", "평균 순위"],
      rows.map((r) => [
        r.key,
        r.clicks,
        isCompared(r) ? r.prevClicks : null,
        r.impressions,
        isCompared(r) ? r.prevImpressions : null,
        r.ctr,
        r.position,
      ]),
    );

  return (
    <>
      <p className="admin-page-header__meta">
        {report.range.startDate} ~ {report.range.endDate} · 바로 앞 {report.days}일과 비교 · 노출된 페이지{" "}
        {number(report.pagesWithImpressions)}쪽
      </p>
      <div className="admin-metric-grid">
        <MetricCard label="클릭" value={total.clicks} compareValue={previousTotal.clicks} note={`CTR ${total.ctr}%`} />
        <MetricCard
          label="노출"
          value={total.impressions}
          compareValue={previousTotal.impressions}
          note={total.position == null ? undefined : `평균 ${total.position}위`}
        />
        <MetricCard label="AI 답변 노출" value={ai.total.impressions} compareValue={ai.previousTotal?.impressions ?? null} note="AI 개요·AI 모드 합계" />
        <MetricCard label="AI 답변 클릭" value={ai.total.clicks} compareValue={ai.previousTotal?.clicks ?? null} note="위 클릭에 이미 포함" />
      </div>

      <div className="admin-filter-chips" role="group" aria-label="목록 고르기">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            aria-pressed={viewId === v.id}
            className={viewId === v.id ? "is-active" : undefined}
            onClick={() => setViewId(v.id)}
          >
            {v.label} {v.rows(report).length}
          </button>
        ))}
      </div>

      {rows.length ? (
        <>
          <AdminTableWrap>
            <table className="admin-table admin-table--dense">
              <thead>
                <tr>
                  <th>{view.kind === "page" ? "페이지" : "검색어"}</th>
                  <th className="is-num">클릭</th>
                  <th className="is-num">노출</th>
                  <th className="is-num">순위</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.key}>
                    <td>{view.kind === "page" ? <PageIdentity path={r.key} /> : r.key}</td>
                    <td className="is-num">{withPrevious(number(r.clicks), isCompared(r) ? number(r.prevClicks) : null)}</td>
                    <td className="is-num">
                      {withPrevious(number(r.impressions), isCompared(r) ? number(r.prevImpressions) : null)}
                    </td>
                    <td className="is-num">{r.position ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </AdminTableWrap>
          <button type="button" className="admin-btn admin-btn--ghost" onClick={exportCsv}>
            CSV 내려받기
          </button>
        </>
      ) : (
        <p className="admin-empty">{view.empty}</p>
      )}
      <p className="admin-prose" style={{ marginTop: 8 }}>
        Google만 집계한 값이라 네이버 실적은 들어 있지 않습니다. 여기서 노출이 없는 페이지도 네이버에서는 상위에 있을 수
        있으니, 이 표만 보고 페이지를 지우거나 합치지 않습니다.
      </p>
    </>
  );
}

function ConnectGuide() {
  return (
    <>
      <p className="admin-empty">아직 Search Console과 연결되지 않았습니다.</p>
      <ol className="admin-checklist">
        <li>Google Cloud에서 Search Console API를 켜고 서비스 계정의 JSON 키를 만듭니다.</li>
        <li>Search Console 설정 → 사용자 및 권한에 서비스 계정 이메일을 &lsquo;제한됨&rsquo;으로 추가합니다.</li>
        <li>
          Cloudflare Pages 비밀 변수 <code>GSC_SERVICE_ACCOUNT_JSON</code>에 키 내용을 넣고 다시 배포합니다.
        </li>
      </ol>
      <p className="admin-prose">
        자세한 순서는 저장소의 <code>docs/SEARCH_CONSOLE_CONNECT.md</code>에 있습니다.
      </p>
    </>
  );
}
