"use client";

import Link from "next/link";
import {
  AdminActionGrid,
  AdminStatStrip,
  AdminTableWrap,
} from "@/components/admin/AdminActionGrid";
import { AdminInsightList } from "@/components/admin/AdminInsightList";
import { AiResultsSection } from "@/components/admin/AiResultsSection";
import { DashboardPerformance } from "@/components/admin/DashboardPerformance";
import { DashboardSectionNav } from "@/components/admin/DashboardSectionNav";
import { AdminIntentMix } from "@/components/admin/AdminIntentMix";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminErrorState, AdminLoading } from "@/components/admin/AdminState";
import { useAdminResource } from "@/components/admin/useAdminResource";
import { HourlyTrafficChart } from "@/components/admin/charts/HourlyTrafficChart";
import { DailyTrendChart } from "@/components/admin/charts/DailyTrendChart";
import {
  ActivityByDayChart,
  buildActivityByDay,
} from "@/components/admin/charts/ActivityByDayChart";
import { FunnelChart } from "@/components/admin/charts/FunnelChart";
import { MetricCard, AdminSection } from "@/components/admin/MetricCard";
import { PageIdentity } from "@/components/admin/PageIdentity";
import { SourceMix } from "@/components/admin/charts/SourceMix";
import { formatActivityAction, getSourceLabel } from "@/lib/admin/activity-labels";
import {
  formatDeviceSplit,
  getDeviceBadgeClass,
  getDeviceLabel,
} from "@/lib/admin/device-label";
import { formatAdminActivityAt } from "@/lib/admin-ops/utils";
import {
  buildDashboardInsights,
  buildOpsBriefing,
  conversionCopy,
  withShare,
} from "@/lib/admin/ops-insights";
import { formatPercent } from "@/lib/admin/url-display";
import { mixByIntent } from "@/lib/admin/path-intent";
import type { AcquisitionReport, DashboardPayload } from "@/lib/admin-ops/types";

/** 대시보드의 흐름 구역(30일 성과·AI 결과)이 보는 기간 */
const PERIOD_DAYS = 30;

export default function AdminDashboardPage() {
  const { data, error, loading, refreshing, reload, retry } =
    useAdminResource<DashboardPayload>("/api/admin/dashboard");
  // 30일 유입 리포트는 '최근 30일 성과'와 'AI 결과'가 함께 쓴다(한 번만 불러온다)
  const acq = useAdminResource<AcquisitionReport>(
    `/api/admin/acquisition?days=${PERIOD_DAYS}`,
  );

  if (error && !data) {
    return (
      <div>
        <AdminPageHeader title="대시보드" />
        <AdminErrorState message={error} onRetry={retry} />
      </div>
    );
  }

  if (loading || !data) {
    return (
      <div>
        <AdminPageHeader title="대시보드" />
        <AdminLoading label="오늘 운영 수치를 불러오는 중" />
      </div>
    );
  }

  const k = data.kpis;
  const funnel = data.funnelToday;
  const insights = [...data.alerts, ...buildDashboardInsights(data)].slice(
    0,
    6,
  );
  const briefing = buildOpsBriefing(data);
  const intentMix = mixByIntent(
    (data.topPathsToday || []).map((row) => ({
      path: row.path,
      visits: row.visits,
    })),
  );
  const funnelLine = funnel ? conversionCopy(funnel) : null;
  const mailTotal = (k.emailSuccessToday ?? 0) + (k.emailFailedToday ?? 0);
  const mailRate =
    mailTotal > 0 && k.emailSuccessToday != null
      ? Math.round((k.emailSuccessToday / mailTotal) * 1000) / 10
      : null;

  return (
    <div className="admin-dashboard">
      <AdminPageHeader
        title="대시보드"
        generatedAt={data.generatedAt}
        onRefresh={() => {
          reload();
          acq.reload();
        }}
        refreshing={refreshing || acq.refreshing}
      >
        <Link href="/admin/notices" className="admin-btn admin-btn--primary">
          + 공지
        </Link>
      </AdminPageHeader>

      {error ? <AdminErrorState message={error} onRetry={reload} /> : null}
      <p className="admin-summary">{data.summaryLine}</p>
      <p className="admin-prose">
        숫자는 공개 페이지뷰입니다. 고유 방문자는 집계하지 않습니다. 관리자 세션·봇·/admin은 빠집니다.
      </p>

      <DashboardSectionNav />

      <div id="dash-today" className="admin-dash-anchor">
      <AdminStatStrip stats={briefing.stats} />
      <AdminActionGrid actions={briefing.actions} />

      <div className="admin-metric-grid" aria-label="KPI">
        <MetricCard
          label="오늘 페이지뷰"
          value={k.visitsToday}
          compareValue={k.visitsYesterday}
          note="조회 수 (중복 제거 후)"
        />
        <MetricCard
          label="오늘 세션"
          value={k.sessionsToday ?? null}
          compareValue={k.sessionsYesterday ?? null}
          note={
            (k.sessionsToday ?? 0) === 0 && (k.visitsToday ?? 0) > 0
              ? "세션은 이번 개선 이후부터 집계"
              : "30분 유휴 시 새 방문"
          }
        />
        <MetricCard
          label="최근 7일 페이지뷰"
          value={k.visits7d}
          compareValue={k.visitsPrev7d}
        />
        <MetricCard
          label="오늘 모바일"
          value={data.devicesToday?.mobile ?? null}
          note={
            data.devicesToday
              ? `PC ${data.devicesToday.desktop}`
              : "화면 너비 768px 기준"
          }
        />
        <MetricCard label="오늘 CTA" value={k.ctaToday ?? null} />
        <MetricCard label="오늘 문의 제출" value={k.consultSubmitToday} />
        <MetricCard
          label="네이버 플레이스 이동"
          value={k.naverPlaceToday ?? null}
          note={`예약 CTA ${k.naverReservationToday ?? "—"} · 7일 ${k.naverPlace7d ?? "—"}`}
        />
        <MetricCard
          label="메일 성공률"
          value={mailRate}
          suffix={mailRate != null ? "%" : undefined}
          note={
            k.emailFailedToday
              ? `실패 ${k.emailFailedToday}건`
              : `성공 ${k.emailSuccessToday ?? "—"}건`
          }
        />
        <MetricCard
          label="마지막 수집"
          value={data.lastEventAgeMinutes ?? null}
          suffix={data.lastEventAgeMinutes != null ? "분 전" : undefined}
          note={
            data.lastEventAt
              ? "이벤트 수신 간격"
              : "아직 공개 트래픽 없음"
          }
        />
        <MetricCard label="확인할 경고" value={k.alertCount} />
      </div>

      <AdminSection title="오늘 확인할 일">
        <AdminInsightList
          insights={insights}
          empty="지금은 긴급히 확인할 운영 이슈가 없습니다."
        />
      </AdminSection>
      </div>

      <DashboardPerformance
        report={acq.data}
        error={acq.error}
        loading={acq.loading}
        days={PERIOD_DAYS}
      />

      <AiResultsSection
        report={acq.data}
        error={acq.error}
        loading={acq.loading}
        days={PERIOD_DAYS}
      />

      <div id="dash-trend" className="admin-dash-anchor">
      <AdminSection title="시간대별 페이지뷰">
        <HourlyTrafficChart
          today={data.hourlyToday}
          yesterday={data.hourlyYesterday}
          avg7Day={data.hourly7DayAvg}
          insights={data.hourlyInsights}
        />
      </AdminSection>

      <AdminSection title="최근 7일 추이">
          {data.visitsByDay.length === 0 ? (
            <p className="admin-empty">아직 측정되지 않음</p>
          ) : (
            <>
              <DailyTrendChart days={data.visitsByDay} />
              <AdminTableWrap>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>날짜</th>
                    <th>페이지뷰</th>
                    <th>세션</th>
                    <th className="admin-hide-sm">기기</th>
                    <th className="admin-hide-sm">유입 경로</th>
                    <th>CTA</th>
                    <th>제출</th>
                    <th className="admin-hide-sm">네이버</th>
                  </tr>
                </thead>
                <tbody>
                  {data.visitsByDay.map((d) => (
                    <tr key={d.date}>
                      <td>{d.date}</td>
                      <td>{d.visits}</td>
                      <td>{d.sessions ?? "—"}</td>
                      <td className="admin-hide-sm">{formatDeviceSplit(d.mobile, d.desktop)}</td>
                      <td className="admin-hide-sm">
                        <SourceMix sources={d.sources} compact />
                      </td>
                      <td>{d.cta ?? "—"}</td>
                      <td>{d.submits}</td>
                      <td className="admin-hide-sm">{d.naverPlace ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </AdminTableWrap>
            </>
          )}
      </AdminSection>

      <div className="admin-two-col">
        <AdminSection title="오늘 방문 의도">
          <AdminIntentMix
            rows={intentMix}
            empty="오늘 TOP 페이지가 아직 없습니다."
          />
          <p className="admin-prose" style={{ marginTop: 8 }}>
            특강 유입은 수임 상담과 성격이 다릅니다. 강의문의는 메일 화면에서 따로 확인하세요.
          </p>
        </AdminSection>
        <AdminSection title="전환 Funnel (오늘)">
          {!funnel ? (
            <p className="admin-empty">아직 측정되지 않음</p>
          ) : (
            <>
              {funnelLine ? <p className="admin-summary">{funnelLine}</p> : null}
              <FunnelChart
                steps={[
                  { label: "페이지뷰", value: funnel.pageViews },
                  { label: "CTA 클릭", value: funnel.cta },
                  { label: "상담 시작", value: funnel.consultStart },
                  { label: "문의 제출", value: funnel.consultSubmit },
                  { label: "메일 성공", value: funnel.mailSuccess },
                ]}
              />
            </>
          )}
        </AdminSection>
      </div>
      </div>

      <div id="dash-pages" className="admin-two-col admin-dash-anchor">
        <AdminSection title="오늘 유입 TOP 페이지">
          {data.topPathsToday.length === 0 ? (
            <p className="admin-empty">아직 측정되지 않음</p>
          ) : (
            <div className="admin-scroll-table" tabIndex={0} aria-label="오늘 유입 TOP 페이지 표">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>페이지</th>
                  <th>페이지뷰</th>
                  <th className="admin-hide-sm">기기</th>
                  <th>CTA</th>
                  <th>제출</th>
                </tr>
              </thead>
              <tbody>
                {data.topPathsToday.map((r) => (
                  <tr key={r.path}>
                    <td>
                      <PageIdentity path={r.path} showIntent />
                    </td>
                    <td>{r.visits}</td>
                    <td className="admin-hide-sm">{formatDeviceSplit(r.mobile, r.desktop)}</td>
                    <td>{r.cta}</td>
                    <td>{r.consultSubmit ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          )}
        </AdminSection>

        <AdminSection title="유입 Source (오늘)">
          {!data.sourcesToday?.length ? (
            <p className="admin-empty">아직 측정되지 않음</p>
          ) : (
            <AdminTableWrap>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>유입</th>
                  <th>페이지뷰</th>
                  <th>비중</th>
                </tr>
              </thead>
              <tbody>
                {withShare(data.sourcesToday).map((s) => (
                  <tr key={s.source}>
                    <td>{getSourceLabel(s.source)}</td>
                    <td>{s.count}</td>
                    <td>{formatPercent(s.share)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </AdminTableWrap>
          )}
          <Link href="/admin/analytics" className="admin-section-link">
            전체 유입 분석 보기 →
          </Link>
        </AdminSection>
      </div>

      <AdminSection id="dash-activity" title="최근 Activity">
        {!data.recentActivity?.length ? (
          <p className="admin-empty">최근 CTA·검색·계산기·문의 기록이 없습니다.</p>
        ) : (
          <>
            <ActivityByDayChart days={buildActivityByDay(data.recentActivity)} />
            <ul className="admin-activity">
              {data.recentActivity.map((a) => {
                const when = formatAdminActivityAt(a.at);
                const isToday = when.dateLabel === "오늘";
                return (
                  <li key={a.id} className={isToday ? "is-today" : undefined}>
                    <time dateTime={a.at} title={when.title}>
                      <span className="admin-activity__date">{when.dateLabel}</span>
                      <span className="admin-activity__time">{when.timeLabel}</span>
                    </time>
                    <PageIdentity path={a.path} compact showIntent />
                    <span>{getSourceLabel(a.referrerType)}</span>
                    <span className={getDeviceBadgeClass(a.deviceType)}>
                      {getDeviceLabel(a.deviceType)}
                    </span>
                    <span>{formatActivityAction(a.eventType, a.meta)}</span>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </AdminSection>

      <div id="dash-system" className="admin-two-col admin-dash-anchor">
        <AdminSection title="네이버 플레이스 (오늘)">
          {!data.naverPlaceTopPaths?.length ? (
            <p className="admin-empty">아직 측정되지 않음</p>
          ) : (
            <AdminTableWrap>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>페이지</th>
                  <th>클릭</th>
                  <th>CTR%</th>
                </tr>
              </thead>
              <tbody>
                {data.naverPlaceTopPaths.slice(0, 8).map((r) => (
                  <tr key={r.path}>
                    <td>
                      <PageIdentity path={r.path} showIntent />
                    </td>
                    <td>{r.naverPlace}</td>
                    <td>{r.ctr ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </AdminTableWrap>
          )}
        </AdminSection>

        <AdminSection title="시스템 · 공지">
          <ul className="admin-health-list">
            {data.health.map((h) => (
              <li key={h.id}>
                <span className={`admin-badge admin-badge--${h.status}`}>
                  {h.status}
                </span>
                <strong>{h.label}</strong> {h.detail}
              </li>
            ))}
          </ul>
          {data.activeNotices.length ? (
            <ul className="admin-notice-list">
              {data.activeNotices.map((n) => (
                <li key={n.id}>
                  <strong>{n.title}</strong>
                  <span>{n.status}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="admin-empty">활성 공지 없음</p>
          )}
        </AdminSection>
      </div>

      {!data.storageConfigured ? (
        <p className="admin-alert admin-alert--info">
          ADMIN_KV 미연결 — “—”는 데이터 없음입니다(가짜 0 아님).
        </p>
      ) : null}
    </div>
  );
}
