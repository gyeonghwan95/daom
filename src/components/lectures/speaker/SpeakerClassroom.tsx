"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type {
  SpeakerCredentialKey,
  SpeakerCredentialRole,
  SpeakerLessonStep,
} from "@/lib/lectures/speaker-appeal";

/** 처음 화면에 들어오면 네 자격을 한 번씩 차례로 비춰 보여 준다(손대면 바로 멈춤) */
const DEMO_MS = 1700;

/**
 * '네 자격이 한 차시에서 하는 일'(2026-12-26).
 * 강사 한 사람이 가진 네 자격이 수업 어디에 쓰이는지 보여 준다(여러 강사가 나눠 하는 것처럼 읽히지 않게 '맡는다' 대신 '쓰인다'로 쓴다).
 * 왼쪽 자격을 고르면 오른쪽 50분 수업표에서 그 자격이 쓰이는 칸만 밝아지고 나머지는 물러난다.
 * 고르지 않으면 모든 칸이 보이고, 칸마다 쓰이는 자격 점이 붙는다.
 */
export function SpeakerClassroom({
  credentials,
  steps,
  sourceHref,
}: {
  credentials: SpeakerCredentialRole[];
  steps: SpeakerLessonStep[];
  sourceHref: string;
}) {
  const [active, setActive] = useState<SpeakerCredentialKey | null>(null);
  const [inView, setInView] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const touched = useRef(false);
  const current = credentials.find((item) => item.key === active) ?? null;

  // 화면에 들어오면 수업표 선이 그어지고, 자격 시연이 한 바퀴 돈다
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let timers: number[] = [];
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        setInView(true);
        if (reduced) return;
        timers = [...credentials.map((item) => item.key), null].map((key, i) =>
          window.setTimeout(() => {
            if (!touched.current) setActive(key);
          }, 700 + i * DEMO_MS),
        );
      },
      { threshold: 0.35 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [credentials]);

  const choose = (key: SpeakerCredentialKey) => {
    touched.current = true;
    setActive((prev) => (prev === key ? null : key));
  };

  return (
    <div
      ref={rootRef}
      className="speaker-classroom"
      data-in={inView || undefined}
      data-active={active ?? undefined}
    >
      <div className="speaker-classroom__keys" role="group" aria-label="자격을 골라 수업표에서 그 자격이 쓰이는 칸 보기">
        {credentials.map((item, index) => (
          <button
            key={item.key}
            type="button"
            className="speaker-classroom__key"
            data-k={item.key}
            aria-pressed={active === item.key}
            style={{ "--i": index } as CSSProperties}
            onClick={() => choose(item.key)}
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse") {
                touched.current = true;
                setActive(item.key);
              }
            }}
          >
            <span className="speaker-classroom__key-name">
              <strong>{item.short}</strong>
              <small>
                {item.since} · {item.issuer}
              </small>
            </span>
            <span className="speaker-classroom__key-role">{item.role}</span>
          </button>
        ))}
      </div>

      <div
        className="speaker-classroom__board"
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse" && touched.current) setActive(null);
        }}
      >
        <p className="speaker-classroom__now" aria-live="polite">
          {current ? (
            <>
              <strong data-k={current.key}>{current.name}</strong> {current.inClass}
            </>
          ) : (
            <>한 강사가 가진 네 자격이 수업의 어느 부분에 쓰이는지 보여 드립니다. 자격을 고르면 그 칸이 밝아집니다.</>
          )}
        </p>
        <ol className="speaker-classroom__steps">
          {steps.map((step, index) => {
            const lit = !active || step.by.includes(active);
            return (
              <li
                key={step.time}
                className="speaker-classroom__step"
                data-lit={lit || undefined}
                style={{ "--i": index } as CSSProperties}
              >
                <span className="speaker-classroom__time">{step.time}</span>
                <span className="speaker-classroom__body">
                  <strong>{step.title}</strong>
                  <span>{step.detail}</span>
                </span>
                <span className="speaker-classroom__by" aria-label={`쓰이는 자격: ${step.by.map((k) => credentials.find((c) => c.key === k)?.short).join(", ")}`}>
                  {step.by.map((k) => (
                    <i key={k} data-k={k} aria-hidden="true" />
                  ))}
                </span>
              </li>
            );
          })}
        </ol>
        <p className="speaker-classroom__source">
          <Link href={sourceHref}>남산고등학교 3학년 생활법률 특강(2026.12.22)</Link> 구성을 50분 한 차시로 나눈
          예시입니다. 시간 배분은 기관 시간표에 맞춥니다.
        </p>
      </div>
    </div>
  );
}
