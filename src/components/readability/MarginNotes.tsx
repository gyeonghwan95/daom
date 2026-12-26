"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { LawyerMarginNote } from "@/data/lawyer-margin-notes";

/**
 * 여백 메모 — 업무마다 자주 막히는 지점 한두 줄을 본문 소제목 아래에 쪽지처럼 붙인다. 근거 조문을 함께 적는다.
 * 화면에 들어오면 글씨가 왼쪽부터 써지듯 나타나고 밑줄이 그어진다(움직임 줄이기면 바로 보인다).
 * 문장은 src/data/lawyer-margin-notes.ts에만 두고, 그 쪽 메모만 서버(PageContainer)가 넘긴다 — 메모가 없는 페이지에는 아무것도 실리지 않는다.
 * 법무사 이름과 확인한 날은 법무사가 직접 확인한 메모(signed)에만 나온다.
 */

type Slot = { note: LawyerMarginNote; host: HTMLElement };

export function MarginNotes({ notes }: { notes: readonly LawyerMarginNote[] }) {
  const [slots, setSlots] = useState<Slot[]>([]);

  useEffect(() => {
    const main = document.getElementById("main-content");
    if (!notes.length || !main) return;
    const headings = [...main.querySelectorAll<HTMLElement>("h2, h3")].filter((h) => !h.closest(".fixed, nav, aside"));
    const made: Slot[] = [];
    for (const note of notes) {
      const heading = headings.find((h) => (h.textContent ?? "").includes(note.near));
      if (!heading) continue;
      // 소제목 바로 다음 문단 뒤(없으면 소제목 뒤)에 붙인다
      // 소제목이 머리(header) 안에 있으면 그 머리 뒤를 기준으로 한다
      const parent = heading.parentElement;
      const head: Element = parent?.tagName === "HEADER" ? parent : heading;
      let anchor: Element = head;
      const next = head.nextElementSibling;
      if (next && next.matches("p")) anchor = next;
      const host = document.createElement("div");
      host.className = "margin-note-slot";
      anchor.after(host);
      made.push({ note, host });
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 서버 HTML을 건드리지 않고 붙일 자리를 만든 뒤 그린다
    setSlots(made);

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let io: IntersectionObserver | null = null;
    if (!reduce && typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            (entry.target as HTMLElement).dataset.written = "go";
            io?.unobserve(entry.target);
          }
        },
        { threshold: 0.6 },
      );
      for (const slot of made) {
        slot.host.dataset.written = "wait";
        io.observe(slot.host);
      }
    }
    return () => {
      io?.disconnect();
      for (const slot of made) slot.host.remove();
    };
  }, [notes]);

  return (
    <>
      {slots.map(({ note, host }, index) =>
        createPortal(
          <aside className="margin-note" aria-label="자주 막히는 지점">
            <span className="margin-note__kicker">자주 막히는 지점</span>
            <p className="margin-note__text">{note.text}</p>
            <svg className="margin-note__rule" viewBox="0 0 200 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <path d="M2 5.2c30-2.6 62-3.4 96-2.2 32 1.1 66 1.6 100-.8" pathLength={1} />
            </svg>
            <span className="margin-note__basis">근거: {note.basis}</span>
            {note.signed ? (
              <span className="margin-note__sign">
                안윤정 법무사
                <time dateTime={note.signed}>{note.signed.replaceAll("-", ".")} 확인</time>
              </span>
            ) : null}
          </aside>,
          host,
          `margin-note-${index}`,
        ),
      )}
    </>
  );
}
