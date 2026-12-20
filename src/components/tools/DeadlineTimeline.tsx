"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type TimelineItem = { label: string; date?: string; note?: string };

type DeadlineTimelineProps = {
  items: TimelineItem[];
  /** 캘린더 일정 이름 앞에 붙일 도구 이름(예: 상속등기 기한 계산기) */
  toolTitle: string;
  /** 사용자가 입력한 날짜(YYYY-MM-DD). 기간 막대는 이 날부터 마감까지로 잰다 */
  baseDates?: string[];
};

type Point = {
  key: string;
  label: string;
  note?: string;
  dateText: string;
  date: Date;
  days: number;
  deadline: boolean;
};

const DAY = 86_400_000;

/** 계산기는 "2027년 3월 31일"처럼 한국어 날짜를 돌려준다 */
function parseKrDate(text?: string): Date | null {
  if (!text) return null;
  const m = /(\d{4})\s*년\s*(\d{1,2})\s*월\s*(\d{1,2})\s*일/.exec(text);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function ymd(date: Date): string {
  return `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, "0")}${String(date.getDate()).padStart(2, "0")}`;
}

function shortDate(date: Date): string {
  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, "0")}.${String(date.getDate()).padStart(2, "0")}`;
}

/** 마감(기한·만료) 성격의 줄인지 — 사망일·변경일 같은 시작점과 구분한다 */
function isDeadlineLabel(label: string): boolean {
  return /기한|기간 만료|만료일|만료 전/.test(label);
}

function icsEscape(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

function buildIcs(points: Point[], toolTitle: string): string {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//daom//deadline-timeline//KO", "CALSCALE:GREGORIAN"];
  for (const point of points) {
    const end = new Date(point.date.getTime() + DAY);
    const description = `${toolTitle} 참고 일정입니다.${point.note ? ` ${point.note}.` : ""} 실제 기한은 사안에 따라 다를 수 있어 확인이 필요합니다.`;
    lines.push(
      "BEGIN:VEVENT",
      `UID:${ymd(point.date)}-${point.key}@daom-deadline`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${ymd(point.date)}`,
      `DTEND;VALUE=DATE:${ymd(end)}`,
      `SUMMARY:${icsEscape(point.label)}`,
      `DESCRIPTION:${icsEscape(description)}`,
      "BEGIN:VALARM",
      "TRIGGER:-P7D",
      "ACTION:DISPLAY",
      `DESCRIPTION:${icsEscape(`${point.label} 7일 전`)}`,
      "END:VALARM",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

function googleCalendarHref(point: Point, toolTitle: string): string {
  const end = new Date(point.date.getTime() + DAY);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: point.label,
    dates: `${ymd(point.date)}/${ymd(end)}`,
    details: `${toolTitle} 참고 일정입니다. 실제 기한은 사안에 따라 다를 수 있어 확인이 필요합니다.`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function useReducedMotionFlag(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduce(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  return reduce;
}

/** D-day 숫자를 0에서 목표까지 굴린다(움직임 줄이기면 바로 표시) */
function useCountTo(target: number, run: boolean, reduce: boolean): number {
  const [value, setValue] = useState(reduce ? target : 0);
  useEffect(() => {
    if (!run || reduce) return;
    const start = performance.now();
    const duration = Math.min(1400, 600 + Math.abs(target) * 6);
    let frame = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(2, -10 * t);
      setValue(Math.round(target * (t >= 1 ? 1 : eased)));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, run, reduce]);
  return reduce ? target : value;
}

/**
 * 기한 계산 결과를 '살아 있는 타임라인'으로 — 오늘부터 마감까지 선이 그려지고, 가장 가까운 마감의 D-day 숫자가
 * 굴러가며 멈춘다. 지난 날짜·오늘·남은 날짜를 한눈에 나누고, 남은 일정은 휴대폰·PC 캘린더에 바로 저장한다.
 * 날짜 글은 모두 목록으로 남아 있어 화면 낭독기·인쇄에서도 그대로 읽힌다.
 */
export function DeadlineTimeline({ items, toolTitle, baseDates }: DeadlineTimelineProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  const reduce = useReducedMotionFlag();

  const { points, primary, todayIndex, elapsed, todayText } = useMemo(() => {
    const today = startOfToday();
    const parsed: Point[] = [];
    items.forEach((item, index) => {
      const date = parseKrDate(item.date);
      if (!date) return;
      parsed.push({
        key: `p${index}`,
        label: item.label,
        note: item.note,
        dateText: item.date ?? "",
        date,
        days: Math.round((date.getTime() - today.getTime()) / DAY),
        deadline: isDeadlineLabel(item.label),
      });
    });
    parsed.sort((a, b) => a.date.getTime() - b.date.getTime());
    const future = parsed.filter((p) => p.days >= 0);
    const primaryPoint =
      future.find((p) => p.deadline) ?? future[0] ?? [...parsed].reverse().find((p) => p.deadline) ?? parsed.at(-1) ?? null;
    // 기간 막대 시작점: 입력한 날짜와 같은 항목 → 없으면 마감 아닌 첫 항목 → 없으면 가장 이른 항목
    const inputKeys = new Set((baseDates ?? []).map((v) => v.replace(/-/g, "")));
    const startPoint =
      parsed.find((p) => inputKeys.has(ymd(p.date))) ?? parsed.find((p) => !p.deadline) ?? parsed[0] ?? null;
    // 오늘 표시는 날짜 순서상 들어갈 자리에 끼운다
    const index = parsed.findIndex((p) => p.days > 0);
    const span =
      startPoint && primaryPoint && primaryPoint.date > startPoint.date
        ? primaryPoint.date.getTime() - startPoint.date.getTime()
        : 0;
    return {
      points: parsed,
      primary: primaryPoint,
      todayIndex: index === -1 ? parsed.length : index,
      // 시작일부터 마감까지 기간 중 지난 비율(시작일이 없으면 막대 없음)
      elapsed: span > 0 && startPoint ? Math.min(1, Math.max(0, (today.getTime() - startPoint.date.getTime()) / span)) : null,
      todayText: shortDate(today),
    };
  }, [items, baseDates]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    io.observe(root);
    return () => io.disconnect();
  }, []);

  const count = useCountTo(Math.abs(primary?.days ?? 0), shown, reduce);
  const futurePoints = points.filter((p) => p.days >= 0);

  if (points.length < 2 || !primary) return null;

  const tone = primary.days < 0 ? "past" : primary.days <= 14 ? "urgent" : primary.days <= 45 ? "soon" : "calm";

  const downloadIcs = () => {
    const blob = new Blob([buildIcs(futurePoints, toolTitle)], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "다옴법무사-참고일정.ics";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  // 오늘 표시를 끼운 순서
  const sequence: ({ kind: "point"; point: Point } | { kind: "today" })[] = [];
  points.forEach((point, index) => {
    if (index === todayIndex && point.days !== 0) sequence.push({ kind: "today" });
    sequence.push({ kind: "point", point });
  });
  if (todayIndex >= points.length) sequence.push({ kind: "today" });

  return (
    <div ref={rootRef} className={`dl ${shown ? "is-shown" : ""} dl--${tone}`}>
      <div className="dl__hero">
        <div className="dl__count" aria-hidden="true">
          <span className="dl__d">D</span>
          <span className="dl__sign">{primary.days < 0 ? "+" : "-"}</span>
          <span className="dl__num">{primary.days === 0 ? "DAY" : count}</span>
        </div>
        <div className="dl__hero-text">
          <p className="dl__hero-label">{primary.days < 0 ? "이미 지난 날짜" : "가장 가까운 기한"}</p>
          <p className="dl__hero-title">{primary.label}</p>
          <p className="dl__hero-date">
            {primary.dateText}
            <span className="sr-only">
              {primary.days > 0
                ? ` — ${primary.days}일 남음`
                : primary.days === 0
                  ? " — 오늘"
                  : ` — ${-primary.days}일 지남`}
            </span>
          </p>
          {elapsed !== null && primary.days >= 0 ? (
            <div className="dl__meter" aria-hidden="true">
              <span className="dl__meter-fill" style={{ ["--fill" as string]: elapsed.toFixed(3) }} />
              <span className="dl__meter-text">기간의 {Math.round(elapsed * 100)}%가 지났습니다</span>
            </div>
          ) : null}
        </div>
      </div>

      <ol className="dl__track" style={{ ["--n" as string]: sequence.length }}>
        {sequence.map((entry, index) =>
          entry.kind === "today" ? (
            <li key="today" className="dl__stop dl__stop--today" style={{ ["--i" as string]: index }}>
              <span className="dl__dot" aria-hidden="true" />
              <span className="dl__body">
                <span className="dl__chip">오늘</span>
                <span className="dl__label">{todayText}</span>
              </span>
            </li>
          ) : (
            <li
              key={entry.point.key}
              className={`dl__stop ${entry.point.days < 0 ? "is-past" : entry.point.days === 0 ? "is-today" : entry.point.days <= 14 ? "is-urgent" : ""} ${entry.point === primary ? "is-primary" : ""}`}
              style={{ ["--i" as string]: index }}
            >
              <span className="dl__dot" aria-hidden="true" />
              <span className="dl__body">
                <span className="dl__chip">
                  {entry.point.days < 0
                    ? "지남"
                    : entry.point.days === 0
                      ? "오늘"
                      : `${entry.point.days.toLocaleString("ko-KR")}일 남음`}
                </span>
                <span className="dl__label">{entry.point.label}</span>
                <span className="dl__date">{entry.point.dateText}</span>
                {entry.point.note ? <span className="dl__note">{entry.point.note}</span> : null}
              </span>
            </li>
          ),
        )}
      </ol>

      {futurePoints.length > 0 ? (
        <div className="dl__save">
          <button type="button" className="dl__save-btn" onClick={downloadIcs}>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <rect x="3.5" y="5" width="17" height="15" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
              <path d="M3.5 10h17M8 3v4M16 3v4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M12 13v4.5M9.8 15.3 12 17.5l2.2-2.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            남은 일정 {futurePoints.length}개 캘린더에 저장
          </button>
          <a
            className="dl__save-link"
            href={googleCalendarHref(futurePoints.find((p) => p.deadline) ?? futurePoints[0], toolTitle)}
            target="_blank"
            rel="noopener noreferrer"
          >
            Google 캘린더로 열기<span className="sr-only"> (새 창)</span>
          </a>
          <p className="dl__save-note">휴대폰·PC 캘린더에 하루 종일 일정으로 들어가고, 7일 전에 알림이 옵니다.</p>
        </div>
      ) : null}
    </div>
  );
}
