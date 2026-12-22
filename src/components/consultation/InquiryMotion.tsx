"use client";

import { useEffect, useId, useRef, useState } from "react";
import { getConsultationAvailability } from "@/lib/consultation-availability";

/**
 * 문의 보내기·접수 완료 순간의 움직임(CSS만 — 자바스크립트 없이 재생, 움직임 줄이기면 멈춘 완료 표시).
 * - SendPlane: 보내는 동안 버튼 안에서 종이비행기가 앞으로 날아갔다 돌아온다.
 * - SealReceipt: 상담 접수증이 올라오고, 사무소 접수 도장이 위에서 내려와 꾹 찍힌다(종이가 살짝 눌리고 인주가 번진다).
 *   접수증에는 접수 시각과 언제 회신하는지(평일 낮 2시간 안 / 그 밖에는 다음 영업일 오전 10시 전)가 적힌다.
 *   도장은 사무소 마름모와 '접수'·날짜만 — 실제 인감이나 공문서처럼 보이지 않게 한다.
 *   긴 양식이 짧은 완료 화면으로 바뀌면 휴대폰에서는 완료 화면이 화면 위로 지나가 버리므로,
 *   보이지 않는 자리에 나타나면 완료 화면 머리로 바로 옮긴다(애니메이션을 처음부터 보게 즉시 이동).
 */
export function SendPlane() {
  return (
    <span className="send-plane" aria-hidden="true">
      <svg viewBox="0 0 24 24" focusable="false">
        <path d="M3 11.4 20.6 4l-5.3 16.2-4.1-6.3L3 11.4Z" />
        <path d="m11.2 13.9 9.4-9.9" />
      </svg>
    </span>
  );
}

type ReceiptText = { when: string; reply: string; sealDate: string };

function receiptText(now: Date, queued: boolean): ReceiptText {
  const when = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "long",
    day: "numeric",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(now);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "2-digit",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  const availability = getConsultationAvailability(now);
  // 알림이 늦어 보관함에만 저장된 경우(queued)에는 아래 안내문과 같은 말을 한다 — "2시간 안" 약속을 하지 않는다
  const reply = queued
    ? "확인이 평소보다 늦을 수 있습니다"
    : availability.isOpen
      ? "평일 2시간 안에 확인합니다"
      : `${availability.nextReplyAt ?? "다음 영업일 오전 10시 전"}에 먼저 연락드립니다`;
  return { when, reply, sealDate: `${part("year")}.${part("month")}.${part("day")}` };
}

export function SealReceipt({
  className = "",
  queued = false,
  sentAt,
}: {
  className?: string;
  queued?: boolean;
  /** 보낸 시각(ms) — 완료 화면이 다시 그려져도(마법사 '검토'에서 돌아올 때) 접수 시각이 바뀌지 않게 */
  sentAt?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inkId = useId().replace(/:/g, "");
  // 완료 화면은 보낸 뒤 브라우저에서만 그려지므로 지금 시각을 바로 쓴다
  const [text] = useState(() => receiptText(sentAt ? new Date(sentAt) : new Date(), queued));

  useEffect(() => {
    const receipt = ref.current;
    if (!receipt) return;
    const rect = receipt.getBoundingClientRect();
    // 대화상자 안에서는 머리글이 가리지 않는다
    const inDialog = Boolean(receipt.closest("dialog, [role=\"dialog\"]"));
    const header = inDialog ? 0 : Math.max(0, document.querySelector(".site-header")?.getBoundingClientRect().bottom ?? 80);
    if (rect.top >= header && rect.bottom <= window.innerHeight) return;
    const host = receipt.closest<HTMLElement>("[role=\"status\"]") ?? receipt;
    if (!host.style.scrollMarginTop) host.style.scrollMarginTop = `${header + 12}px`;
    host.scrollIntoView({ block: "start", behavior: "instant" });
  }, []);

  return (
    <div ref={ref} className={`seal-receipt ${className}`.trim()}>
      <div className="seal-receipt__paper" data-paper="">
        <p className="seal-receipt__head">
          <span className="seal-receipt__title">상담 접수증</span>
          <span className="seal-receipt__office">다옴법무사사무소</span>
        </p>
        <dl className="seal-receipt__rows">
          <div className="seal-receipt__row">
            <dt>접수</dt>
            <dd>{text.when}</dd>
          </div>
          <div className="seal-receipt__row">
            <dt>회신</dt>
            <dd>{text.reply}</dd>
          </div>
        </dl>
        <span className="seal-receipt__press" aria-hidden="true">
          <span className="seal-receipt__shadow" />
          <span className="seal-receipt__bloom" />
          <svg className="seal-receipt__seal" viewBox="0 0 100 100" focusable="false">
            <defs>
              {/* 인주가 고르게 묻지 않은 결: 잔 얼룩으로 군데군데 비우고 가장자리를 살짝 흔든다 */}
              <filter id={`ink-${inkId}`} x="-10%" y="-10%" width="120%" height="120%">
                <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" result="noise" />
                <feColorMatrix
                  in="noise"
                  type="matrix"
                  values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -5 3.9"
                  result="holes"
                />
                <feComposite in="SourceGraphic" in2="holes" operator="in" result="inked" />
                <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="1" seed="3" result="warp" />
                <feDisplacementMap in="inked" in2="warp" scale="2.2" xChannelSelector="R" yChannelSelector="G" />
              </filter>
            </defs>
            <g filter={`url(#ink-${inkId})`}>
              <rect x="5" y="5" width="90" height="90" rx="11" fill="none" stroke="currentColor" strokeWidth="5" />
              <rect x="12.5" y="12.5" width="75" height="75" rx="6" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="M50 18.5 57 25.5 50 32.5 43 25.5Z" fill="none" stroke="currentColor" strokeWidth="2.2" />
              <path d="M50 22.6 52.9 25.5 50 28.4 47.1 25.5Z" fill="currentColor" />
              <text x="50" y="61" textAnchor="middle" className="seal-receipt__seal-word">
                접수
              </text>
              <path d="M24 69h52" stroke="currentColor" strokeWidth="1.4" />
              <text x="50" y="81" textAnchor="middle" className="seal-receipt__seal-date">
                {text.sealDate}
              </text>
            </g>
          </svg>
        </span>
      </div>
    </div>
  );
}
