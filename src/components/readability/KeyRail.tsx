"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import { createPortal } from "react-dom";
import type { KeyLineKind } from "@/lib/readability/key-lines";
import { sentenceStart, spreadMarks } from "@/lib/readability/rail-marks";

/**
 * 스크롤 옆 핵심 눈금(2026-12-25 A④) — 화면 오른쪽 끝 가는 눈금에 핵심 밑줄 문장이 있는 자리를 점으로 찍는다.
 *
 * - 읽은 문장(밑줄이 다 그어진 문장)은 점이 차오른다. 올리거나 초점을 두면 문장 앞부분이 말풍선으로, 누르면 그 문장으로.
 * - 휴대폰은 길게 누르면 말풍선만 뜨고(이동하지 않음), 짧게 누르면 이동한다.
 * - 브라우저 스크롤 막대는 화면 바깥쪽이라 겹치지 않는다(position: fixed의 오른쪽 끝은 막대 안쪽).
 *   아래쪽은 상담 단추·하단 연락 막대 자리를 비운다(.key-rail의 bottom).
 * - 문장이 2개 미만이면 KeyLines가 아예 그리지 않는다.
 */

const LONG_PRESS = 360;
const GAP = 26;

type RailLine = { text: string; kind: KeyLineKind; read: boolean };

export function KeyRail({
  lines,
  elements,
  onJump,
}: {
  lines: RailLine[];
  elements: RefObject<HTMLElement[]>;
  onJump: (index: number) => void;
}) {
  const [tops, setTops] = useState<number[]>([]);
  const [held, setHeld] = useState(-1);
  const trackRef = useRef<HTMLOListElement>(null);
  const press = useRef({ timer: 0, long: false });
  const count = lines.length;

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let frame = 0;
    const progress = () => {
      frame = 0;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      track.style.setProperty("--rail-at", (max > 0 ? Math.min(1, window.scrollY / max) : 0).toFixed(4));
    };
    const measure = () => {
      const total = document.documentElement.scrollHeight || 1;
      const ratios = elements.current.map((el) => {
        const rect = el.getBoundingClientRect();
        return (rect.top + window.scrollY + rect.height / 2) / total;
      });
      const next = spreadMarks(ratios, track.clientHeight, GAP).map(Math.round);
      setTops((prev) => (prev.length === next.length && prev.every((v, i) => v === next[i]) ? prev : next));
      progress();
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(progress);
    };
    measure();
    // 사진·펼침으로 글 길이가 바뀌면 점 자리도 다시 잰다
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(document.body);
    observer?.observe(track);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
    };
  }, [count, elements]);

  // 길게 눌러 뜬 말풍선은 다른 곳을 누르면 닫힌다
  useEffect(() => {
    if (held < 0) return;
    const onDown = (event: PointerEvent) => {
      if (!trackRef.current?.contains(event.target as Node)) setHeld(-1);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [held]);

  const onDown = (event: ReactPointerEvent, index: number) => {
    press.current.long = false;
    if (event.pointerType === "mouse") return;
    window.clearTimeout(press.current.timer);
    press.current.timer = window.setTimeout(() => {
      press.current.long = true;
      setHeld(index);
    }, LONG_PRESS);
  };
  const cancel = () => window.clearTimeout(press.current.timer);

  return createPortal(
    <nav className="key-rail" aria-label="핵심 문장 위치">
      <ol ref={trackRef} className="key-rail__track">
        {lines.map((line, i) => (
          <li key={i} className="key-rail__mark" style={{ "--top": `${tops[i] ?? 0}px` } as CSSProperties} hidden={tops[i] === undefined}>
            <button
              type="button"
              className="key-rail__dot"
              data-kind={line.kind}
              data-read={line.read || undefined}
              data-held={held === i || undefined}
              aria-label={`핵심 ${i + 1}: ${line.text}${line.read ? " (읽음)" : ""}`}
              onPointerDown={(event) => onDown(event, i)}
              onPointerUp={cancel}
              onPointerCancel={cancel}
              onPointerLeave={cancel}
              onContextMenu={(event) => {
                if (press.current.long) event.preventDefault();
              }}
              onClick={() => {
                // 길게 눌러 말풍선을 본 손가락을 떼는 순간에는 이동하지 않는다
                if (press.current.long) {
                  press.current.long = false;
                  return;
                }
                setHeld(-1);
                onJump(i);
              }}
            >
              <span className="key-rail__pip" aria-hidden="true" />
              <span className="key-rail__tip" aria-hidden="true">
                {sentenceStart(line.text)}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </nav>,
    document.body,
  );
}
