import type { CSSProperties } from "react";
import Image from "next/image";
import { preload } from "react-dom";
import pageThumbWebp from "@/generated/page-thumb-webp.json";
import { encodePublicSrc } from "@/lib/encode-public-src";
import { optimizedImageSrc } from "@/lib/image-variants";

/** scripts/optimize-images.mjs가 같은 해상도 WebP를 만든 대표 썸네일(og-pages) 원본 경로 */
const PAGE_THUMB_WEBP = new Set<string>(pageThumbWebp);

/** /image/og-pages/x.jpg → /_img/image/og-pages/x.webp (인코딩된 주소). 없으면 null */
function pageThumbWebpSrc(src: string): string | null {
  let key: string;
  try {
    key = decodeURIComponent(src.split(/[?#]/)[0]);
  } catch {
    return null;
  }
  if (!PAGE_THUMB_WEBP.has(key)) return null;
  return encodePublicSrc(`/_img${key.replace(/\.(jpe?g|png)$/i, "")}.webp`);
}

type MediaFrameProps = {
  src: string;
  alt: string;
  width: number;
  height: number;
  priority?: boolean;
  quality?: number;
  sizes?: string;
  className?: string;
};

/**
 * 페이지 첫 이미지 틀 — 원본을 자르지 않는다.
 * 모바일: 원본 비율 그대로 폭 전체. PC: 넓은 틀(16:9 → 넓은 화면 2:1) 가운데에 원본 비율로 두고
 * 양옆은 같은 사진을 흐리게 깐 CSS 배경으로 채운다(두 번째 <img>를 만들지 않는다).
 * 틀 비율이 고정이라 이미지가 늦게 와도 아래 내용이 밀리지 않는다.
 *
 * 2026-12-06: og-pages 대표 썸네일은 <picture>로 같은 해상도 WebP(평균 35% 가벼움)를 먼저 고르게 한다.
 * img src·크기·alt·class는 원본 JPG 그대로라 화면·이미지 색인 주소·og:image는 바뀌지 않는다.
 */
export function MediaFrame({
  src,
  alt,
  width,
  height,
  priority = false,
  quality,
  sizes = "(max-width: 48rem) 100vw, 40rem",
  className = "",
}: MediaFrameProps) {
  const encoded = encodePublicSrc(src);
  const webp = pageThumbWebpSrc(encoded);
  // 흐린 배경은 작은 파생본이면 충분하다(없으면 본 이미지와 같은 주소라 캐시를 같이 쓴다)
  const backdrop = webp ?? optimizedImageSrc(encoded, 384);
  const style = {
    "--media-ratio": `${width} / ${height}`,
    "--media-bg": `url("${backdrop}")`,
  } as CSSProperties;

  if (webp) {
    // WebP를 지원하는 브라우저는 이 preload를 그대로 쓰고, 지원하지 않으면 type을 보고 건너뛴다
    if (priority) preload(webp, { as: "image", type: "image/webp", fetchPriority: "high" });
    return (
      <div className={`media-frame ${className}`.trim()} style={style}>
        <picture>
          <source type="image/webp" srcSet={webp} />
          {/* 원본 주소를 img src로 유지하려고 next/image 대신 picture를 쓴다 */}
          <img
            src={encoded}
            alt={alt}
            width={width}
            height={height}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            decoding="async"
            className="media-frame__img"
            style={{ color: "transparent" }}
          />
        </picture>
      </div>
    );
  }

  return (
    <div className={`media-frame ${className}`.trim()} style={style}>
      <Image
        src={encoded}
        alt={alt}
        width={width}
        height={height}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        quality={quality}
        sizes={sizes}
        className="media-frame__img"
      />
    </div>
  );
}
