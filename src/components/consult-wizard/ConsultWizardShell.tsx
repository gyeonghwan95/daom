"use client";

import { SealReceipt, SendPlane } from "@/components/consultation/InquiryMotion";
import { InquiryQueuedNote } from "@/components/quick-inquiry/InquiryQueuedNote";
import { InquiryFailureFallback } from "@/components/conversion/InquiryFailureFallback";
import { PostInquiryNextSteps } from "@/components/consultation/PostInquiryNextSteps";
import { PostInquiryPhoneCta } from "@/components/consultation/PostInquiryPhoneCta";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  isTurnstileConfigured,
  preloadTurnstile,
  TurnstileWidget,
} from "@/components/quick-inquiry/TurnstileWidget";
import {
  useBodyScrollLock,
  useDialogIds,
  useFocusTrap,
} from "@/components/quick-inquiry/useDialogA11y";
import { ConsultPageContext, ConsultTopic } from "@/components/consult-wizard/ConsultPageContext";
import { mySituationNote } from "@/lib/my-situation/memory";
import { useQuickInquiry } from "@/components/quick-inquiry/QuickInquiryProvider";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { CONTACT_INQUIRY_PATH } from "@/lib/consultation-inquiry";
import { trackConsultEvent } from "@/lib/consult-wizard/analytics";
import {
  CONSULT_SITUATION_GROUPS,
  CONSULT_SITUATIONS,
  CONTACT_PREF_OPTIONS,
  CONTACT_TIME_OPTIONS,
  getDocsForSituations,
  type ConsultSituationId,
} from "@/lib/consult-wizard/catalog";
import { getConsultEmpathy } from "@/lib/consultation-empathy";
import { consultWizardCopy as copy } from "@/lib/consult-wizard/copy";
import {
  activePageLines,
  activeTopic,
  buildConsultCarry,
  buildConsultMessage,
  buildConsultSummaryLines,
  type ConsultWizardDraft,
} from "@/lib/consult-wizard/message";
import {
  clearConsultDraft,
  createEmptyDraft,
  loadConsultDraft,
  migrateWizardStep,
  saveConsultDraft,
  writeInquiryCarry,
} from "@/lib/consult-wizard/storage";
import {
  clientParseContact,
  submitQuickInquiry,
} from "@/lib/quick-inquiry/client";
import { HONEYPOT_FIELD } from "@/lib/quick-inquiry/shared";
import { PrivacyConsentLabel } from "@/components/legal/PrivacyConsentLabel";

type Phase = "form" | "success" | "review";

/** 상황(+선택 서류) → 연락처에서 바로 신청. 신청 후 '다시 확인하기'로 요약을 본다. */
const LAST_STEP = 2;
/** 신청을 눌렀는데 보안 확인 토큰이 아직 없으면 오류 대신 잠시 기다린다 */
const TOKEN_WAIT_MS = 8000;

function toggleId<T extends string>(list: T[], id: T): T[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}

function pathOf(url: string): string {
  try {
    return new URL(url, window.location.origin).pathname;
  } catch {
    return "";
  }
}

/** 이 글의 상황과 같은 묶음에서 함께 고르기 쉬운 것까지 먼저 보인다 */
const NEAR_LIMIT = 4;

function nearSituations(preset: ConsultSituationId[]): ConsultSituationId[] {
  const near = new Set(preset);
  for (const group of CONSULT_SITUATION_GROUPS) {
    if (!group.ids.some((id) => preset.includes(id)) || preset.includes("unknown-work")) continue;
    for (const id of group.ids) if (near.size < NEAR_LIMIT) near.add(id);
  }
  return [...near];
}

function stepTitle(step: number, phase: Phase): string {
  if (phase === "success") return copy.successTitle;
  if (phase === "review") return copy.step4Title;
  if (step === 1) return copy.step1Title;
  return copy.step2Title;
}

function stepDesc(step: number, phase: Phase): string | null {
  if (phase !== "form") return null;
  if (step === 1) return copy.step1Hint;
  return copy.step2Privacy;
}

export function ConsultWizardShell() {
  const {
    open,
    closeInquiry,
    pageTitle,
    pageUrl,
    source,
    presetSituationIds,
    note: presetNote,
    checklist: presetChecklist,
    highlights: presetHighlights,
    topic,
    mySituation,
  } = useQuickInquiry();
  const reducedMotion = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  const ids = useDialogIds("consult-wizard");
  const [queued, setQueued] = useState(false);
  const [sentAt, setSentAt] = useState<number | undefined>(undefined);
  const [phase, setPhase] = useState<Phase>("form");
  const [draft, setDraft] = useState<ConsultWizardDraft>(() =>
    createEmptyDraft(),
  );
  const contactField =
    copy.contactByPreference[draft.contactPreference] ?? copy.contactByPreference.any;
  const contactIsEmail = draft.contactPreference === "email";
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [token, setToken] = useState("");
  const tokenRef = useRef("");
  const [honeypot, setHoneypot] = useState("");
  const [resetSignal, setResetSignal] = useState(0);
  const resetKey = open
    ? `${pageTitle}\0${pageUrl}\0${presetSituationIds.join("\0")}\0${presetNote}\0${presetChecklist}\0${presetHighlights.join("\0")}\0${topic}\0${mySituation.selected.join(",")}`
    : "";
  const [appliedResetKey, setAppliedResetKey] = useState("");

  if (open && resetKey !== appliedResetKey) {
    const saved = loadConsultDraft();
    // 같은 글에서 닫았다가 다시 열면 그때 더 고른 상황도 그대로 둔다
    const kept = saved && pathOf(saved.pageUrl) === pathOf(pageUrl) ? saved.situationIds.filter((id) => id !== "unknown-work") : [];
    setAppliedResetKey(resetKey);
    setDraft(
      createEmptyDraft({
        ...(saved ?? {}),
        pageTitle,
        pageUrl,
        situationIds: [...new Set([...presetSituationIds, ...kept])],
        // 버튼이 넘기는 note는 유입 위치 메타데이터 — 고객이 쓴 메모를 미리 채우거나 덮어쓰지 않는다
        situationNote: saved?.situationNote || "",
        entryNote: presetNote || "",
        checklistNote: presetChecklist || "",
        topic,
        topicOn: Boolean(topic),
        pageLines: presetHighlights.map((text) => ({ text, on: true })),
        mySituationIds: mySituation.selected,
        mySituationNote: mySituationNote(mySituation.selected),
        step:
          // 이 글에서 담긴 내용을 고객이 보고 더 고르거나 뺄 수 있게 첫 단계부터 연다
          topic || presetSituationIds.length || presetNote || presetChecklist || mySituation.selected.length
            ? 1
            : migrateWizardStep(saved?.step),
      }),
    );
    setPhase("form");
    setErrors({});
    setFormError("");
    setToken("");
    setHoneypot("");
    setResetSignal((n) => n + 1);
  } else if (!open && appliedResetKey !== "") {
    setAppliedResetKey("");
  }

  useFocusTrap(open, panelRef);
  useBodyScrollLock(open);

  useEffect(() => {
    if (open) preloadTurnstile();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    document.body.classList.add("quick-inquiry-open");
    return () => document.body.classList.remove("quick-inquiry-open");
  }, [open]);

  useEffect(() => {
    if (!open || !panelRef.current) return;
    const panel = panelRef.current;
    const sync = () => {
      const viewport = window.visualViewport;
      if (!viewport) {
        panel.style.setProperty("--qi-keyboard-inset", "0px");
        return;
      }
      const inset = Math.max(
        0,
        window.innerHeight - viewport.height - viewport.offsetTop,
      );
      panel.style.setProperty("--qi-keyboard-inset", `${Math.round(inset)}px`);
    };
    sync();
    window.visualViewport?.addEventListener("resize", sync);
    window.visualViewport?.addEventListener("scroll", sync);
    window.addEventListener("resize", sync);
    return () => {
      window.visualViewport?.removeEventListener("resize", sync);
      window.visualViewport?.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
      panel.style.removeProperty("--qi-keyboard-inset");
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeInquiry();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, closeInquiry]);

  useEffect(() => {
    if (!open || phase !== "form") return;
    saveConsultDraft(draft);
  }, [draft, open, phase]);

  useEffect(() => {
    if (!open || !appliedResetKey || phase !== "form") return;
    trackConsultEvent({
      event: "consult_step",
      step: draft.step,
      source: source ?? "other",
      pagePath: (() => {
        try {
          return new URL(pageUrl).pathname;
        } catch {
          return "";
        }
      })(),
      situationIds: draft.situationIds,
    });
  }, [appliedResetKey, draft.step, open, phase, pageUrl, source, draft.situationIds]);

  const docs = useMemo(
    () => getDocsForSituations(draft.situationIds),
    [draft.situationIds],
  );
  const empathyExample = getConsultEmpathy(
    (() => {
      try {
        return new URL(pageUrl).pathname;
      } catch {
        return "";
      }
    })(),
  ).example;

  const summary = useMemo(() => buildConsultSummaryLines(draft), [draft]);

  const update = (patch: Partial<ConsultWizardDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const handleTurnstileError = useCallback(() => {
    setErrors((prev) => ({
      ...prev,
      turnstile: "보안 확인을 불러오지 못했습니다.",
    }));
  }, []);

  const handleTurnstileToken = useCallback((nextToken: string) => {
    tokenRef.current = nextToken;
    setToken(nextToken);
    if (!nextToken) return;
    setErrors((prev) => {
      if (!prev.turnstile) return prev;
      const rest = { ...prev };
      delete rest.turnstile;
      return rest;
    });
    setFormError("");
  }, []);

  const validateStep = (step: number): boolean => {
    const nextErrors: Record<string, string> = {};
    // 성함은 선택 — 연락처와 동의만 있으면 신청된다(메시지에는 '미기재'로 남는다)
    if (step === LAST_STEP) {
      if (!clientParseContact(draft.contact)) {
        nextErrors.contact = "전화번호 또는 이메일을 확인해 주세요.";
      }
      if (!draft.consent) {
        nextErrors.consent = "개인정보 수집·이용에 동의해 주세요.";
      }
    }
    setErrors(nextErrors);
    const firstInvalidId = nextErrors.contact
      ? ids.contactId
      : nextErrors.consent
        ? ids.consentId
        : null;
    if (firstInvalidId) {
      // 오류 문구만 읽히고 초점이 닫기 버튼에 남지 않도록, 고칠 칸으로 옮긴다(렌더 뒤).
      requestAnimationFrame(() => document.getElementById(firstInvalidId)?.focus());
    }
    return Object.keys(nextErrors).length === 0;
  };

  const goNext = () => {
    // 보신 글이 담겨 있으면 무엇을 묻는지 이미 알 수 있으므로 '업무명을 모르겠어요'를 대신 넣지 않는다
    if (draft.step === 1 && draft.situationIds.length === 0 && !activeTopic(draft)) {
      update({ situationIds: ["unknown-work"], step: 2 });
      return;
    }
    if (!validateStep(draft.step)) return;
    if (draft.step < LAST_STEP) update({ step: (draft.step + 1) as 1 | 2 });
  };

  const goBack = () => {
    if (phase === "review") {
      setPhase("success");
      return;
    }
    if (draft.step > 1) update({ step: (draft.step - 1) as 1 | 2 | 3 | 4 });
  };

  const onSubmit = async () => {
    if (submitting) return;

    if (!validateStep(LAST_STEP)) {
      update({ step: LAST_STEP });
      return;
    }

    setSubmitting(true);
    setErrors({});
    setFormError("");

    // 보안 확인이 아직 진행 중이면 바로 오류를 내지 않고 끝날 때까지 잠시 기다린다
    if (isTurnstileConfigured() && !tokenRef.current) {
      const deadline = Date.now() + TOKEN_WAIT_MS;
      while (!tokenRef.current && Date.now() < deadline) {
        await new Promise((r) => setTimeout(r, 200));
      }
      if (!tokenRef.current) {
        setSubmitting(false);
        setErrors((e) => ({
          ...e,
          turnstile: "보안 확인을 완료해 주세요.",
        }));
        setFormError(
          "보안 확인이 완료되지 않았습니다. 아래 보안 확인을 마친 뒤 다시 눌러 주세요.",
        );
        return;
      }
    }

    try {
      const message = buildConsultMessage(draft);
      const result = await submitQuickInquiry({
        message,
        contact: draft.contact.trim(),
        consent: draft.consent,
        turnstileToken: token,
        website: honeypot,
        pageTitle: draft.pageTitle || pageTitle,
        pageUrl: draft.pageUrl || pageUrl,
        analyticsMeta: {
          kind: "wizard",
          field: draft.situationIds.slice(0, 4).join(",").slice(0, 80),
        },
        qualifyText: draft.situationNote,
        hasDocuments: draft.documentIds.some((id) => id !== "none-ready"),
      });

      if (!result.ok) {
        if (result.field === "turnstile") {
          setErrors({ turnstile: result.message });
          setFormError(
            "보안 확인이 만료되었거나 실패했습니다. 다시 확인해 주세요.",
          );
          update({ step: LAST_STEP });
        } else if (result.field === "contact") {
          setErrors({ contact: result.message });
          setFormError("연락처를 다시 확인해 주세요.");
          update({ step: LAST_STEP });
        } else if (result.field === "consent") {
          setErrors({ consent: result.message });
          setFormError("개인정보 수집·이용 동의가 필요합니다.");
          update({ step: LAST_STEP });
        } else {
          setFormError(result.message);
        }
        setResetSignal((n) => n + 1);
        tokenRef.current = "";
        setToken("");
        return;
      }

      clearConsultDraft();
      setQueued(Boolean(result.queued));
      setSentAt(Date.now());
      setPhase("success");
      trackConsultEvent({
        event: "consult_complete",
        source: source ?? "other",
        pagePath: (() => {
          try {
            return new URL(pageUrl).pathname;
          } catch {
            return "";
          }
        })(),
        situationIds: draft.situationIds,
      });
    } catch {
      setFormError(
        "네트워크 연결을 확인해 주세요. 작성하신 내용은 그대로 유지됩니다.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  const near = nearSituations(presetSituationIds);
  const pickedElsewhere = draft.situationIds.filter((id) => !near.includes(id)).length;
  const carriedCount = activePageLines(draft).length;
  const carriedParts = [
    activeTopic(draft) ? "보신 글 제목" : "",
    carriedCount ? `핵심 문장 ${carriedCount}개` : "",
    draft.situationIds.length + (draft.mySituationIds?.length ?? 0)
      ? `고른 상황 ${draft.situationIds.length + (draft.mySituationIds?.length ?? 0)}개`
      : "",
    draft.checklistNote ? "서류 체크" : "",
    draft.situationNote.trim() ? "메모" : "",
  ].filter(Boolean);
  const renderSituation = (id: ConsultSituationId) => {
    const item = CONSULT_SITUATIONS.find((s) => s.id === id);
    if (!item) return null;
    const selected = draft.situationIds.includes(item.id);
    const recommended = presetSituationIds.includes(item.id);
    return (
      <button
        key={item.id}
        type="button"
        className={`consult-wizard__option${selected ? " is-selected" : ""}${recommended ? " is-recommended" : ""}`}
        aria-pressed={selected}
        onClick={() => update({ situationIds: toggleId(draft.situationIds, item.id) })}
      >
        <span className={`consult-wizard__tick${selected ? " is-on" : ""}`} aria-hidden />
        <span className="consult-wizard__option-text">
          <span className="consult-wizard__option-label">{item.label}</span>
          {recommended && topic ? <span className="consult-wizard__option-rec">보신 글의 상황</span> : null}
        </span>
      </button>
    );
  };
  const situationGroups = CONSULT_SITUATION_GROUPS.map((group) => {
    const groupIds = group.ids.filter((id) => !near.includes(id));
    return groupIds.length ? (
      <div key={group.title} className="consult-wizard__group">
        <p className="consult-wizard__group-label">{group.title}</p>
        {groupIds.map(renderSituation)}
      </div>
    ) : null;
  });

  const progress = phase === "form" ? draft.step : LAST_STEP;
  const desc = stepDesc(draft.step, phase);
  const barPct =
    phase === "success" || phase === "review"
      ? 100
      : Math.round((draft.step / LAST_STEP) * 100);

  return (
    <div className="quick-inquiry-overlay consult-wizard" role="presentation">
      <button
        type="button"
        className="quick-inquiry-overlay__backdrop"
        aria-label="상담 창 닫기"
        onClick={() => {
          trackConsultEvent({
            event: "consult_abandon",
            step: draft.step,
            source: source ?? "other",
            situationIds: draft.situationIds,
          });
          closeInquiry();
        }}
      />
      <div
        ref={panelRef}
        className={`quick-inquiry-panel consult-wizard__panel${reducedMotion ? " quick-inquiry-panel--reduced" : ""}${phase === "success" || phase === "review" ? " quick-inquiry-panel--success" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={ids.titleId}
        aria-describedby={desc ? ids.descId : undefined}
      >
        <div className="quick-inquiry-panel__handle" aria-hidden>
          <span className="quick-inquiry-panel__handle-bar" />
        </div>

        <header className="consult-wizard__chrome">
          <button
            type="button"
            className="quick-inquiry-panel__close"
            onClick={closeInquiry}
            aria-label="닫기"
          >
            <span aria-hidden>×</span>
          </button>

          <div className="consult-wizard__meta">
            <p className="consult-wizard__brand">{copy.title}</p>
            <p className="consult-wizard__step-label" aria-live="polite">
              {phase === "form" ? `단계 ${progress} / ${LAST_STEP}` : "완료"}
            </p>
          </div>

          <div
            className="consult-wizard__progress-bar"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={1}
            aria-valuemax={LAST_STEP}
            aria-label="상담 진행 단계"
          >
            <span style={{ width: `${barPct}%` }} />
          </div>

          <h2 id={ids.titleId} className="consult-wizard__title">
            {stepTitle(draft.step, phase)}
          </h2>
          {desc ? (
            <p id={ids.descId} className="consult-wizard__desc">
              {desc}
            </p>
          ) : null}
        </header>

        <div className="consult-wizard__body">
          {phase === "success" ? (
            <div className="consult-wizard__success" role="status">
              <SealReceipt className="consult-wizard__receipt" queued={queued} sentAt={sentAt} />
              {queued ? <InquiryQueuedNote className="consult-wizard__success-text" /> : null}
              <PostInquiryNextSteps />
              <p className="consult-wizard__success-text consult-wizard__success-hint">
                {copy.kakaoPhotoHint}
              </p>
              <div className="consult-wizard__success-actions">
                <PostInquiryPhoneCta
                  buttonClassName="btn-primary min-h-11 justify-center"
                  hintClassName="consult-wizard__success-text consult-wizard__success-hint"
                />
                <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-[0.9rem]">
                  <button
                    type="button"
                    className="font-medium text-navy underline decoration-navy/25 underline-offset-4"
                    onClick={() => setPhase("review")}
                  >
                    {copy.reviewAgain}
                  </button>
                  <Link
                    href="/"
                    className="font-medium text-navy underline decoration-navy/25 underline-offset-4"
                  >
                    {copy.goHome}
                  </Link>
                </div>
              </div>
            </div>
          ) : null}

          {phase === "review" ? (
            <dl className="consult-wizard__summary">
              {summary.map((row) => (
                <div key={row.label} className="consult-wizard__summary-row">
                  <dt>{row.label}</dt>
                  <dd>{row.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}

          {phase === "form" && draft.step === 1 ? (
            <div className="consult-wizard__step">
              <ConsultTopic draft={draft} onChange={update} />
              {/* 고를 상황이 정해진 글은 그 상황을 먼저, 여러 업무를 다루는 글은 담아 온 내용을 먼저 보인다 */}
              {near.length ? null : <ConsultPageContext draft={draft} situationOptions={mySituation.options} onChange={update} />}
              <div className="consult-wizard__options" role="group" aria-label={copy.step1Title}>
                {near.length ? (
                  <>
                    <div className="consult-wizard__group">
                      <p className="consult-wizard__group-label">{topic ? "이 글과 이어지는 상황" : "고르신 상황과 가까운 항목"}</p>
                      {near.map(renderSituation)}
                    </div>
                    <details className="consult-wizard__more">
                      <summary>
                        다른 상황도 고르기
                        {pickedElsewhere ? <span className="consult-wizard__more-count">{pickedElsewhere}개 고름</span> : null}
                      </summary>
                      <div className="consult-wizard__options">{situationGroups}</div>
                    </details>
                  </>
                ) : (
                  situationGroups
                )}
              </div>
              {near.length ? <ConsultPageContext draft={draft} situationOptions={mySituation.options} onChange={update} /> : null}
              {errors.situations ? (
                <p className="quick-inquiry__error" role="alert">
                  {errors.situations}
                </p>
              ) : null}
              <label className="consult-wizard__field consult-wizard__field--note" htmlFor={ids.messageId}>
                <span className="consult-wizard__field-label">
                  {copy.step1NoteLabel}
                </span>
                <textarea
                  id={ids.messageId}
                  className="quick-inquiry__textarea"
                  rows={3}
                  value={draft.situationNote}
                  onChange={(e) => update({ situationNote: e.target.value })}
                  placeholder={empathyExample || copy.step1NotePlaceholder}
                  maxLength={400}
                />
                <span className="consult-wizard__field-hint">
                  {copy.step1NoteHint}
                </span>
              </label>
              <details className="consult-wizard__docs">
                <summary>{copy.step1DocsSummary}</summary>
                <div
                  className="consult-wizard__options"
                  role="group"
                  aria-label={copy.step1DocsSummary}
                >
                  {docs.map((doc) => {
                    const selected = draft.documentIds.includes(doc.id);
                    const isNone = doc.id === "none-ready";
                    return (
                      <button
                        key={doc.id}
                        type="button"
                        className={`consult-wizard__option${selected ? " is-selected" : ""}${isNone ? " is-none" : ""}`}
                        aria-pressed={selected}
                        onClick={() => {
                          if (isNone) {
                            update({
                              documentIds: selected ? [] : ["none-ready"],
                            });
                            return;
                          }
                          const withoutNone = draft.documentIds.filter(
                            (id) => id !== "none-ready",
                          );
                          update({
                            documentIds: toggleId(withoutNone, doc.id),
                          });
                        }}
                      >
                        <span
                          className={`consult-wizard__tick${selected ? " is-on" : ""}`}
                          aria-hidden
                        />
                        <span className="consult-wizard__option-text">
                          <span className="consult-wizard__option-label">
                            {doc.label}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </details>
            </div>
          ) : null}

          {phase === "form" && draft.step === 2 ? (
            <div className="consult-wizard__step">
              {carriedParts.length ? (
                <p className="consult-context__recap">
                  <span>
                    함께 전달되는 내용: <strong>{carriedParts.join(" · ")}</strong>
                  </span>
                  <button type="button" className="consult-context__edit" onClick={goBack} disabled={submitting}>
                    고치기
                  </button>
                </p>
              ) : null}
              <p className="quick-inquiry__caution" id={ids.cautionId}>
                {copy.step3Caution}
              </p>

              <fieldset className="consult-wizard__fieldset">
                <legend>{copy.timeLabel}</legend>
                <div className="consult-wizard__chips" role="group">
                  {CONTACT_TIME_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`consult-wizard__chip${draft.contactTime === opt.id ? " is-selected" : ""}`}
                      aria-pressed={draft.contactTime === opt.id}
                      onClick={() => update({ contactTime: opt.id })}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-navy/70">{copy.timeNotice}</p>
              </fieldset>

              <label
                className="consult-wizard__field"
                htmlFor={`${ids.contactId}-name`}
              >
                <span className="consult-wizard__field-label">
                  {copy.nameLabel}
                </span>
                <input
                  id={`${ids.contactId}-name`}
                  className="quick-inquiry__input"
                  value={draft.name}
                  onChange={(e) => update({ name: e.target.value })}
                  autoComplete="name"
                  placeholder={copy.namePlaceholder}
                  disabled={submitting}
                />
              </label>

              {/* 연락 방법을 먼저 고르면 아래 칸의 이름·키보드(숫자/이메일)가 그에 맞게 바뀐다 */}
              <fieldset className="consult-wizard__fieldset">
                <legend>{copy.prefLabel}</legend>
                <div className="consult-wizard__chips" role="group">
                  {CONTACT_PREF_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`consult-wizard__chip${draft.contactPreference === opt.id ? " is-selected" : ""}`}
                      aria-pressed={draft.contactPreference === opt.id}
                      onClick={() => update({ contactPreference: opt.id })}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </fieldset>

              <label className="consult-wizard__field" htmlFor={ids.contactId}>
                <span className="consult-wizard__field-label">
                  {contactField.label}
                </span>
                <input
                  id={ids.contactId}
                  className="quick-inquiry__input"
                  value={draft.contact}
                  onChange={(e) => update({ contact: e.target.value })}
                  inputMode={contactIsEmail ? "email" : "tel"}
                  autoComplete={contactIsEmail ? "email" : "tel"}
                  placeholder={contactField.placeholder}
                  aria-invalid={errors.contact ? true : undefined}
                  aria-describedby={
                    errors.contact
                      ? `${ids.contactId}-hint ${ids.contactId}-error`
                      : `${ids.contactId}-hint`
                  }
                  disabled={submitting}
                />
                <span
                  id={`${ids.contactId}-hint`}
                  className="consult-wizard__field-hint"
                >
                  {contactField.hint}
                </span>
                {errors.contact ? (
                  <span
                    id={`${ids.contactId}-error`}
                    className="quick-inquiry__error"
                    role="alert"
                  >
                    {errors.contact}
                  </span>
                ) : null}
              </label>

              <label className="consult-wizard__consent" htmlFor={ids.consentId}>
                <input
                  id={ids.consentId}
                  type="checkbox"
                  className="quick-inquiry__checkbox"
                  checked={draft.consent}
                  onChange={(e) => update({ consent: e.target.checked })}
                  aria-invalid={errors.consent ? true : undefined}
                  disabled={submitting}
                />
                <span>
                  <PrivacyConsentLabel suffix="(필수)" />
                </span>
              </label>
              {errors.consent ? (
                <p className="quick-inquiry__error" role="alert">
                  {errors.consent}
                </p>
              ) : null}
              {/* 개인정보처리방침 5항과 같은 내용 — 보내기 직전에 "어디에 남는지"를 한 줄로 */}
              <p className="consult-wizard__privacy-note">
                <svg viewBox="0 0 16 16" aria-hidden>
                  <rect x="3.5" y="7" width="9" height="7" rx="1.5" />
                  <path d="M5.5 7V5.2a2.5 2.5 0 0 1 5 0V7" />
                </svg>
                <span>
                  신청 내용은 사이트에 쌓아 두지 않고 사무소 메일·메신저로 바로 전달됩니다. 전달이 실패한 경우에만 암호화해 최대 30일 보관한 뒤
                  자동 삭제합니다.
                </span>
              </p>

              <div className="quick-inquiry__hp" aria-hidden="true">
                <label htmlFor={`${ids.messageId}-hp`}>회사 웹사이트</label>
                <input
                  id={`${ids.messageId}-hp`}
                  name={HONEYPOT_FIELD}
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              <TurnstileWidget
                onToken={handleTurnstileToken}
                onError={handleTurnstileError}
                resetSignal={resetSignal}
              />
              {errors.turnstile ? (
                <p className="quick-inquiry__error" role="alert">
                  {errors.turnstile}
                </p>
              ) : null}
            </div>
          ) : null}

        </div>

        {phase === "form" ? (
          <div className="consult-wizard__footer-wrap">
            {formError ? (
              <div
                className="consult-wizard__submit-alert"
                role="alert"
                aria-live="assertive"
              >
                <span className="consult-wizard__submit-alert-icon" aria-hidden>
                  !
                </span>
                <div>
                  <p className="consult-wizard__submit-alert-title">
                    상담 신청을 완료하지 못했습니다
                  </p>
                  <p className="consult-wizard__submit-alert-text">{formError}</p>
                </div>
              </div>
            ) : null}
            {formError || errors.turnstile ? <InquiryFailureFallback className="mt-3" /> : null}

            {submitting ? (
              <div
                className="consult-wizard__sending"
                role="status"
                aria-live="polite"
              >
                <span className="consult-wizard__spinner" aria-hidden />
                <span>상담 내용을 안전하게 전송하고 있습니다</span>
              </div>
            ) : null}

            <footer className="consult-wizard__footer">
              {draft.step > 1 ? (
                <button
                  type="button"
                  className="btn-secondary min-h-11 consult-wizard__footer-back"
                  onClick={goBack}
                  disabled={submitting}
                >
                  {copy.back}
                </button>
              ) : (
                <Link
                  href={CONTACT_INQUIRY_PATH}
                  className="btn-secondary min-h-11 consult-wizard__footer-back"
                  onClick={() => {
                    if (carriedParts.length) writeInquiryCarry(buildConsultCarry(draft));
                    closeInquiry();
                  }}
                >
                  {copy.detailForm}
                </Link>
              )}
              {draft.step < LAST_STEP ? (
                <button
                  type="button"
                  className="btn-primary min-h-11 consult-wizard__footer-next"
                  onClick={goNext}
                  disabled={submitting}
                >
                  {copy.next}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-primary min-h-11 consult-wizard__footer-next"
                  onClick={onSubmit}
                  disabled={submitting}
                  aria-busy={submitting}
                >
                  {submitting ? (
                    <>
                      <SendPlane />
                      {copy.submitting}
                    </>
                  ) : (
                    copy.submit
                  )}
                </button>
              )}
            </footer>
          </div>
        ) : null}

        {phase === "review" ? (
          <footer className="consult-wizard__footer">
            <button
              type="button"
              className="btn-secondary min-h-11 consult-wizard__footer-next"
              onClick={() => setPhase("success")}
            >
              {copy.back}
            </button>
          </footer>
        ) : null}
      </div>
    </div>
  );
}
