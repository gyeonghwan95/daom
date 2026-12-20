"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useConsultationAvailability } from "@/hooks/useConsultationAvailability";

const STEPS = [
  "남겨 주셨습니다.",
  "제가 내용을 확인합니다.",
  "필요한 절차와 비용만 나눠 안내합니다. 그다음에 맡기실지 정하시면 됩니다.",
] as const;

/**
 * 상속포기·한정승인 문의는 기다리는 동안 가장 불안한 것이 '남은 날짜'다.
 * 회신 전에도 스스로 기한을 확인할 수 있도록 기간 계산 안내로 바로 잇는다(밤·주말 문의 이탈 방지).
 */
const DEADLINE_PATH = /상속포기|한정승인|사망후3개월|단순승인|상속채무/;

export function PostInquiryNextSteps({
  className = "",
  field,
}: {
  className?: string;
  /** 상담 분야 값(inquiry-fields). 상속포기·한정승인이면 기한 계산 안내를 붙인다. */
  field?: string;
}) {
  const pathname = usePathname() ?? "";
  let decoded = pathname;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    /* keep raw */
  }
  const deadlineTip = field === "inheritance-renunciation" || DEADLINE_PATH.test(decoded);

  const { isOpen, isResolved, nextReplyAt } = useConsultationAvailability();
  // 두 번째 단계 아래에 실제 회신 예정 시각을 붙인다(영업 중이면 평일 2시간 내)
  const replyLine = !isResolved
    ? null
    : isOpen
      ? "평일 2시간 안에 회신드립니다"
      : nextReplyAt
        ? `${nextReplyAt}에 먼저 연락드립니다`
        : null;

  return (
    <>
      <ol className={`next-steps ${className}`.trim()}>
        {STEPS.map((text, i) => (
          <li
            key={text}
            className={`next-steps__item ${i === 0 ? "is-done" : i === 1 ? "is-active" : ""}`}
            style={{ ["--i" as string]: i }}
          >
            <span className="next-steps__dot" aria-hidden="true">
              {i === 0 ? (
                <svg viewBox="0 0 16 16" focusable="false">
                  <path d="M3.5 8.4 6.6 11.4 12.5 5" />
                </svg>
              ) : (
                i + 1
              )}
            </span>
            <span className="next-steps__text">
              {text}
              {i === 0 ? <small className="next-steps__meta">방금 전</small> : null}
              {i === 1 && replyLine ? <small className="next-steps__meta next-steps__meta--live">{replyLine}</small> : null}
            </span>
          </li>
        ))}
      </ol>
      {deadlineTip ? (
        <p className="mt-4 rounded-xl bg-beige px-4 py-3 text-sm leading-relaxed text-navy/80">
          연락드리기 전에 남은 날짜가 궁금하시면{" "}
          <Link href="/상속포기기간" className="font-semibold text-navy underline underline-offset-4">
            상속포기 3개월 기간 계산표
          </Link>
          에서 먼저 확인해 보세요. 그동안 고인 예금을 찾거나 재산을 처분하지는 마세요.
        </p>
      ) : null}
    </>
  );
}
