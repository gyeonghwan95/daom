"use client";

import { useEffect, useRef, useState } from "react";

/**
 * 결과 서류 펼침 — 절차 레일 끝 "끝나면 받는 서류"(실제 사건의 결과 서류 사진)가 화면에 들어오면,
 * 봉투에서 세 번 접힌 서류가 올라와 위·아래 면이 차례로 펼쳐지고(CSS 3D), 마지막에 금빛 "완료" 인장이 찍힌다.
 *
 * - 진짜 사진(RecordZoom — 누르면 크게 보기)은 그대로 두고, 그 위에 같은 사진을 세 장으로 나눈 '접힌 면'을 잠깐 씌웠다가 걷는다.
 *   다 펼치면 접힌 면을 지워 원래 확대 단추만 남는다.
 * - 처음 화면 안에 이미 있으면 펼친 모습 그대로(효과 없음). 움직임 줄이기·자바스크립트 없음도 펼친 모습.
 */

type State = "idle" | "folded" | "open" | "done";

export function OutcomeUnfold({ src, children }: { src: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<State>("idle");

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = el.getBoundingClientRect();
    // 이미 화면 안(또는 위)이면 그대로 둔다
    if (rect.top < window.innerHeight * 0.95) return;
    let timer = 0;
    const fold = window.setTimeout(() => setState("folded"), 0);
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        io.disconnect();
        setState("open");
        // 아래 면 펼침이 끝나면(onAnimationEnd) 마친다 — 탭이 숨겨져 애니메이션이 멈춘 경우를 위한 여유 시간
        timer = window.setTimeout(() => setState("done"), 5000);
      },
      { threshold: 0.55 },
    );
    io.observe(el);
    return () => {
      window.clearTimeout(fold);
      window.clearTimeout(timer);
      io.disconnect();
    };
  }, []);

  const panels = state === "folded" || state === "open";

  return (
    <div ref={ref} className="outcome-unfold" data-state={state}>
      <div className="outcome-unfold__letter">
        {children}
        {panels ? (
          <div className="outcome-unfold__panels" aria-hidden="true">
            <div
              className="outcome-unfold__panel outcome-unfold__panel--bottom"
              onAnimationEnd={(event) => {
                if (event.animationName === "unfold-bottom") setState("done");
              }}
            >
              <div className="outcome-unfold__face">
                {/* eslint-disable-next-line @next/next/no-img-element -- 같은 사진을 잘라 쓰는 장식 겹(이미 불러온 원본) */}
                <img src={src} alt="" className="outcome-unfold__slice" />
              </div>
              <div className="outcome-unfold__face outcome-unfold__face--back" />
            </div>
            <div className="outcome-unfold__panel outcome-unfold__panel--top">
              <div className="outcome-unfold__face">
                {/* eslint-disable-next-line @next/next/no-img-element -- 같은 사진을 잘라 쓰는 장식 겹(이미 불러온 원본) */}
                <img src={src} alt="" className="outcome-unfold__slice" />
              </div>
              <div className="outcome-unfold__face outcome-unfold__face--back" />
            </div>
          </div>
        ) : null}
      </div>
      {panels ? <span className="outcome-unfold__envelope" aria-hidden="true" /> : null}
      <span className="outcome-unfold__seal" aria-hidden="true">
        <svg viewBox="0 0 40 40" focusable="false">
          <circle cx="20" cy="20" r="17" className="outcome-unfold__seal-ring" />
          <circle cx="20" cy="20" r="13.5" className="outcome-unfold__seal-inner" />
          <path d="M14 20.5l4 4 8-8.5" className="outcome-unfold__seal-check" />
        </svg>
      </span>
    </div>
  );
}
