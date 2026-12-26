"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { encodePublicSrc } from "@/lib/encode-public-src";
import type { SpeakerAudience } from "@/lib/lectures/speaker-appeal";

export function SpeakerAudienceFinder({
  audiences,
}: {
  audiences: SpeakerAudience[];
}) {
  const [activeId, setActiveId] = useState(audiences[0]?.id ?? "");
  const tablistId = useId();
  const tablistRef = useRef<HTMLDivElement>(null);
  const active = audiences.find((item) => item.id === activeId) ?? audiences[0];

  // 고른 탭이 가로 띠 밖에 있으면 띠만 옆으로 민다. scrollIntoView는 페이지 전체를 세로로 움직여
  // 처음 열 때 화면이 이 구역으로 내려가 버렸다(2026-12-26 수정) — 띠의 scrollLeft만 바꾼다.
  useEffect(() => {
    const list = tablistRef.current;
    const selected = list?.querySelector<HTMLButtonElement>('[aria-selected="true"]');
    if (!list || !selected) return;
    const left = selected.offsetLeft - list.offsetLeft;
    const right = left + selected.offsetWidth;
    if (left < list.scrollLeft) list.scrollTo({ left, behavior: "smooth" });
    else if (right > list.scrollLeft + list.clientWidth) {
      list.scrollTo({ left: right - list.clientWidth, behavior: "smooth" });
    }
  }, [activeId]);

  if (!active) return null;

  const moveTab = (direction: -1 | 1) => {
    const index = audiences.findIndex((item) => item.id === active.id);
    const next = audiences[(index + direction + audiences.length) % audiences.length];
    if (next) setActiveId(next.id);
  };

  return (
    <div className="speaker-audience">
      <div
        className="speaker-audience__tabs"
        role="tablist"
        aria-label="강의를 찾는 대상"
        id={tablistId}
        ref={tablistRef}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight" || event.key === "ArrowDown") {
            event.preventDefault();
            moveTab(1);
          }
          if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
            event.preventDefault();
            moveTab(-1);
          }
        }}
      >
        {audiences.map((item) => {
          const selected = item.id === active.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`${tablistId}-${item.id}`}
              aria-selected={selected}
              aria-controls={`${tablistId}-panel`}
              className={selected ? "is-active" : undefined}
              onClick={() => setActiveId(item.id)}
            >
              <strong>{item.label}</strong>
              <span>{item.who}</span>
            </button>
          );
        })}
      </div>

      <div
        className="speaker-audience__panel"
        role="tabpanel"
        id={`${tablistId}-panel`}
        aria-labelledby={`${tablistId}-${active.id}`}
      >
        <figure className="speaker-audience__photo">
          <Image
            src={encodePublicSrc(active.photo.src)}
            alt={active.photo.alt}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 22rem"
          />
          <figcaption>{active.photo.caption}</figcaption>
        </figure>
        <div className="speaker-audience__copy">
          <p className="speaker-audience__need">{active.need}</p>
          <p>{active.offer}</p>
          <ul>
            {active.proofs.map((proof) => (
              <li key={proof}>{proof}</li>
            ))}
          </ul>
          <div className="speaker-audience__links">
            {active.links.map((link) => (
              <Link key={link.href} href={link.href}>
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
