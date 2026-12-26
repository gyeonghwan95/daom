"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import type { LectureHistoryImage } from "@/lib/lectures/types";

/**
 * 강의 이력 상세 '현장 사진'(2026-12-26).
 * 세 장 이상이면 첫 장을 크게 둔 묶음 배치, 누르면 <dialog> 보기 창이 열려 좌우 버튼·화살표 키·밀기로 넘긴다.
 * 보기 창은 브라우저 기본 dialog라 Esc·초점 가두기·배경 막기가 따로 코드 없이 된다.
 */
export function LectureFieldGallery({
  photos,
  institution,
}: {
  photos: LectureHistoryImage[];
  institution: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const startX = useRef<number | null>(null);
  const [index, setIndex] = useState(0);
  // 닫혀 있는 동안에는 큰 사진을 그리지 않는다(내려받기·레이아웃 경고 방지)
  const [shown, setShown] = useState(false);
  const count = photos.length;

  const go = useCallback((step: number) => setIndex((current) => (current + step + count) % count), [count]);

  const open = (next: number, button: HTMLButtonElement) => {
    openerRef.current = button;
    setIndex(next);
    setShown(true);
    dialogRef.current?.showModal();
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    // 닫으면 누른 사진으로 초점을 돌려준다
    const onClose = () => {
      setShown(false);
      openerRef.current?.focus();
    };
    dialog.addEventListener("close", onClose);
    return () => dialog.removeEventListener("close", onClose);
  }, []);

  const onPointerDown = (event: PointerEvent) => {
    startX.current = event.clientX;
  };
  const onPointerUp = (event: PointerEvent) => {
    if (startX.current === null) return;
    const dx = event.clientX - startX.current;
    startX.current = null;
    if (Math.abs(dx) > 48 && count > 1) go(dx < 0 ? 1 : -1);
  };

  if (!count) return null;
  const current = photos[index];
  const caption = (photo: LectureHistoryImage) => photo.caption ?? photo.alt;

  return (
    <>
      {/* 장수마다 빈칸 없는 배치: 1 한 장, 2 나란히, 3 큰 한 장+둘, 4 큰 한 장+셋 세로, 그 이상 고른 칸(3의 배수면 첫 장 크게) */}
      <ul
        className="lecture-gallery"
        data-layout={count <= 4 ? String(count) : count % 3 === 0 ? "lead" : "even"}
        data-lead-mobile={count >= 3 && count % 2 === 1 ? "" : undefined}
        data-no-ink=""
      >
        {photos.map((photo, i) => (
          <li key={photo.src} style={{ "--i": i } as CSSProperties}>
            <button
              type="button"
              className="lecture-gallery__item"
              onClick={(event) => open(i, event.currentTarget)}
              aria-label={`크게 보기: ${caption(photo)}`}
            >
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                sizes={i === 0 && count >= 3 ? "(max-width:768px) 100vw, 46rem" : "(max-width:768px) 50vw, 22rem"}
                className="object-cover"
              />
              <span className="lecture-gallery__cap" aria-hidden="true">
                {caption(photo)}
              </span>
              <span className="lecture-gallery__zoom" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path d="M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13Zm4.8-1.7L20 20M10.5 7.8v5.4M7.8 10.5h5.4" />
                </svg>
              </span>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        className="lecture-viewer"
        aria-label={`${institution} 현장 사진 보기`}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") go(1);
          if (event.key === "ArrowLeft") go(-1);
        }}
        onClick={(event) => {
          // 사진 밖 어두운 곳을 누르면 닫는다
          if (event.target === event.currentTarget) dialogRef.current?.close();
        }}
      >
        <figure
          className="lecture-viewer__figure"
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (startX.current = null)}
        >
          <div className="lecture-viewer__frame" key={current.src}>
            {shown ? (
              <Image src={current.src} alt={current.alt} fill sizes="(max-width: 72rem) 100vw, 72rem" className="object-contain" />
            ) : null}
          </div>
          <figcaption>
            <span className="lecture-viewer__count" aria-live="polite">
              {index + 1} / {count}
            </span>
            {caption(current)}
          </figcaption>
        </figure>
        {count > 1 ? (
          <>
            <button type="button" className="lecture-viewer__nav" data-dir="prev" onClick={() => go(-1)} aria-label="이전 사진">
              <span aria-hidden="true">‹</span>
            </button>
            <button type="button" className="lecture-viewer__nav" data-dir="next" onClick={() => go(1)} aria-label="다음 사진">
              <span aria-hidden="true">›</span>
            </button>
          </>
        ) : null}
        <button type="button" className="lecture-viewer__close" onClick={() => dialogRef.current?.close()} aria-label="사진 보기 닫기">
          <span aria-hidden="true">×</span>
        </button>
      </dialog>
    </>
  );
}
