"use client";

import { useEffect, useState } from "react";
import { ReadabilityCTA } from "@/components/readability/ReadabilityCTA";
import { NaverPlaceReviewLink } from "@/components/reviews/NaverPlaceReviewLink";
import { pickCostReviewQuote, REVIEW_TOTAL } from "@/lib/naver-place-reviews/static-quotes";
import { trackToolUsed } from "@/lib/admin-ops/track-client";
import { runToolCalculator } from "@/lib/tools/calculators";
import {
  COST_ESTIMATOR_SPECS,
  type CostEstimatorKind,
} from "@/lib/tools/cost-estimators";
import type { ToolCalculatorInput, ToolCalculatorResult } from "@/lib/tools/types";
import { ToolCalculatorForm } from "./ToolCalculatorForm";

const costReview = pickCostReviewQuote();

type CostEstimatorProps = {
  kinds: CostEstimatorKind[];
  pageSlug: string;
};

/**
 * 비용 안내 페이지 안의 공과금 계산 + 견적 요청.
 * 세금·법원 실비는 바로 계산하고, 결과를 담아 보수 포함 총액을 요청하도록 이어 준다.
 */
export function CostEstimator({ kinds, pageSlug }: CostEstimatorProps) {
  const [active, setActive] = useState<CostEstimatorKind>(kinds[0]);
  const [inputs, setInputs] = useState<Partial<Record<CostEstimatorKind, ToolCalculatorInput>>>({});
  const [result, setResult] = useState<ToolCalculatorResult | null>(null);
  const [error, setError] = useState("");
  const spec = COST_ESTIMATOR_SPECS[active];
  const input = inputs[active] ?? {};

  const [shareNote, setShareNote] = useState("");

  // 가족에게 보낸 링크(#calc=종류&입력값)로 들어오면 같은 계산을 바로 보여 준다.
  // 해시는 서버로 가지 않아 새 URL이 생기지 않는다.
  useEffect(() => {
    const shared = parseSharedHash(window.location.hash, kinds);
    if (!shared) return;
    const next = runToolCalculator(shared.kind, shared.input);
    if (next.invalid) return;
    /* eslint-disable react-hooks/set-state-in-effect -- 주소의 해시는 첫 렌더 뒤에만 읽을 수 있다 */
    setActive(shared.kind);
    setInputs((prev) => ({ ...prev, [shared.kind]: shared.input }));
    setResult(next);
    /* eslint-enable react-hooks/set-state-in-effect */
    document.getElementById("cost-estimator")?.scrollIntoView({ block: "start" });
  }, [kinds]);

  async function handleShare() {
    if (!result) return;
    const url = `${window.location.origin}${window.location.pathname}${buildSharedHash(active, input)}`;
    const text = `[${spec.label} 비용 계산] ${result.summary}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${spec.label} 비용 계산`, text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text}
${url}`);
      setShareNote("계산 결과와 링크를 복사했습니다. 카카오톡이나 문자에 붙여 넣어 보내세요.");
    } catch {
      // 공유 창을 닫은 경우 — 따로 알리지 않는다
    }
    trackToolUsed(`cost-estimator-share:${active}`);
  }

  function switchTo(kind: CostEstimatorKind) {
    setActive(kind);
    setResult(null);
    setError("");
  }

  function handleCalculate() {
    const next = runToolCalculator(active, input);
    if (next.invalid) {
      setError(next.summary);
      return;
    }
    setError("");
    setResult(next);
    trackToolUsed(`cost-estimator:${active}`);
  }

  // 결과 문장의 '약 ○○원'을 크게 보여 준다
  const total = result ? /약 ([\d,]+원)/.exec(result.summary)?.[1] : undefined;
  const note = result ? `[${spec.label} 비용 계산] ${result.summary}` : undefined;

  return (
    <section
      id="cost-estimator"
      className="readability-section section-anchor scroll-mt-[calc(var(--header-height)+1rem)]"
      aria-labelledby="cost-estimator-title"
    >
      <h2 id="cost-estimator-title" className="section-heading">
        내 경우 비용 바로 계산하기
      </h2>
      <div className="readability-section__body mt-5 space-y-4 md:mt-6">
        <p className="text-sm leading-relaxed text-navy/75 md:text-base">
          세금과 법원·등기소에 내는 돈은 법으로 정해져 있어 미리 계산할 수 있습니다. 법무사 보수는
          사건 내용을 보고 정하므로, 계산한 결과를 보내 주시면 보수를 더한 총액으로 답해 드립니다.
        </p>

        {kinds.length > 1 ? (
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="계산할 업무">
            {kinds.map((kind) => (
              <button
                key={kind}
                type="button"
                role="tab"
                aria-selected={kind === active}
                aria-controls="cost-estimator-panel"
                onClick={() => switchTo(kind)}
                className={`interactive-surface rounded-full border px-4 py-2 text-sm font-semibold ${
                  kind === active
                    ? "border-navy bg-navy text-white"
                    : "border-navy/15 bg-white text-navy hover:bg-beige/50"
                }`}
              >
                {COST_ESTIMATOR_SPECS[kind].label}
              </button>
            ))}
          </div>
        ) : null}

        <div
          id="cost-estimator-panel"
          role={kinds.length > 1 ? "tabpanel" : undefined}
          className="rounded-2xl border border-navy/10 bg-gradient-to-br from-white via-cream/20 to-beige/30 p-5 sm:p-6"
        >
          {result ? (
            <div className="space-y-4" aria-live="polite">
              <div className="rounded-xl bg-navy px-5 py-4 text-white">
                <p className="text-sm text-white/80">{spec.label} 때 내는 세금·수수료(보수 제외)</p>
                <p className="mt-1 text-2xl font-bold tracking-tight md:text-3xl">약 {total}</p>
              </div>
              <p className="text-sm leading-relaxed text-navy/80 md:text-base">{result.summary}</p>
              <ul className="space-y-2">
                {result.details.map((line) => (
                  <li
                    key={line}
                    className="rounded-xl border border-beige-dark bg-white px-4 py-3 text-sm leading-relaxed text-navy/80"
                  >
                    {line}
                  </li>
                ))}
              </ul>
              <div>
                <p className="text-sm font-semibold text-navy">진행 전에 확인할 것</p>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-navy/75">
                  {result.actions.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleShare}
                  className="interactive-surface rounded-lg border border-navy/15 bg-white px-4 py-2 text-sm font-semibold text-navy hover:bg-beige/50"
                >
                  가족에게 결과 보내기
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setResult(null);
                    setShareNote("");
                  }}
                  className="interactive-surface rounded-lg border border-navy/15 bg-white px-4 py-2 text-sm font-semibold text-navy hover:bg-beige/50"
                >
                  다시 계산하기
                </button>
              </div>
              {shareNote ? (
                <p role="status" className="text-sm text-navy/70">
                  {shareNote}
                </p>
              ) : null}
            </div>
          ) : (
            <>
              <p className="mb-4 text-sm leading-relaxed text-navy/70">{spec.lead}</p>
              {error ? (
                <p
                  role="alert"
                  className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-900"
                >
                  {error}
                </p>
              ) : null}
              <ToolCalculatorForm
                calculatorType={active}
                input={input}
                onChange={(next) => setInputs((prev) => ({ ...prev, [active]: next }))}
                onSubmit={handleCalculate}
              />
            </>
          )}
          <p className="mt-4 text-xs leading-relaxed text-navy/55">
            참고용 계산입니다. 감면·중과 요건, 지역, 서류에 따라 실제 신고 금액은 달라질 수 있습니다.
          </p>
        </div>

        {result && costReview ? (
          <NaverPlaceReviewLink
            placement="trust_review"
            className="block rounded-xl border border-beige-dark bg-cream/40 px-5 py-4 text-sm leading-relaxed text-navy/80 hover:bg-cream/70"
          >
            <span className="block">“{costReview}”</span>
            <span className="mt-1.5 block text-xs font-semibold text-navy/60">
              네이버 플레이스 방문자 후기{REVIEW_TOTAL > 0 ? ` ${REVIEW_TOTAL}건 보기` : " 보기"} →
            </span>
          </NaverPlaceReviewLink>
        ) : null}

        {result ? (
          <ReadabilityCTA
            title="보수까지 더한 총액이 궁금하시면"
            description={`방금 계산한 내용이 문의에 담겨 전달됩니다. ${spec.feeBasis} 안윤정 법무사가 직접 보고 평일 2시간 안에 연락드립니다.`}
            buttonLabel="이 계산으로 견적 받기"
            inquiryField={spec.inquiryField}
            fromPage={pageSlug}
            intent={note}
            showAboutLawyer={false}
          />
        ) : null}
      </div>
    </section>
  );
}

const SHARE_KEYS = [
  "salePrice",
  "propertyType",
  "houseCount",
  "adjustedArea",
  "smallHouse",
  "homelessSpecial",
  "propertyValue",
  "propertyCount",
  "filingMethod",
  "capital",
  "overcrowded",
  "applicants",
  "procedure",
  "courtFiling",
];

function buildSharedHash(kind: CostEstimatorKind, input: ToolCalculatorInput): string {
  const params = new URLSearchParams({ calc: kind });
  for (const key of SHARE_KEYS) {
    const value = input[key];
    if (typeof value === "string" && value) params.set(key, value);
  }
  return `#${params.toString()}`;
}

function parseSharedHash(
  hash: string,
  kinds: CostEstimatorKind[],
): { kind: CostEstimatorKind; input: ToolCalculatorInput } | null {
  if (!hash.startsWith("#calc=")) return null;
  const params = new URLSearchParams(hash.slice(1));
  const kind = params.get("calc") as CostEstimatorKind | null;
  if (!kind || !kinds.includes(kind)) return null;
  const input: ToolCalculatorInput = {};
  for (const key of SHARE_KEYS) {
    const value = params.get(key);
    // 숫자·영문 선택값만 받는다(공유 링크에 다른 문자열을 넣어도 화면에 그대로 나오지 않게)
    if (value && /^[\w-]{1,20}$/.test(value)) input[key] = value;
  }
  return { kind, input };
}
