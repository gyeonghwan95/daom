"use client";

import { useState } from "react";
import Image from "next/image";
import { encodePublicSrc } from "@/lib/encode-public-src";
import type {
  ArticleVisualAspect,
  ArticleVisualOverlayPosition,
  ArticleVisualPlacement,
  ArticleVisualTone,
} from "@/lib/article-visuals/types";

/**
 * 본문 중간 사진은 높이를 많이 차지하면 읽는 흐름만 끊는다. 지정 비율과 무관하게 모바일 16:9, PC 5:2로 넓게 보여
 * 차지하는 높이를 줄인다(894px 폭 기준 596px → 358px). 잘리는 부분은 사진별 focusY로 맞춘다.
 */
const WIDE_FRAME = "aspect-[16/9] md:aspect-[5/2]";
const ASPECT_CLASS: Record<ArticleVisualAspect, string> = {
  "16:9": WIDE_FRAME,
  "3:2": WIDE_FRAME,
  "4:3": WIDE_FRAME,
  "2:1": WIDE_FRAME,
};

const OBJECT_POS: Record<string, string> = {
  center: "object-center",
  left: "object-left",
  right: "object-right",
  top: "object-top",
  bottom: "object-bottom",
  face: "object-[center_20%]",
};

const OVERLAY_POS: Record<ArticleVisualOverlayPosition, string> = {
  left: "items-end justify-start text-left",
  center: "items-end justify-center text-center",
  right: "items-end justify-end text-right",
};

/** 서버에서 고른 사진의 표시 정보만 받는다 — 사진 목록·페이지 배치표는 클라이언트 JS에 싣지 않는다. */
export type ArticleVisualFigureAsset = {
  src: string;
  overlaySafe0?: ArticleVisualOverlayPosition;
  focusY?: number;
  mobileFocus: string;
};

type ArticleVisualFigureProps = {
  placement: ArticleVisualPlacement;
  asset: ArticleVisualFigureAsset;
  className?: string;
};

function resolveTone(tone: ArticleVisualTone | undefined): "dark" | "light" {
  if (tone === "light") return "light";
  return "dark";
}

/**
 * 본문 중간 시각 요소.
 * 원본 파일에 문구를 굽지 않고 HTML 오버레이로 표시한다. 이미지를 못 불러오면 문구만 있는 대체 칸을 보인다.
 */
export function ArticleVisualFigure({ placement, asset, className = "" }: ArticleVisualFigureProps) {
  const [failed, setFailed] = useState(false);

  const src = asset.src;
  const aspect = placement.aspectRatio ?? "3:2";
  const overlayPos = placement.overlayPosition ?? asset.overlaySafe0 ?? "left";
  const tone = resolveTone(placement.tone);
  const objectPos =
    asset.focusY === undefined ? (OBJECT_POS[asset.mobileFocus] ?? OBJECT_POS.center) : "";
  const objectStyle =
    asset.focusY === undefined ? undefined : { objectPosition: `center ${asset.focusY}%` };

  if (failed) {
    return (
      <figure
        className={`my-6 md:my-8 overflow-hidden rounded-xl border border-beige-dark bg-beige/40 ${className}`.trim()}
      >
        <div
          className={`${ASPECT_CLASS[aspect]} flex items-center justify-center px-4`}
        >
          <p className="body-text text-center text-sm text-navy/60">
            {placement.overlayText ?? "관련 안내 이미지"}
          </p>
        </div>
        {placement.caption ? (
          <figcaption className="border-t border-beige-dark px-4 py-2.5 text-sm text-navy/65">
            {placement.caption}
          </figcaption>
        ) : null}
      </figure>
    );
  }

  // 문구가 놓이는 쪽만 짙게 — 모바일은 아래에서 위로, PC는 문구 쪽 옆에서 가운데로 사라진다(인물·서류가 덮이지 않게)
  const sideGradient =
    overlayPos === "right"
      ? "md:bg-gradient-to-l"
      : overlayPos === "center"
        ? "md:bg-gradient-to-t"
        : "md:bg-gradient-to-r";
  const gradient =
    tone === "dark"
      ? `bg-gradient-to-t from-[#0a1320]/90 via-[#0a1320]/45 to-transparent ${sideGradient} md:from-[#0a1320]/88 md:via-[#0a1320]/35`
      : "bg-gradient-to-t from-white/70 via-white/20 to-transparent";
  const textClass =
    tone === "dark"
      ? "text-white [text-shadow:0_2px_12px_rgba(10,19,32,0.55)]"
      : "text-navy";
  const alignRight = overlayPos === "right";

  return (
    <figure
      className={`my-6 md:my-8 overflow-hidden rounded-xl border border-beige-dark bg-white shadow-sm ${className}`.trim()}
    >
      <div className={`relative w-full overflow-hidden ${ASPECT_CLASS[aspect]}`}>
        <Image
          src={encodePublicSrc(src)}
          alt={placement.alt}
          fill
          sizes="(max-width: 768px) 100vw, 820px"
          className={`object-cover ${objectPos}`.trim()}
          style={objectStyle}
          loading={placement.priority ? "eager" : "lazy"}
          priority={placement.priority === true}
          quality={72}
          decoding="async"
          onError={() => setFailed(true)}
        />
        {placement.overlayText ? (
          <div
            className={`pointer-events-none absolute inset-0 flex px-4 pb-4 pt-12 sm:px-6 sm:pb-5 md:px-9 md:pb-8 ${gradient} ${OVERLAY_POS[overlayPos]}`}
          >
            <div className="max-w-[88%] sm:max-w-[72%] md:max-w-[56%]">
              <span
                aria-hidden="true"
                className={`mb-2.5 block h-[2px] w-9 bg-[#d6b77a] md:mb-3 md:w-11 ${alignRight ? "ml-auto" : overlayPos === "center" ? "mx-auto" : ""}`}
              />
              {placement.eyebrow ? (
                <p className="mb-1.5 text-[0.7rem] font-medium tracking-[0.08em] text-[#ecd9ad] [text-shadow:0_1px_8px_rgba(10,19,32,0.6)] md:mb-2 md:text-[0.78rem]">
                  {placement.eyebrow}
                </p>
              ) : null}
              <p
                className={`text-[1.08rem] font-bold leading-[1.38] tracking-[-0.015em] [word-break:keep-all] sm:text-[1.35rem] md:text-[1.6rem] ${textClass}`}
              >
                {placement.overlayText}
              </p>
            </div>
          </div>
        ) : null}
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-white/10" />
      </div>
      {placement.caption ? (
        <figcaption className="border-t border-beige-dark bg-cream/80 px-4 py-2.5 text-sm leading-relaxed text-navy/70">
          {placement.caption}
        </figcaption>
      ) : null}
    </figure>
  );
}
