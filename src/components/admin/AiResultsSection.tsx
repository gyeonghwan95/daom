"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import serp from "@/generated/admin-naver-serp.json";
import { AdminTableWrap } from "@/components/admin/AdminActionGrid";
import { AdminSection, MetricCard } from "@/components/admin/MetricCard";
import { PageIdentity } from "@/components/admin/PageIdentity";
import { useAdminResource } from "@/components/admin/useAdminResource";
import { buildChannelSubBreakdown } from "@/lib/admin/acquisition-view";
import type { AcquisitionReport } from "@/lib/admin-ops/types";

/**
 * 대시보드 'AI 결과' 두 칸(2026-12-06).
 * 1) AI 답변(ChatGPT·Perplexity·Gemini 등)에서 들어온 방문 — /api/admin/acquisition 30일 리포트의 ai 채널.
 * 2) 네이버 AI 브리핑 측정 — scripts/naver-rank/serp-check.mjs 결과를 빌드 때 모은 src/generated/admin-naver-serp.json.
 */
export function AiResultsSection() {
  return (
    <>
      <AiVisitorsPanel />
      <NaverAiBriefingPanel />
    </>
  );
}

const DAYS = 30;

function AiVisitorsPanel() {
  const { data, error, loading } = useAdminResource<AcquisitionReport>(
    `/api/admin/acquisition?days=${DAYS}`,
  );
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
      title={`AI 답변에서 들어온 방문 (최근 ${DAYS}일)`}
      action={
        <Link href={`/admin/analytics?days=${DAYS}&channel=ai`} className="admin-section-link">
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
              note={share != null ? `외부 유입의 ${share}%` : "이전 30일과 비교"}
            />
            <MetricCard
              label="상담 연결"
              value={ai?.contacts ?? 0}
              note="전화·카카오·톡톡·예약·문의"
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
            <AdminTableWrap>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>AI에서 처음 본 페이지</th>
                    <th>방문</th>
                  </tr>
                </thead>
                <tbody>
                  {landings.map((row) => (
                    <tr key={row.path}>
                      <td>
                        <PageIdentity path={row.path} showIntent />
                      </td>
                      <td>{row.sessions}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </AdminTableWrap>
          ) : (
            <p className="admin-empty">최근 {DAYS}일 동안 AI 답변에서 들어온 방문이 없습니다.</p>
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
type Filter = "all" | "cited" | "mismatch" | "weak";

const FILTERS: Array<{ id: Filter; label: string; test: (r: SerpRow) => boolean }> = [
  { id: "all", label: "전체", test: () => true },
  { id: "cited", label: "AI 브리핑 인용", test: (r) => r.aib === "cited" },
  { id: "mismatch", label: "다른 페이지가 뜸", test: (r) => r.intentMatch === false },
  { id: "weak", label: "웹 1위 아님", test: (r) => r.webRank !== 1 },
];

function aibLabel(r: SerpRow): string {
  if (r.aib === "cited") {
    const pages = [...r.aibPages, ...(r.aibBlog ? ["블로그"] : [])];
    return `인용 ${pages.slice(0, 2).join(", ")}${pages.length > 2 ? ` 외 ${pages.length - 2}` : ""}`;
  }
  return r.aib === "shown" ? "떴지만 인용 없음" : "—";
}

function rankChange(r: SerpRow): string {
  if (!r.hasPrev) return "";
  const prev = r.prevWebRank;
  const cur = r.webRank;
  if (prev === cur) return "";
  if (prev == null) return " (새로 진입)";
  if (cur == null) return ` (이전 ${prev}위)`;
  return cur < prev ? ` (▲${prev - cur})` : ` (▼${cur - prev})`;
}

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" });
}

function NaverAiBriefingPanel() {
  const [filter, setFilter] = useState<Filter>("cited");
  const s = serp.summary;
  const active = FILTERS.find((f) => f.id === filter) ?? FILTERS[0];
  const rows = serp.rows.filter(active.test);

  return (
    <AdminSection title="네이버 AI 브리핑 측정">
      {s.keywords === 0 ? (
        <p className="admin-empty">아직 측정 결과가 없습니다.</p>
      ) : (
        <>
          <ul className="admin-stat-strip">
            <li>
              <span className="admin-stat-strip__label">측정 검색어</span>
              <strong>{s.keywords}</strong>
              <span className="admin-stat-strip__note">{formatDate(s.lastMeasuredAt)} 기준</span>
            </li>
            <li>
              <span className="admin-stat-strip__label">AI 브리핑 인용</span>
              <strong>{s.aibCited}</strong>
              <span className="admin-stat-strip__note">AI 브리핑이 뜬 {s.aibShown}개 중</span>
            </li>
            <li>
              <span className="admin-stat-strip__label">웹 1위</span>
              <strong>{s.web1}</strong>
              <span className="admin-stat-strip__note">2~5위 {s.web2to5}</span>
            </li>
            <li>
              <span className="admin-stat-strip__label">다른 페이지가 뜸</span>
              <strong>{s.mismatch}</strong>
              <span className="admin-stat-strip__note">담당 페이지가 아닌 우리 페이지</span>
            </li>
          </ul>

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

          <AdminTableWrap>
            <table className="admin-table admin-table--dense">
              <thead>
                <tr>
                  <th>검색어</th>
                  <th>AI 브리핑</th>
                  <th>웹 순위</th>
                  <th className="admin-hide-sm">뜬 페이지</th>
                  <th className="admin-hide-sm">1위</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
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
                      {r.webRank != null ? `${r.webRank}위` : "—"}
                      {rankChange(r)}
                      {r.placeRank != null ? ` · 플레이스 ${r.placeRank}위` : ""}
                    </td>
                    <td className="admin-hide-sm">
                      {r.webPage ?? "—"}
                      {r.intentMatch === false && r.owner ? (
                        <span className="admin-muted"> (담당 {r.owner})</span>
                      ) : null}
                    </td>
                    <td className="admin-hide-sm">{r.top1Own ? <strong>{r.top1}</strong> : r.top1 ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </AdminTableWrap>
          <p className="admin-prose" style={{ marginTop: 8 }}>
            PC에서 <code>scripts/naver-rank/serp-check.mjs</code>로 잰 결과입니다(한 번에 24개 이하, 묶음 사이
            30~40분). 결과 파일을 커밋·배포하면 이 표가 바뀝니다. 순위는 측정 시점 값이며 네이버 화면은 수시로
            바뀝니다.
          </p>
        </>
      )}
    </AdminSection>
  );
}
