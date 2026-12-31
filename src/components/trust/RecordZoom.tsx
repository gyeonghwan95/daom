"use client";

import { useEffect, useRef, useState } from "react";
import { trackCtaEvent } from "@/lib/admin-ops/track-client";
import { optimizedSrcSet } from "@/lib/image-variants";

type RecordZoomProps = {
  src: string;
  alt: string;
  /** 크게 보기 창 이름(예: 상속등기를 마치고 받은 등기완료통지서) */
  label: string;
  width?: number;
  height?: number;
  className?: string;
  imgClassName?: string;
  /** thumb: 절차 레일 안의 작은 사진(돋보기 없이 눌러서 크게만) */
  variant?: "card" | "thumb";
  /** 이 사진이 페이지의 핵심 근거일 때 — 스크롤 전에도 낮은 우선순위로 미리 받는다 */
  eager?: boolean;
};

/** 돋보기 배율 — 1200px 원본을 270px 안팎으로 보여 주므로 2.6배면 원본 해상도 안에서 또렷하다 */
const LENS_ZOOM = 2.6;
const VIEW_ZOOM = 2.4;
/** 화면에 보이는 폭 — card: 휴대폰은 화면 폭, 넓은 화면은 17rem 칸 / thumb: 절차·사례의 작은 사진 */
const DISPLAY_SIZES = { card: "(min-width: 640px) 17rem, 90vw", thumb: "16rem" } as const;

function ZoomIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden focusable="false">
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.2-4.2M11 8.3v5.4M8.3 11h5.4" />
    </svg>
  );
}

/**
 * 실제 업무 서류 사진 — PC는 마우스를 올리면 돋보기가 따라오고, 누르면(휴대폰 포함) 전체 화면에서 크게 본다.
 * 크게 보기 안에서 사진을 누르면 그 자리를 중심으로 더 확대되고, 손가락·스크롤로 옮겨 볼 수 있다.
 *
 * 왜: "실제로 처리한 서류"라는 설명보다, 방문자가 직접 '대리인 법무사 안윤정'·법원 이름을 확대해 확인하는 순간이
 * 더 큰 믿음을 준다. 사진은 이미 개인정보를 가린 게시용 원본이라 확대해도 가린 부분은 가려진 채다.
 */
export function RecordZoom({
  src,
  alt,
  label,
  width = 1200,
  height = 1200,
  className = "",
  imgClassName = "",
  variant = "card",
  eager = false,
}: RecordZoomProps) {
  const frameRef = useRef<HTMLButtonElement>(null);
  const lensRef = useRef<HTMLSpanElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const pendingFocus = useRef<{ x: number; y: number } | null>(null);

  // 돋보기(마우스만) — 리렌더 없이 rAF로 위치만 바꾼다
  useEffect(() => {
    if (variant !== "card") return;
    const frame = frameRef.current;
    const lens = lensRef.current;
    if (!frame || !lens) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    let raf = 0;
    let last: PointerEvent | null = null;
    const paint = () => {
      raf = 0;
      if (!last) return;
      const rect = frame.getBoundingClientRect();
      const x = last.clientX - rect.left;
      const y = last.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) {
        frame.classList.remove("is-lens");
        return;
      }
      const size = lens.offsetWidth;
      lens.style.transform = `translate(${x - size / 2}px, ${y - size / 2}px)`;
      lens.style.backgroundSize = `${rect.width * LENS_ZOOM}px ${rect.height * LENS_ZOOM}px`;
      lens.style.backgroundPosition = `${-(x * LENS_ZOOM - size / 2)}px ${-(y * LENS_ZOOM - size / 2)}px`;
      frame.classList.add("is-lens");
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !fine.matches) return;
      last = event;
      // 돋보기용 원본은 마우스를 올린 뒤에만 받는다(미리 넣어 두면 휴대폰도 원본을 받는다)
      if (!lens.style.backgroundImage) lens.style.backgroundImage = `url("${src}")`;
      if (!raf) raf = requestAnimationFrame(paint);
    };
    const onLeave = () => {
      last = null;
      frame.classList.remove("is-lens");
    };
    frame.addEventListener("pointermove", onMove);
    frame.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      frame.removeEventListener("pointermove", onMove);
      frame.removeEventListener("pointerleave", onLeave);
    };
  }, [variant, src]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  // 확대한 뒤 누른 자리가 화면 가운데 오도록 스크롤
  useEffect(() => {
    const view = viewRef.current;
    const focus = pendingFocus.current;
    if (!zoomed || !view || !focus) return;
    pendingFocus.current = null;
    view.scrollTo({
      left: focus.x * view.scrollWidth - view.clientWidth / 2,
      top: focus.y * view.scrollHeight - view.clientHeight / 2,
      behavior: "instant",
    });
  }, [zoomed]);

  return (
    <>
      <button
        ref={frameRef}
        type="button"
        className={`record-zoom record-zoom--${variant} ${className}`.trim()}
        data-paper=""
        onClick={() => {
          setZoomed(false);
          setOpen(true);
          trackCtaEvent("work-record-zoom");
        }}
        aria-label={`${label} 크게 보기`}
      >
        {/* src는 원본 JPG 그대로(이미지 색인 주소 유지), 화면에는 폭에 맞는 WebP를 고른다 — next/image 대신 img */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          srcSet={optimizedSrcSet(src)}
          sizes={DISPLAY_SIZES[variant]}
          alt={alt}
          width={width}
          height={height}
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "low" : undefined}
          // 긴 화면을 한 번에 찍을 때도 빈칸으로 남지 않게, 핵심 근거 사진은 그리기와 함께 푼다
          decoding={eager ? "sync" : "async"}
          className={imgClassName}
        />
        {variant === "card" ? (
          <span ref={lensRef} className="record-zoom__lens" aria-hidden />
        ) : null}
        <span className="record-zoom__hint" aria-hidden>
          <ZoomIcon />
          <span className="record-zoom__hint-text">{variant === "card" ? "확대해서 보기" : "크게"}</span>
        </span>
      </button>

      <dialog
        ref={dialogRef}
        className="record-zoom__dialog"
        aria-label={label}
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setOpen(false);
        }}
      >
        {open ? (
          <div className="record-zoom__sheet">
            <div className="record-zoom__bar">
              <p className="record-zoom__title">{label}</p>
              <button type="button" className="record-zoom__close" onClick={() => setOpen(false)}>
                <span aria-hidden>✕</span> 닫기
              </button>
            </div>
            <div ref={viewRef} className={`record-zoom__view ${zoomed ? "is-zoomed" : ""}`.trim()}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt={alt}
                width={width}
                height={height}
                className="record-zoom__full"
                style={zoomed ? { width: `${VIEW_ZOOM * 100}%`, maxWidth: "none", maxHeight: "none" } : undefined}
                onClick={(event) => {
                  const rect = event.currentTarget.getBoundingClientRect();
                  pendingFocus.current = {
                    x: (event.clientX - rect.left) / rect.width,
                    y: (event.clientY - rect.top) / rect.height,
                  };
                  setZoomed((value) => !value);
                }}
              />
            </div>
            <p className="record-zoom__help">
              {zoomed ? "손가락이나 스크롤로 옮겨 보세요. 다시 누르면 전체가 보입니다." : "사진을 누르면 그 부분이 더 크게 보입니다."}{" "}
              개인정보는 가린 사진입니다.
            </p>
          </div>
        ) : null}
      </dialog>
    </>
  );
}
