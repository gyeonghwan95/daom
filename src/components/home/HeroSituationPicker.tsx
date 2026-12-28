"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { flushSync } from "react-dom";
import { InquiryStartButton } from "@/components/consultation/InquiryStartButton";
import { trackCtaEvent } from "@/lib/admin-ops/track-client";
import { CONSULT_DOCS_BY_GROUP } from "@/lib/consult-wizard/catalog";
import {
  HERO_SITUATIONS,
  parseKrDate,
  parseYmd,
  saleDeadline,
  situationInquiryNote,
  type HeroSituation,
  type HeroSituationTool,
} from "@/lib/home-hero-scene";
import {
  PAGE_OPENED_AT,
  clearSituationMemory,
  daysFromToday,
  dateToYmd,
  getServerSituationMemory,
  readSituationMemory,
  saveSituationMemory,
  subscribeSituationMemory,
  ymdToDate,
  type SituationMemory,
} from "@/lib/situation-memory";

function useSituationMemory(): SituationMemory | null {
  return useSyncExternalStore(subscribeSituationMemory, readSituationMemory, getServerSituationMemory);
}

const VT_NAME = "hero-pick";
const DAY = 86_400_000;

type DateRow = {
  key: string;
  label: string;
  note?: string;
  date: Date;
  days: number;
};

type ViewTransitionDoc = Document & {
  startViewTransition?: (update: () => void) => {
    finished: Promise<void>;
    updateCallbackDone: Promise<void>;
  };
};

function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function daysUntil(date: Date): number {
  return Math.round((date.getTime() - startOfToday().getTime()) / DAY);
}

function subscribeNothing() {
  return () => undefined;
}

function todayYmd(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function dotDate(date: Date): string {
  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, "0")}.${String(date.getDate()).padStart(2, "0")}`;
}

async function computeRows(
  tool: HeroSituationTool,
  value: string,
): Promise<{ rows?: DateRow[]; error?: string }> {
  if (tool.kind === "sale") {
    const base = parseYmd(value);
    if (!base) return { error: `${tool.label}을 연-월-일로 골라 주세요.` };
    const date = saleDeadline(base);
    return {
      rows: [
        {
          key: "sale",
          label: "취득세 신고·납부와 소유권이전등기 신청 기한",
          note: "잔금일부터 60일 · 증여·상속은 기준이 다릅니다",
          date,
          days: daysUntil(date),
        },
      ],
    };
  }
  const { runToolCalculator } = await import("@/lib/tools/calculators");
  const result = runToolCalculator(tool.calculatorType, {
    [tool.field]: value,
  });
  if (result.invalid) return { error: result.summary };
  const rows: DateRow[] = [];
  for (const [i, item] of (result.timeline ?? []).entries()) {
    if (!tool.rows.test(item.label)) continue;
    const date = parseKrDate(item.date);
    if (!date) continue;
    rows.push({
      key: `${i}`,
      label: item.label,
      note: item.note,
      date,
      days: daysUntil(date),
    });
  }
  return rows.length ? { rows } : { error: "날짜를 다시 확인해 주세요." };
}

function DayCount({ days }: { days: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const target = Math.abs(days);

  useEffect(() => {
    const el = ref.current;
    if (
      !el ||
      target < 2 ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    let frame = 0;
    const start = performance.now();
    const duration = Math.min(900, 380 + target * 2);
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = String(Math.round(target * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    el.textContent = "0";
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  if (days === 0) return <strong className="hero-pick__dday">오늘까지</strong>;
  return (
    <strong className="hero-pick__dday">
      {days > 0 ? "D-" : ""}
      <span ref={ref}>{target}</span>
      {days < 0 ? "일 지남" : ""}
    </strong>
  );
}

function DeadlineTool({
  situation,
  tool,
}: {
  situation: HeroSituation;
  tool: HeroSituationTool;
}) {
  const uid = useId();
  const [value, setValue] = useState("");
  const [touched, setTouched] = useState(false);
  const [rows, setRows] = useState<DateRow[] | null>(null);
  // 지난번 방문에서 이 상황으로 기한을 봤다면, 그 날짜로 오늘 기준 D-day를 다시 세어 바로 보여 준다
  const memory = useSituationMemory();
  const remembered =
    !touched && memory?.id === situation.id && memory.rows && (memory.rowsAt ?? 0) < PAGE_OPENED_AT ? memory : null;
  const shownValue = remembered?.input ?? value;
  const shownRows: DateRow[] | null =
    rows ??
    (remembered?.rows
      ? remembered.rows.map((row, i) => {
          const date = ymdToDate(row.date);
          return { key: `m${i}`, label: row.label, note: row.note, date, days: daysFromToday(date) };
        })
      : null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const allowFuture = tool.kind === "sale" || tool.allowFuture;
  // 오늘 날짜는 브라우저에서만 정한다(정적 HTML을 만든 날과 달라 하이드레이션이 어긋나지 않게)
  const today = useSyncExternalStore(
    subscribeNothing,
    todayYmd,
    () => undefined,
  );
  const maxDate = allowFuture ? "9999-12-31" : today;

  const run = async (next: string) => {
    if (!next) {
      setError(`${tool.label}을 골라 주세요.`);
      return;
    }
    setBusy(true);
    try {
      const out = await computeRows(tool, next);
      setError(out.error ?? "");
      setRows(out.rows ?? null);
      if (out.rows) {
        saveSituationMemory({
          id: situation.id,
          input: next,
          rows: out.rows.map((row) => ({ label: row.label, date: dateToYmd(row.date), note: row.note })),
        });
      }
    } catch {
      setError(
        "계산을 불러오지 못했습니다. 아래 계산기 페이지에서 다시 해 주세요.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`hero-pick__tool${shownRows ? " has-result" : ""}`}>
      <form
        className="hero-pick__form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (busy) return;
          trackCtaEvent("hero-situation-date", "/");
          setTouched(true);
          void run(shownValue);
        }}
      >
        <label htmlFor={`${uid}-date`} className="hero-pick__form-label">
          {tool.label}을 넣으면 기한이 나옵니다
        </label>
        <div className="hero-pick__form-row">
          <input
            id={`${uid}-date`}
            type="date"
            min="1900-01-01"
            max={maxDate}
            className="form-control hero-pick__input"
            value={shownValue}
            data-empty={shownValue ? undefined : ""}
            onChange={(event) => {
              setTouched(true);
              setValue(event.target.value);
              if (shownRows && event.target.value) void run(event.target.value);
            }}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${uid}-error` : undefined}
          />
          {/* disabled를 쓰면 누른 버튼에서 포커스가 빠져 키보드 사용자가 처음으로 돌아간다 */}
          <button
            type="submit"
            className="hero-pick__go"
            aria-disabled={busy || undefined}
            aria-busy={busy}
          >
            {busy ? "계산 중…" : "기한 보기"}
          </button>
        </div>
        {error ? (
          <p id={`${uid}-error`} className="hero-pick__error" role="alert">
            {error}
          </p>
        ) : null}
      </form>

      {/* 알림 영역은 결과보다 먼저 있어야 화면 읽기 프로그램이 바뀐 내용을 읽어 준다 */}
      <div aria-live="polite">
        {shownRows ? (
          <div className="hero-pick__result">
            {remembered ? (
              <p className="hero-pick__remembered">
                <span>지난번에 넣으신 날짜로 오늘 기준 남은 날을 다시 셌습니다.</span>
                <button
                  type="button"
                  className="hero-pick__forget"
                  onClick={() => {
                    clearSituationMemory();
                    setTouched(true);
                  }}
                >
                  기록 지우기
                </button>
              </p>
            ) : null}
            <ul className="hero-pick__dates">
              {shownRows.map((row) => (
                <li
                  key={`${row.key}-${row.date.getTime()}`}
                  className="hero-pick__date"
                  data-tone={
                    row.days < 0 ? "past" : row.days <= 14 ? "soon" : "ok"
                  }
                >
                  <span className="hero-pick__date-text">
                    <span className="hero-pick__date-label">{row.label}</span>
                    <span className="hero-pick__date-meta">
                      {dotDate(row.date)}
                      {row.note ? ` · ${row.note}` : ""}
                    </span>
                  </span>
                  <DayCount days={row.days} />
                </li>
              ))}
            </ul>
            <p className="hero-pick__fine">
              일반 기준으로 계산한 참고 날짜입니다. 실제 기한은 사안마다 달라
              서류로 확인해 드립니다.{" "}
              <Link href={tool.href} className="hero-pick__fine-link">
                {tool.linkLabel} →
              </Link>
            </p>
            <span className="sr-only">{situation.title}</span>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/**
 * 첫 장면 '지금 할 일' 선택판.
 *
 * - 겪고 있는 일을 고르면 칩이 안내 카드로 바뀐다(View Transition). 지원하지 않는 브라우저·움직임 줄이기는 바로 연다.
 * - 카드 다섯 장은 모두 HTML에 있고(hidden) 고른 것만 보인다 — 안내 문장·업무 페이지 링크가 검색엔진에도 남는다.
 * - 날짜 계산 코드는 처음 계산할 때만 불러온다.
 * - Esc·닫기 단추로 닫으면 고른 칩으로 초점이 돌아간다.
 */
export function HeroSituationPicker() {
  const [openId, setOpenId] = useState<string | null>(null);
  const memory = useSituationMemory();
  // 지난 방문에서 고른 상황(이번에 다시 고르면 표시가 사라진다)
  const recentId = memory && memory.at < PAGE_OPENED_AT ? memory.id : null;
  const chipRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const cardRef = useRef<HTMLDivElement>(null);
  const headingRefs = useRef<Record<string, HTMLHeadingElement | null>>({});
  const busyRef = useRef(false);

  const transition = useCallback(
    (
      update: () => void,
      from: HTMLElement | null,
      to: () => HTMLElement | null,
    ) => {
      const doc = document as ViewTransitionDoc;
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      if (!doc.startViewTransition || reduced || !from || busyRef.current) {
        flushSync(update);
        return Promise.resolve();
      }
      busyRef.current = true;
      const root = document.documentElement;
      root.classList.add("vt-hero-pick");
      from.style.viewTransitionName = VT_NAME;
      let target: HTMLElement | null = null;
      const vt = doc.startViewTransition(() => {
        from.style.viewTransitionName = "";
        flushSync(update);
        target = to();
        if (target) target.style.viewTransitionName = VT_NAME;
      });
      const done = () => {
        if (target) target.style.viewTransitionName = "";
        from.style.viewTransitionName = "";
        root.classList.remove("vt-hero-pick");
        busyRef.current = false;
      };
      vt.finished.then(done, done);
      return vt.updateCallbackDone.catch(() => undefined);
    },
    [],
  );

  const open = (situation: HeroSituation) => {
    trackCtaEvent(`hero-situation-${situation.id}`, "/");
    saveSituationMemory({ id: situation.id });
    const focusHeading = () =>
      headingRefs.current[situation.id]?.focus({ preventScroll: true });
    if (openId) {
      // 다른 칩으로 바꿀 때는 카드는 그대로 두고 내용만 바꾼다
      flushSync(() => setOpenId(situation.id));
      focusHeading();
      return;
    }
    void transition(
      () => setOpenId(situation.id),
      chipRefs.current[situation.id] ?? null,
      () => cardRef.current,
    ).then(() => {
      focusHeading();
      // 휴대폰: 카드가 칩 아래로 열리니 화면 밖이면 보이도록(데스크톱은 영상 위에 떠서 필요 없다)
      if (window.matchMedia("(max-width: 63.999rem)").matches) {
        cardRef.current?.scrollIntoView({
          block: "nearest",
          behavior: "smooth",
        });
      }
    });
  };

  const close = useCallback(() => {
    if (!openId) return;
    const chip = chipRefs.current[openId] ?? null;
    void transition(
      () => setOpenId(null),
      cardRef.current,
      () => chip,
    ).then(() => chip?.focus({ preventScroll: true }));
  }, [openId, transition]);

  useEffect(() => {
    if (!openId) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [close, openId]);

  return (
    <div className={`hero-pick${openId ? " is-open" : ""}`}>
      <p className="hero-pick__ask" id="hero-pick-ask">
        업무명을 몰라도 괜찮습니다. 지금 겪고 계신 일을 고르시면 먼저 할 일과
        기한을 바로 보여 드립니다.
      </p>
      <ul className="hero-pick__chips" aria-labelledby="hero-pick-ask">
        {HERO_SITUATIONS.map((situation) => {
          const selected = openId === situation.id;
          return (
            <li key={situation.id}>
              <button
                type="button"
                ref={(node) => {
                  chipRefs.current[situation.id] = node;
                }}
                className={`hero-pick__chip${selected ? " is-selected" : ""}`}
                data-recent={recentId === situation.id && !selected ? "" : undefined}
                aria-expanded={selected}
                aria-controls={`hero-pick-${situation.id}`}
                onClick={() => (selected ? close() : open(situation))}
              >
                <span className="hero-pick__chip-text">
                  <span className="hero-pick__chip-title">
                    {situation.chip}
                  </span>
                  <span className="hero-pick__chip-service">
                    {situation.service}
                  </span>
                </span>
                {recentId === situation.id && !selected ? (
                  <span className="hero-pick__chip-recent">
                    최근<span className="sr-only">에 고르신 상황</span>
                  </span>
                ) : null}
                <span className="hero-pick__chip-icon" aria-hidden="true">
                  <svg viewBox="0 0 20 20" fill="none">
                    <path
                      d="M4 10h11m-4-4.5L15.5 10 11 14.5"
                      stroke="currentColor"
                      strokeWidth={1.8}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div ref={cardRef} className="hero-pick__card" hidden={!openId}>
        <button
          type="button"
          className="hero-pick__close"
          aria-label="안내 닫기"
          onClick={close}
        >
          <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path
              d="m5.5 5.5 9 9m0-9-9 9"
              stroke="currentColor"
              strokeWidth={1.9}
              strokeLinecap="round"
            />
          </svg>
        </button>
        {HERO_SITUATIONS.map((situation) => {
          const docs = CONSULT_DOCS_BY_GROUP[situation.docGroup].filter(
            (doc) => doc.id !== "none-ready",
          );
          const headingId = `hero-pick-${situation.id}-title`;
          return (
            <section
              key={situation.id}
              id={`hero-pick-${situation.id}`}
              className="hero-pick__panel"
              aria-labelledby={headingId}
              hidden={openId !== situation.id}
            >
              <p className="hero-pick__kicker">
                <span>지금 할 일</span>
                <span className="hero-pick__kicker-service">
                  {situation.service}
                </span>
              </p>
              {/* 문서 목차(H2)에는 넣지 않는다 — 홈의 첫 소제목은 사무소 소개여야 한다(2026-12-28) */}
              <p
                id={headingId}
                className="hero-pick__title"
                tabIndex={-1}
                ref={(node) => {
                  headingRefs.current[situation.id] = node;
                }}
              >
                {situation.title}
              </p>
              <ol className="hero-pick__steps">
                {situation.steps.map((step, i) => (
                  <li
                    key={i}
                    className="hero-pick__step"
                    style={{ ["--i" as string]: i }}
                  >
                    {step}
                  </li>
                ))}
              </ol>

              {situation.tool ? (
                <DeadlineTool situation={situation} tool={situation.tool} />
              ) : situation.toolLink ? (
                <Link
                  href={situation.toolLink.href}
                  className="hero-pick__tool-link"
                >
                  {situation.toolLink.label} →
                </Link>
              ) : null}

              <div className="hero-pick__docs">
                <p className="hero-pick__docs-title">
                  준비하면 좋은 서류 <span>{docs.length}가지</span>
                </p>
                <ul className="hero-pick__doc-list">
                  {docs.map((doc) => (
                    <li key={doc.id}>{doc.label}</li>
                  ))}
                </ul>
              </div>

              <div className="hero-pick__actions">
                <InquiryStartButton
                  className="hero-pick__ask-btn"
                  source="cta"
                  note={situationInquiryNote(
                    situation,
                    memory?.id === situation.id ? memory.input : undefined,
                  )}
                  presetSituationIds={[situation.preset]}
                >
                  이 일로 상담 남기기
                </InquiryStartButton>
                <Link href={situation.guide.href} className="hero-pick__guide">
                  {situation.guide.label} →
                </Link>
                {situation.moreGuides ? (
                  <p className="hero-pick__more">
                    {situation.moreGuides.map((more) => (
                      <Link key={more.href} href={more.href} className="hero-pick__more-link">
                        {more.label}
                      </Link>
                    ))}
                  </p>
                ) : null}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
