"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { InquiryStartButton } from "@/components/consultation/InquiryStartButton";
import { trackCtaEvent } from "@/lib/admin-ops/track-client";
import {
  BUSAN_DISTRICTS,
  CASE_FILE_CONFIGS,
  OUTSIDE_BUSAN,
  resolvePlace,
  type CaseFileConfig,
  type CaseFileKind,
} from "@/lib/case-file/kinds";
import {
  clearCaseFileStore,
  getServerCaseFileStore,
  readCaseFileStore,
  saveCaseFileAnswers,
  subscribeCaseFileStore,
  type CaseFileAnswers,
} from "@/lib/case-file/memory";
import { parseKrDate, parseYmd, saleDeadline } from "@/lib/home-hero-scene";
import {
  clearSituationMemory,
  dateToYmd,
  daysFromToday,
  getServerSituationMemory,
  readSituationMemory,
  saveSituationMemory,
  subscribeSituationMemory,
  ymdToDate,
} from "@/lib/situation-memory";
import type { BusanRegistryOfficeId } from "@/lib/geo/busan-registry";

export type CaseFilePhoto = { src: string; srcSet?: string; label: string };

type Row = { label: string; date: string; note?: string };

const QUESTION_COUNT = 3;

function subscribeNothing() {
  return () => undefined;
}

function todayYmd(): string {
  return dateToYmd(new Date());
}

function dotDate(ymd: string): string {
  return ymd.replaceAll("-", ".");
}

function ddayParts(days: number): { lead: string; num: string; tail: string } {
  if (days === 0) return { lead: "", num: "오늘", tail: "까지" };
  if (days > 0) return { lead: "D-", num: String(days), tail: "" };
  return { lead: "", num: String(-days), tail: "일 지남" };
}

async function computeRows(config: CaseFileConfig, value: string): Promise<{ rows?: Row[]; error?: string }> {
  const q = config.date;
  if (q.kind === "sale") {
    const base = parseYmd(value);
    if (!base) return { error: `${q.label}을 연-월-일로 골라 주세요.` };
    return {
      rows: [
        {
          label: "취득세 신고·납부와 소유권이전등기 신청 기한",
          date: dateToYmd(saleDeadline(base)),
          note: "잔금일부터 60일",
        },
      ],
    };
  }
  const { runToolCalculator } = await import("@/lib/tools/calculators");
  const result = runToolCalculator(q.calculatorType, { [q.field]: value, ...(q.extra ?? {}) });
  if (result.invalid) return { error: result.summary };
  const rows: Row[] = [];
  for (const item of result.timeline ?? []) {
    if (!q.rows.test(item.label)) continue;
    const date = parseKrDate(item.date);
    if (date) rows.push({ label: item.label, date: dateToYmd(date), note: item.note });
  }
  return rows.length ? { rows } : { error: "날짜를 다시 확인해 주세요." };
}

/** 정리표에 크게 쓰는 기한 — 아직 남은 것 가운데 가장 가까운 것, 다 지났으면 가장 최근 것 */
function leadRow(rows: Row[]): (Row & { days: number }) | null {
  const withDays = rows.map((row) => ({ ...row, days: daysFromToday(ymdToDate(row.date)) }));
  const upcoming = withDays.filter((row) => row.days >= 0).sort((a, b) => a.days - b.days);
  return upcoming[0] ?? withDays.sort((a, b) => b.days - a.days)[0] ?? null;
}

function CountUp({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    const target = Number(value);
    if (!el || !Number.isFinite(target) || target < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const start = performance.now();
    const duration = Math.min(1100, 420 + target * 2);
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      el.textContent = String(Math.round(target * (1 - Math.pow(1 - t, 3))));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    el.textContent = "0";
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      el.textContent = value;
    };
  }, [value]);
  return <span ref={ref}>{value}</span>;
}

function PaperField({
  index,
  label,
  filled,
  skipped,
  placeholder,
  inkKey,
  children,
}: {
  index: number;
  label: string;
  filled: boolean;
  skipped: boolean;
  placeholder: string;
  inkKey: string;
  children?: ReactNode;
}) {
  return (
    <div className="case-file__field" data-state={filled ? "filled" : skipped ? "skipped" : "empty"}>
      <p className="case-file__field-label">
        <span className="case-file__field-no" aria-hidden="true">
          {index + 1}
        </span>
        {label}
      </p>
      {filled ? (
        <div key={inkKey} className="case-file__ink">
          {children}
        </div>
      ) : (
        <p className="case-file__blank">{skipped ? "건너뜀 — 상담에서 함께 확인합니다" : placeholder}</p>
      )}
    </div>
  );
}

function BuildingIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path d="M24 6 6 15v3h36v-3L24 6Z" />
      <path d="M10 21h4v15h-4zM19 21h4v15h-4zM25 21h4v15h-4zM34 21h4v15h-4z" />
      <path d="M6 39h36v4H6z" />
    </svg>
  );
}

/**
 * 업무 페이지 첫 화면 '내 사건 정리표' — 질문 세 개에 답하면 오른쪽(휴대폰은 아래) 서류철 종이에
 * 기한(D-day)·접수처(사무소가 찍은 등기소 사진)·서명할 사람/서류가 차례로 써지고, 다 채우면 '정리 완료' 도장이 찍힌다.
 *
 * - 답은 이 기기에만 저장한다(lib/case-file/memory). 같은 업무의 다른 페이지에서는 채워진 채로 열린다.
 * - 홈 첫 장면에서 같은 계산으로 날짜를 넣었다면 그 날짜를 이어받는다(lib/situation-memory).
 * - 계산 코드는 날짜를 넣을 때만 불러온다(첫 로딩에 들어가지 않음).
 * - 정리표는 그대로 상담 메시지에 붙는다.
 */
export function CaseFileCard({
  kind,
  photos,
}: {
  kind: CaseFileKind;
  photos: Partial<Record<BusanRegistryOfficeId, CaseFilePhoto>>;
}) {
  const config = CASE_FILE_CONFIGS[kind];
  const uid = useId();
  const store = useSyncExternalStore(subscribeCaseFileStore, readCaseFileStore, getServerCaseFileStore);
  const homeMemory = useSyncExternalStore(subscribeSituationMemory, readSituationMemory, getServerSituationMemory);
  const today = useSyncExternalStore(subscribeNothing, todayYmd, () => undefined);
  const hasHeirTree = useSyncExternalStore(
    subscribeNothing,
    () => Boolean(document.getElementById("heir-tree")),
    () => false,
  );

  const [draft, setDraft] = useState<CaseFileAnswers | null>(null);
  const [openStep, setOpenStep] = useState<number | null>(null);
  const [dateInput, setDateInput] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // 이 기기 기록 → 없으면 홈 첫 장면에서 넣은 같은 계산의 날짜
  const fromHome =
    !store?.files[kind] &&
    config.shareDateWithHome &&
    homeMemory?.id === config.situationId &&
    homeMemory.input &&
    homeMemory.rows
      ? { date: homeMemory.input, rows: homeMemory.rows }
      : null;
  const saved = store?.files[kind] ?? null;
  // 저장소가 먼저 — 아래 가계도에서 상속인을 고치면 이 정리표의 '서명할 사람'도 함께 바뀐다(저장소를 못 쓰면 이 화면의 답)
  const answers: CaseFileAnswers = saved ?? draft ?? fromHome ?? {};
  const restored = !draft && Boolean(saved || fromHome);
  const skipped = new Set(answers.skipped ?? []);

  const done = [Boolean(answers.rows?.length), Boolean(answers.place), Boolean(answers.third)];
  const settled = done.map((d, i) => d || skipped.has(i));
  const firstPending = settled.findIndex((s) => !s);
  const current = openStep ?? (firstPending === -1 ? QUESTION_COUNT : firstPending);
  const filledCount = done.filter(Boolean).length;
  const complete = firstPending === -1 && filledCount >= 2;

  const place = answers.place ? resolvePlace(config.place.mode, answers.place) : null;
  const photo = place?.photoKey ? photos[place.photoKey] : undefined;
  const choice = config.third.choices.find((c) => c.id === answers.third) ?? null;
  const lead = answers.rows?.length ? leadRow(answers.rows) : null;
  const allowFuture = config.date.kind === "sale" || config.date.allowFuture;

  const commit = (next: CaseFileAnswers, nextOpen: number | null = null) => {
    setDraft(next);
    setOpenStep(nextOpen);
    saveCaseFileAnswers(kind, next);
  };

  const skip = (index: number) => {
    trackCtaEvent(`case-file-skip-${index}`);
    commit({ ...answers, skipped: [...new Set([...(answers.skipped ?? []), index])] });
  };

  const unskip = (list: number[] | undefined, index: number) => (list ?? []).filter((i) => i !== index);

  const runDate = async (value: string) => {
    if (!value) {
      setError(`${config.date.label}을 골라 주세요.`);
      return;
    }
    setBusy(true);
    try {
      const out = await computeRows(config, value);
      if (out.error || !out.rows) {
        setError(out.error ?? "날짜를 다시 확인해 주세요.");
        return;
      }
      setError("");
      setDateInput(null);
      commit({ ...answers, date: value, rows: out.rows, skipped: unskip(answers.skipped, 0) });
      if (config.shareDateWithHome) {
        saveSituationMemory({ id: config.situationId, input: value, rows: out.rows });
      } else {
        saveSituationMemory({ id: config.situationId });
      }
    } catch {
      setError("계산을 불러오지 못했습니다. 아래 계산기에서 다시 해 주세요.");
    } finally {
      setBusy(false);
    }
  };

  const note = [
    `내 사건 정리표 — ${config.service}`,
    answers.date ? `${config.date.label} ${answers.date}` : null,
    lead ? `${lead.label} ${lead.date}` : null,
    answers.place ? `${config.place.label}: ${answers.place} · ${place?.name ?? ""}` : null,
    choice ? `${config.third.label}: ${choice.label}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const questionHead = (index: number, text: string, summary: string | null) => {
    const isOpen = current === index;
    return (
      <button
        type="button"
        className="case-file__q-head"
        aria-expanded={isOpen}
        aria-controls={`${uid}-q${index}`}
        onClick={() => setOpenStep(isOpen ? null : index)}
      >
        <span className="case-file__q-no" aria-hidden="true">
          {settled[index] && !isOpen ? (
            <svg viewBox="0 0 16 16">
              <path d="m3.5 8.4 2.9 2.8 6.1-6.4" />
            </svg>
          ) : (
            index + 1
          )}
        </span>
        <span className="case-file__q-text">
          <span className="case-file__q-title">{text}</span>
          {summary && !isOpen ? <span className="case-file__q-summary">{summary}</span> : null}
        </span>
        <span className="case-file__q-edit" aria-hidden="true">
          {isOpen ? "" : settled[index] ? "고치기" : "열기"}
        </span>
      </button>
    );
  };

  const shownDate = dateInput ?? answers.date ?? "";

  return (
    <section className="case-file" data-case-file={kind} data-complete={complete || undefined} aria-labelledby={`${uid}-title`}>
      <div className="case-file__head">
        <p className="case-file__tab">
          <span className="case-file__tab-mark" aria-hidden="true" />
          내 사건 정리표 · {config.service}
        </p>
        <h2 id={`${uid}-title`} className="case-file__title">
          질문 세 개로 기한·접수처·준비를 한 장에 정리해 드립니다
        </h2>
        <p className="case-file__progress" aria-live="polite">
          <span className="case-file__progress-bar" aria-hidden="true">
            <span style={{ transform: `scaleX(${filledCount / QUESTION_COUNT})` }} />
          </span>
          <span>
            {QUESTION_COUNT}칸 중 <strong>{filledCount}</strong>칸 정리됨
          </span>
        </p>
      </div>

      <div className="case-file__grid">
        <div className="case-file__side">
        <ol className="case-file__questions">
          {/* 1. 날짜 */}
          <li className="case-file__q" data-open={current === 0 || undefined} data-done={settled[0] || undefined}>
            {questionHead(0, config.date.question, answers.date ? dotDate(answers.date) : skipped.has(0) ? "건너뜀" : null)}
            <div id={`${uid}-q0`} className="case-file__q-body" hidden={current !== 0}>
              <form
                className="case-file__date"
                noValidate
                onSubmit={(event) => {
                  event.preventDefault();
                  if (busy) return;
                  trackCtaEvent(`case-file-date-${kind}`);
                  void runDate(shownDate);
                }}
              >
                <label htmlFor={`${uid}-date`} className="sr-only">
                  {config.date.label}
                </label>
                <input
                  id={`${uid}-date`}
                  type="date"
                  min="1900-01-01"
                  max={allowFuture ? "9999-12-31" : today}
                  className="form-control case-file__input"
                  value={shownDate}
                  data-empty={shownDate ? undefined : ""}
                  onChange={(event) => setDateInput(event.target.value)}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? `${uid}-err` : undefined}
                />
                <button type="submit" className="case-file__go" aria-disabled={busy || undefined} aria-busy={busy}>
                  {busy ? "계산 중…" : "기한 적기"}
                </button>
              </form>
              {error ? (
                <p id={`${uid}-err`} className="case-file__error" role="alert">
                  {error}
                </p>
              ) : null}
              <button type="button" className="case-file__skip" onClick={() => skip(0)}>
                날짜를 아직 몰라요
              </button>
            </div>
          </li>

          {/* 2. 접수처 */}
          <li className="case-file__q" data-open={current === 1 || undefined} data-done={settled[1] || undefined}>
            {questionHead(1, config.place.question, answers.place ?? (skipped.has(1) ? "건너뜀" : null))}
            <div id={`${uid}-q1`} className="case-file__q-body" hidden={current !== 1}>
              <ul className="case-file__chips case-file__chips--place" aria-label={config.place.question}>
                {[...BUSAN_DISTRICTS, OUTSIDE_BUSAN].map((district) => (
                  <li key={district}>
                    <button
                      type="button"
                      className="case-file__chip"
                      aria-pressed={answers.place === district}
                      onClick={() => {
                        trackCtaEvent(`case-file-place-${kind}`);
                        commit({ ...answers, place: district, skipped: unskip(answers.skipped, 1) });
                      }}
                    >
                      {district}
                    </button>
                  </li>
                ))}
              </ul>
              <button type="button" className="case-file__skip" onClick={() => skip(1)}>
                잘 모르겠어요
              </button>
            </div>
          </li>

          {/* 3. 사람·서류 */}
          <li className="case-file__q" data-open={current === 2 || undefined} data-done={settled[2] || undefined}>
            {questionHead(2, config.third.question, choice?.label ?? (skipped.has(2) ? "건너뜀" : null))}
            <div id={`${uid}-q2`} className="case-file__q-body" hidden={current !== 2}>
              <ul className="case-file__chips" aria-label={config.third.question}>
                {config.third.choices.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      className="case-file__chip case-file__chip--wide"
                      aria-pressed={answers.third === item.id}
                      onClick={() => {
                        trackCtaEvent(`case-file-third-${kind}`);
                        commit({ ...answers, third: item.id, skipped: unskip(answers.skipped, 2) });
                      }}
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
              {config.third.note ? <p className="case-file__q-note">{config.third.note}</p> : null}
              {kind === "inherit" && hasHeirTree ? (
                <a
                  href="#heir-tree"
                  className="case-file__tree-link"
                  onClick={() => trackCtaEvent("case-file-heir-tree")}
                >
                  가계도로 누가 상속인인지 그려 보기 ↓
                </a>
              ) : null}
              <button type="button" className="case-file__skip" onClick={() => skip(2)}>
                나중에 정할게요
              </button>
            </div>
          </li>
        </ol>
        {complete ? (
          <div className="case-file__done">
            <p className="case-file__done-title">정리가 끝났습니다</p>
            <p className="case-file__done-text">
              상담을 남기시면 이 정리표가 그대로 함께 전달되어 처음부터 다시 설명하지 않으셔도 됩니다. 답은 이 기기에만 저장되고, 같은
              업무의 다른 안내를 열어도 이어집니다.
            </p>
            {kind === "inherit" && hasHeirTree ? (
              <a href="#heir-tree" className="case-file__tree-link" onClick={() => trackCtaEvent("case-file-heir-tree")}>
                가계도로 누가 상속인인지 확인하기 ↓
              </a>
            ) : null}
          </div>
        ) : null}
        </div>

        <div className="case-file__paper" data-paper="tilt">
          <div className="case-file__paper-top" aria-hidden="true">
            <span>사건 정리표</span>
            <span>{today ? dotDate(today) : ""}</span>
          </div>

          <PaperField
            index={0}
            label="기한"
            filled={Boolean(lead)}
            skipped={skipped.has(0)}
            placeholder={`${config.date.label}을 넣으면 남은 날이 적힙니다`}
            inkKey={answers.date ?? ""}
          >
            {lead ? (
              <>
                <p className="case-file__dday" data-tone={lead.days < 0 ? "past" : lead.days <= 14 ? "soon" : "ok"}>
                  {(() => {
                    const p = ddayParts(lead.days);
                    return (
                      <>
                        {p.lead}
                        {p.num === "오늘" ? p.num : <CountUp value={p.num} />}
                        <small>{p.tail}</small>
                      </>
                    );
                  })()}
                </p>
                <ul className="case-file__dates">
                  {(answers.rows ?? []).map((row) => (
                    <li key={row.label} data-lead={row.label === lead.label || undefined}>
                      <span>{row.label}</span>
                      <strong>{dotDate(row.date)}</strong>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </PaperField>

          <PaperField
            index={1}
            label={config.place.label}
            filled={Boolean(place)}
            skipped={skipped.has(1)}
            placeholder="지역을 고르면 접수하는 곳이 적힙니다"
            inkKey={answers.place ?? ""}
          >
            {place ? (
              <div className="case-file__place">
                {photo ? (
                  // eslint-disable-next-line @next/next/no-img-element -- 빌드 때 만든 WebP 파생본을 그대로 쓴다
                  <img
                    className="case-file__place-photo"
                    src={photo.src}
                    srcSet={photo.srcSet}
                    sizes="7rem"
                    alt={`${photo.label} — 다옴법무사사무소가 직접 찍은 사진`}
                    width={640}
                    height={480}
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <span className="case-file__place-icon">
                    <BuildingIcon />
                  </span>
                )}
                <span className="case-file__place-text">
                  <strong>{place.name}</strong>
                  {place.address ? <span>{place.address}</span> : null}
                  <em>{place.note}</em>
                  {place.taxOffice && kind !== "lease" ? <em>취득세: {place.taxOffice}</em> : null}
                </span>
              </div>
            ) : null}
          </PaperField>

          <PaperField
            index={2}
            label={config.third.label}
            filled={Boolean(choice)}
            skipped={skipped.has(2)}
            placeholder="마지막 질문에 답하면 준비할 것이 적힙니다"
            inkKey={answers.third ?? ""}
          >
            {choice ? (
              <>
                <p className="case-file__headline">{choice.headline}</p>
                <ul className="case-file__lines">
                  {choice.lines.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </>
            ) : null}
          </PaperField>

          {complete ? (
            <span className="case-file__seal" aria-hidden="true">
              <span>정리</span>
              <span>완료</span>
            </span>
          ) : null}

          <div className="case-file__paper-foot">
            <InquiryStartButton
              className="case-file__cta"
              source="cta"
              note={note}
              presetSituationIds={[config.preset]}
            >
              {filledCount > 0 ? "이 정리표로 상담 남기기" : "정리 없이 바로 상담하기"}
            </InquiryStartButton>
            <p className="case-file__fine">
              법에 정해진 일반 기준으로 적은 참고 정리입니다. 실제 기한·서류는 사안마다 달라 상담에서 서류로 확인합니다.{" "}
              <Link href={config.calculator.href} className="case-file__fine-link">
                {config.calculator.label} →
              </Link>
            </p>
            {restored ? (
              <p className="case-file__restored">
                {saved ? "이 기기에 남은 지난 정리를 오늘 기준으로 다시 셌습니다." : "홈에서 넣으신 날짜로 채웠습니다."}{" "}
                <button
                  type="button"
                  className="case-file__forget"
                  onClick={() => {
                    clearCaseFileStore();
                    if (fromHome) clearSituationMemory();
                    setDraft({});
                    setOpenStep(0);
                  }}
                >
                  기록 지우기
                </button>
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
