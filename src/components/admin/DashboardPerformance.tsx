"use client";

import Link from "next/link";
import { useMemo } from "react";
import { AdminInsightList } from "@/components/admin/AdminInsightList";
import { AdminSection } from "@/components/admin/MetricCard";
import { PageIdentity } from "@/components/admin/PageIdentity";
import { SortableTable, type SortableColumn } from "@/components/admin/acquisition/SortableTable";
import { Sparkline } from "@/components/admin/acquisition/Sparkline";
import {
  buildAcquisitionInsights,
  channelColor,
  channelLabel,
  deltaCount,
  deltaPoints,
  formatCount,
  formatRate,
  leadRate,
  type Delta,
} from "@/lib/admin/acquisition-view";
import type {
  AcquisitionChannelRow,
  AcquisitionDimensionRow,
  AcquisitionReport,
} from "@/lib/admin-ops/types";

/**
 * 대시보드 '최근 30일 성과'(2026-12-06).
 * 오늘 숫자만으로는 흐름을 못 보니, 30일 유입 리포트(/api/admin/acquisition)로
 * 채널별 성과·상담으로 이어진 페이지·유입은 많은데 연결이 없는 페이지를 한 화면에 둔다.
 * 자세한 표·필터는 /admin/analytics.
 */

/** 비율은 세션이 이 수 이상일 때만 보인다(1~2세션 100% 같은 착시 방지) */
const MIN_RATE_BASE = 5;

type Props = {
  report: AcquisitionReport | null;
  error: string | null;
  loading: boolean;
  days: number;
};

type LandingRow = AcquisitionDimensionRow & { path: string };

function DeltaText({ delta }: { delta: Delta }) {
  return <span className={`admin-acq-delta admin-acq-delta--${delta.direction}`}>{delta.text}</span>;
}

function ChannelName({ id }: { id: string }) {
  return (
    <span className="admin-acq-channel">
      <i style={{ background: channelColor(id) }} aria-hidden />
      <strong>{channelLabel(id)}</strong>
    </span>
  );
}

/** 랜딩별 진입 채널 중 가장 많은 것 */
function topChannel(mix?: Record<string, number>): string | null {
  if (!mix) return null;
  let best: string | null = null;
  let max = 0;
  for (const [id, n] of Object.entries(mix)) {
    if (id !== "internal" && n > max) {
      best = id;
      max = n;
    }
  }
  return best;
}

export function DashboardPerformance({ report, error, loading, days }: Props) {
  const view = useMemo(() => {
    if (!report) return null;
    const external = report.channels.filter((c) => c.id !== "internal" && c.sessions > 0);
    const series = (id: string) => report.daily.map((d) => d.byChannel[id] || 0);
    const landings = report.landings.filter((r) => r.path !== "(other)");
    const converting = landings
      .filter((r) => r.clk + r.lead > 0)
      .sort((a, b) => b.lead - a.lead || b.clk - a.clk || b.s - a.s);
    const leaking = landings
      .filter((r) => r.s >= MIN_RATE_BASE && r.clk === 0 && r.lead === 0)
      .sort((a, b) => b.s - a.s);
    return {
      external,
      series,
      converting,
      leaking,
      insights: buildAcquisitionInsights(report, { days }).slice(0, 4),
    };
  }, [report, days]);

  const t = report?.totals;
  const p = report?.prevTotals ?? null;

  const channelColumns: SortableColumn<AcquisitionChannelRow>[] = [
    { key: "channel", label: "채널", render: (r) => <ChannelName id={r.id} />, sortValue: (r) => channelLabel(r.id) },
    {
      key: "sessions",
      label: "세션",
      numeric: true,
      render: (r) => formatCount(r.sessions),
      sortValue: (r) => r.sessions,
    },
    {
      key: "delta",
      label: "증감",
      numeric: true,
      render: (r) => <DeltaText delta={deltaCount(r.sessions, r.prevSessions)} />,
      sortValue: (r) => (r.prevSessions ? (r.sessions - r.prevSessions) / r.prevSessions : null),
    },
    {
      key: "trend",
      label: "추이",
      hideSm: true,
      render: (r) => (
        <Sparkline values={view?.series(r.id) ?? []} color={channelColor(r.id)} label={`${channelLabel(r.id)} 일별 세션`} />
      ),
    },
    {
      key: "clk",
      label: "상담 연결",
      title: "전화·카카오톡·톡톡·예약 중 하나를 누른 세션",
      numeric: true,
      render: (r) => formatCount(r.clk),
      sortValue: (r) => r.clk,
    },
    {
      key: "lead",
      label: "문의",
      title: "문의를 남긴 세션",
      numeric: true,
      render: (r) => formatCount(r.lead),
      sortValue: (r) => r.lead,
    },
    {
      key: "rate",
      label: "문의율",
      title: "문의를 남긴 세션 비율(세션 5 이상일 때만) — 유입 분석의 '신청률'과 같은 기준",
      numeric: true,
      render: (r) => <strong>{formatRate(leadRate({ lead: r.lead, s: r.sessions }, MIN_RATE_BASE))}</strong>,
      sortValue: (r) => leadRate({ lead: r.lead, s: r.sessions }, MIN_RATE_BASE),
    },
  ];

  const landingColumns = (withOutcome: boolean): SortableColumn<LandingRow>[] => [
    { key: "page", label: "처음 본 페이지", render: (r) => <PageIdentity path={r.path} compact showIntent />, sortValue: (r) => r.path },
    { key: "s", label: "세션", numeric: true, render: (r) => formatCount(r.s), sortValue: (r) => r.s },
    ...(withOutcome
      ? [
          { key: "clk", label: "상담 연결", numeric: true, render: (r: LandingRow) => formatCount(r.clk), sortValue: (r: LandingRow) => r.clk },
          { key: "lead", label: "문의", numeric: true, render: (r: LandingRow) => formatCount(r.lead), sortValue: (r: LandingRow) => r.lead },
        ]
      : [
          {
            key: "delta",
            label: "증감",
            numeric: true,
            render: (r: LandingRow) => <DeltaText delta={deltaCount(r.s, r.prevSessions)} />,
            sortValue: (r: LandingRow) => (r.prevSessions ? (r.s - r.prevSessions) / r.prevSessions : null),
          },
        ]),
    {
      key: "from",
      label: "주 유입",
      hideSm: true,
      render: (r) => {
        const id = topChannel(r.mix);
        return id ? <ChannelName id={id} /> : "—";
      },
      sortValue: (r) => topChannel(r.mix),
    },
  ];

  const leadNow = t ? leadRate({ lead: t.lead, s: t.acqSessions }, 15) : null;
  const leadPrev = p ? leadRate({ lead: p.lead, s: p.acqSessions }, 15) : null;

  return (
    <AdminSection
      id="dash-30d"
      title={`최근 ${days}일 성과`}
      action={
        <Link href={`/admin/analytics?days=${days}`} className="admin-section-link">
          유입 분석 →
        </Link>
      }
    >
      {loading && !report ? (
        <p className="admin-empty">불러오는 중</p>
      ) : error && !report ? (
        <p className="admin-empty">불러오지 못했습니다: {error}</p>
      ) : !report?.storageConfigured || !t || !view ? (
        <p className="admin-empty">아직 측정되지 않음 (ADMIN_KV 필요)</p>
      ) : (
        <>
          <ul className="admin-stat-strip">
            <li>
              <span className="admin-stat-strip__label">외부 유입 세션</span>
              <strong>{formatCount(t.sessions)}</strong>
              <span className="admin-stat-strip__note">
                <DeltaText delta={deltaCount(t.sessions, p?.sessions)} /> 이전 {days}일 대비
              </span>
            </li>
            <li>
              <span className="admin-stat-strip__label">상담 연결</span>
              <strong>{formatCount(t.clk)}</strong>
              <span className="admin-stat-strip__note">
                <DeltaText delta={deltaCount(t.clk, p?.clk)} /> 전화·카톡·톡톡·예약
              </span>
            </li>
            <li>
              <span className="admin-stat-strip__label">문의 남김</span>
              <strong>{formatCount(t.lead)}</strong>
              <span className="admin-stat-strip__note">
                <DeltaText delta={deltaCount(t.lead, p?.lead)} /> 수임 가능 {formatCount(t.hire)}
              </span>
            </li>
            <li>
              <span className="admin-stat-strip__label">문의율</span>
              <strong>{formatRate(leadNow)}</strong>
              <span className="admin-stat-strip__note">
                <DeltaText delta={deltaPoints(leadNow, leadPrev)} /> 세션 대비 문의
              </span>
            </li>
            <li>
              <span className="admin-stat-strip__label">모바일 비중</span>
              <strong>
                {formatRate(
                  report.devices.mobile + report.devices.desktop > 0
                    ? (report.devices.mobile / (report.devices.mobile + report.devices.desktop)) * 100
                    : null,
                  0,
                )}
              </strong>
              <span className="admin-stat-strip__note">페이지뷰 기준</span>
            </li>
          </ul>

          {view.insights.length ? (
            <div className="admin-dash-block">
              <AdminInsightList insights={view.insights} />
            </div>
          ) : null}

          <div className="admin-two-col">
            <div className="admin-dash-block">
              <h3 className="admin-dash-subtitle">채널별 성과</h3>
              <SortableTable
                rows={view.external}
                columns={channelColumns}
                rowKey={(r) => r.id}
                label="채널별 30일 성과"
                initialSort="sessions"
                empty="외부 유입이 아직 없습니다."
              />
            </div>
            <div className="admin-dash-block">
              <h3 className="admin-dash-subtitle">
                상담·문의로 이어진 페이지{view.converting.length ? ` (${view.converting.length}쪽)` : ""}
              </h3>
              {view.converting.length ? (
                <div className="admin-scroll-table" tabIndex={0} aria-label="상담·문의로 이어진 페이지 표">
                  <SortableTable
                    rows={view.converting}
                    columns={landingColumns(true)}
                    rowKey={(r) => r.path}
                    label="상담·문의로 이어진 페이지"
                    initialSort="lead"
                  />
                </div>
              ) : (
                <p className="admin-empty">최근 {days}일 동안 상담 연결이 생긴 페이지가 없습니다.</p>
              )}
            </div>
          </div>

          <div className="admin-dash-block">
            <h3 className="admin-dash-subtitle">
              들어오지만 연락이 없는 페이지{view.leaking.length ? ` (${view.leaking.length}쪽)` : ""}
            </h3>
            <p className="admin-prose">
              세션 {MIN_RATE_BASE} 이상인데 전화·카톡·톡톡·예약·문의가 한 번도 없었던 첫 방문 페이지입니다. 상단 연락 버튼,
              비용 안내, 다음 단계 문장을 먼저 점검해 보세요.
            </p>
            {view.leaking.length ? (
              // 해당 페이지를 모두 싣고, 많으면 고정 높이 안에서 스크롤한다(머리줄 고정)
              <div className="admin-scroll-table" tabIndex={0} aria-label="유입은 있으나 연락이 없는 페이지 표">
                <SortableTable
                  rows={view.leaking}
                  columns={landingColumns(false)}
                  rowKey={(r) => r.path}
                  label="유입은 있으나 연락이 없는 페이지"
                  initialSort="s"
                />
              </div>
            ) : (
              <p className="admin-empty">해당하는 페이지가 없습니다.</p>
            )}
          </div>
        </>
      )}
    </AdminSection>
  );
}
