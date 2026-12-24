"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { InquiryStartButton } from "@/components/consultation/InquiryStartButton";
import { DeadlineTimeline } from "@/components/tools/DeadlineTimeline";
import { trackCtaEvent } from "@/lib/admin-ops/track-client";
import type { InlineDeadlineConfig } from "@/lib/tools/page-tool-callout";
import type { ToolCalculatorResult } from "@/lib/tools/types";

type InlineDeadlineToolProps = {
  lead: string;
  href: string;
  cta: string;
  config: InlineDeadlineConfig;
  className?: string;
};

type Outcome = { date: string; result: ToolCalculatorResult };

/**
 * 본문 안 기한 계산 — '계산기 페이지로 가기' 한 줄 대신, 그 자리에서 날짜를 넣고 남은 기간 타임라인을 바로 본다.
 *
 * - 계산은 계산기 페이지와 같은 함수(runToolCalculator)·같은 입력 이름이라 결과가 똑같다.
 * - 계산 코드는 처음 계산할 때만 불러온다 — 이 상자가 있는 1,500여 쪽의 첫 로딩에는 들어가지 않는다.
 * - 계산기 페이지 링크는 그대로 남긴다(자세한 설명·주의사항은 그 페이지에 있다).
 */
export function InlineDeadlineTool({ lead, href, cta, config, className = "" }: InlineDeadlineToolProps) {
  const uid = useId();
  const inputId = `${uid}-date`;
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  async function calculate(date: string) {
    if (!date) {
      setError(`${config.label}을 골라 주세요.`);
      return;
    }
    setBusy(true);
    try {
      const { runToolCalculator } = await import("@/lib/tools/calculators");
      const input: Record<string, string> = { [config.field]: date };
      if (config.calculatorType === "inheritance-renunciation-deadline") input.situation = "general";
      const result = runToolCalculator(config.calculatorType, input);
      if (result.invalid) {
        setError(result.summary);
        setOutcome(null);
      } else {
        setError("");
        setOutcome({ date, result });
      }
    } catch {
      setError("계산을 불러오지 못했습니다. 아래 계산기 페이지에서 다시 해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`inline-deadline ${outcome ? "is-open" : ""} ${className}`.trim()}>
      <form
        className="inline-deadline__form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          trackCtaEvent("inline-deadline");
          void calculate(value);
        }}
      >
        <p className="inline-deadline__lead">{lead}</p>
        <div className="inline-deadline__row">
          <label htmlFor={inputId} className="inline-deadline__label">
            {config.label}
          </label>
          <input
            id={inputId}
            type="date"
            min="1900-01-01"
            max="9999-12-31"
            className="form-control inline-deadline__input"
            value={value}
            data-empty={value ? undefined : ""}
            onChange={(event) => {
              setValue(event.target.value);
              // 이미 결과를 본 뒤 날짜를 고치면 바로 다시 그린다
              if (outcome && event.target.value) void calculate(event.target.value);
            }}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${uid}-error` : undefined}
          />
          <button type="submit" className="inline-deadline__submit" disabled={busy} aria-busy={busy}>
            {busy ? "계산 중…" : "남은 기간 보기"}
          </button>
        </div>
        {error ? (
          <p id={`${uid}-error`} className="inline-deadline__error" role="alert">
            {error}
          </p>
        ) : null}
      </form>

      {outcome ? (
        <div className="inline-deadline__result" aria-live="polite">
          <p className="inline-deadline__summary">{outcome.result.summary}</p>
          <DeadlineTimeline
            items={outcome.result.timeline ?? []}
            toolTitle={config.toolTitle}
            baseDates={[outcome.date]}
          />
          <div className="inline-deadline__next">
            <InquiryStartButton
              source="cta"
              note={`본문 기한 계산 — ${config.label} ${outcome.date}`}
              className="inline-deadline__ask"
            >
              이 날짜로 상담 남기기
            </InquiryStartButton>
            <Link href={href} className="inline-deadline__more">
              {cta} 페이지에서 자세히 보기 →
            </Link>
          </div>
          <p className="inline-deadline__note">
            일반적인 기준으로 계산한 참고 일정입니다. 실제 기한은 사안에 따라 다를 수 있어 상담에서 서류로 확인해 드립니다.
          </p>
        </div>
      ) : (
        <Link href={href} className="inline-deadline__more inline-deadline__more--idle">
          {cta} 페이지로 가기 →
        </Link>
      )}
    </div>
  );
}
