"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { encodePublicSrc } from "@/lib/encode-public-src";
import type { SpeakerCredentialRole } from "@/lib/lectures/speaker-appeal";

/** 스튜디오 정면 사진에서 배경을 걷어 낸 투명 PNG(1142×1428, 원본 홈-신뢰안내.png) — 빌드 때 폭별 WebP가 만들어진다 */
export const SPEAKER_CUTOUT_SRC = "/image/강사-프로필-누끼.png";

/**
 * 강사소개 첫 화면 인물 무대(2026-12-26).
 * 남색 칠판 위 은은한 빛 앞에 배경 없는 사진을 세우고, 네 자격 배지가 차례로 내려앉는다.
 * 커서를 따라 사진·배지·빛이 서로 다른 깊이로 아주 조금 움직인다(움직임 줄이기·터치 기기는 고정).
 */
export function SpeakerStage({
  credentials,
  yearLine,
  priority = false,
}: {
  credentials: SpeakerCredentialRole[];
  /** 이름 아래 한 줄 — 예: 2026년 20회 출강 · 기관 10곳 */
  yearLine?: string;
  priority?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let frame = 0;
    let tx = 0;
    let ty = 0;
    let x = 0;
    let y = 0;
    const tick = () => {
      // 시간 상수 약 120ms로 따라온다
      x += (tx - x) * 0.14;
      y += (ty - y) * 0.14;
      el.style.setProperty("--px", x.toFixed(4));
      el.style.setProperty("--py", y.toFixed(4));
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

  return (
    <figure ref={ref} className="speaker-stage" data-no-ink="">
      <span className="speaker-stage__board" aria-hidden="true">
        <span className="speaker-stage__glow" />
        <span className="speaker-stage__lines" />
      </span>
      <span className="speaker-stage__person">
        <Image
          src={encodePublicSrc(SPEAKER_CUTOUT_SRC)}
          alt="안윤정 법무사 정면 프로필 사진"
          fill
          priority={priority}
          sizes="(max-width: 768px) 92vw, 30rem"
          className="speaker-stage__img"
        />
      </span>
      <ul className="speaker-stage__badges" aria-label="강사 자격">
        {credentials.map((item, index) => (
          <li key={item.key} data-k={item.key} style={{ "--i": index } as React.CSSProperties}>
            <strong>{item.short}</strong>
            <span>{item.since}</span>
          </li>
        ))}
      </ul>
      <figcaption className="speaker-stage__name">
        <strong>안윤정</strong>
        <span>법무사 · 법률·진로 특강 강사</span>
        {yearLine ? <em>{yearLine}</em> : null}
      </figcaption>
    </figure>
  );
}
