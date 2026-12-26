import type { CSSProperties } from "react";
import Image from "next/image";
import { encodePublicSrc } from "@/lib/encode-public-src";

type LeadPhotoProps = {
  photo: { src: string; desc: string; y: number };
};

/**
 * 페이지 첫 사진 — 휴대폰은 3:2 전체, PC는 2:1 → 5:2로 넓게 잘라 틀을 가득 채운다(양옆 흐린 배경 없음).
 * y는 사진마다 얼굴이 잘리지 않게 미리 구해 둔 세로 위치다(scripts/premium-thumbnails/lead-sources.mjs).
 */
export function LeadPhoto({ photo }: LeadPhotoProps) {
  return (
    <figure className="lead-photo" style={{ "--lead-y": `${photo.y}%` } as CSSProperties}>
      <Image
        src={encodePublicSrc(photo.src)}
        alt={photo.desc}
        width={1600}
        height={1067}
        loading="eager"
        fetchPriority="high"
        sizes="(max-width: 48rem) 100vw, 58rem"
        className="lead-photo__img"
      />
      {/* 같은 글이 alt에 있어 화면 낭독기에는 한 번만 읽힌다 */}
      <figcaption className="lead-photo__cap" aria-hidden="true">
        {photo.desc}
      </figcaption>
    </figure>
  );
}
