"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { SPEAKER_CUTOUT_SRC } from "@/components/lectures/speaker/SpeakerStage";
import { trackCtaEvent } from "@/lib/admin-ops/track-client";
import { encodePublicSrc } from "@/lib/encode-public-src";
import type { SpeakerCredentialRole, SpeakerYearSummary } from "@/lib/lectures/speaker-appeal";
import "./speaker-stage.css";

/** 홍보물(포스터·안내문)에 쓰는 원본 스튜디오 사진 — 배경 있는 1554px PNG */
const PROMO_PHOTO = "/image/홈-신뢰안내.png";

/**
 * 강사 프로필 패널의 '강사 카드'(2026-12-26).
 * 앞면: 배경 없는 스튜디오 사진 + 이름 + 네 자격. 커서를 따라 카드가 살짝 기울고 금박 빛이 흐른다.
 * 뒷면: 자격별 취득 연월·발급처와 그해 출강 기록 — 결재 서류에 옮겨 적기 좋은 정보만.
 * 뒤집기는 단추(키보드)와 카드 누르기 둘 다. 움직임 줄이기면 기울기 없이 바로 바뀐다.
 */
export function SpeakerIdCard({
  credentials,
  year,
}: {
  credentials: SpeakerCredentialRole[];
  year: SpeakerYearSummary;
}) {
  const [flipped, setFlipped] = useState(false);
  const tiltRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = tiltRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let frame = 0;
    let tx = 0;
    let ty = 0;
    let x = 0;
    let y = 0;
    const tick = () => {
      x += (tx - x) * 0.16;
      y += (ty - y) * 0.16;
      el.style.setProperty("--ry", `${(x * 9).toFixed(3)}deg`);
      el.style.setProperty("--rx", `${(-y * 7).toFixed(3)}deg`);
      el.style.setProperty("--gx", `${(50 + x * 42).toFixed(2)}%`);
      el.style.setProperty("--gy", `${(50 + y * 42).toFixed(2)}%`);
      el.style.setProperty("--glare", Math.min(1, Math.hypot(x, y)).toFixed(3));
      frame = Math.abs(tx - x) + Math.abs(ty - y) > 0.001 ? requestAnimationFrame(tick) : 0;
    };
    const kick = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const onMove = (event: PointerEvent) => {
      const r = el.getBoundingClientRect();
      tx = Math.max(-1, Math.min(1, ((event.clientX - r.left) / r.width) * 2 - 1));
      ty = Math.max(-1, Math.min(1, ((event.clientY - r.top) / r.height) * 2 - 1));
      kick();
    };
    const onLeave = () => {
      tx = 0;
      ty = 0;
      kick();
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const flip = () => {
    setFlipped((value) => {
      if (!value) trackCtaEvent("speaker-card-flip");
      return !value;
    });
  };

  return (
    <div className="speaker-card" data-no-ink="" data-flipped={flipped || undefined}>
      <div ref={tiltRef} className="speaker-card__tilt" onClick={flip}>
        <div className="speaker-card__inner">
          <div className="speaker-card__face speaker-card__face--front" aria-hidden={flipped}>
            <span className="speaker-card__bg" aria-hidden="true" />
            <span className="speaker-card__photo">
              <Image
                src={encodePublicSrc(SPEAKER_CUTOUT_SRC)}
                alt="안윤정 법무사"
                fill
                sizes="(max-width: 768px) 80vw, 20rem"
                className="speaker-card__img"
              />
            </span>
            <span className="speaker-card__foil" aria-hidden="true" />
            <span className="speaker-card__label">
              <span className="speaker-card__org">다옴법무사사무소 · 강사 카드</span>
              <strong className="speaker-card__name">안윤정</strong>
              <span className="speaker-card__title">법무사 · 법률·진로 특강 강사</span>
              <span className="speaker-card__chips">
                {credentials.map((item) => (
                  <i key={item.key} data-k={item.key}>
                    {item.short}
                  </i>
                ))}
              </span>
            </span>
          </div>
          <div className="speaker-card__face speaker-card__face--back" aria-hidden={!flipped}>
            <span className="speaker-card__org">자격과 {year.year}년 기록</span>
            <dl className="speaker-card__list">
              {credentials.map((item) => (
                <div key={item.key} data-k={item.key}>
                  <dt>{item.name}</dt>
                  <dd>
                    {item.since} · {item.issuer}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="speaker-card__year">
              <strong>
                {year.year}년 {year.lectureCount}회 출강 · {year.institutionCount}곳
              </strong>
              <span>{year.cities.join("·")} · 학교·도서관·청년·자립지원·창업</span>
            </p>
            <span className="speaker-card__stamp" aria-hidden="true">
              확인
              <br />
              기록
            </span>
          </div>
        </div>
      </div>
      <div className="speaker-card__actions">
        <button type="button" className="speaker-card__flip" aria-pressed={flipped} onClick={flip}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M3.5 8a6.5 6.5 0 0 1 11.6-3.2M16.5 12a6.5 6.5 0 0 1-11.6 3.2M15.4 2.2v3h-3M4.6 17.8v-3h3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {flipped ? "앞면 보기" : "뒷면: 자격 연월 보기"}
        </button>
        <a
          className="speaker-card__download"
          href={encodePublicSrc(PROMO_PHOTO)}
          download="안윤정-법무사-강사-프로필사진.png"
          onClick={() => trackCtaEvent("speaker-photo-download")}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M10 3v9.5M6 8.8l4 4 4-4M4 16.5h12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          홍보용 프로필 사진 받기
        </a>
      </div>
    </div>
  );
}
