import Image from "next/image";
import { encodePublicSrc } from "@/lib/encode-public-src";

type ContentWidthFigureProps = {
  src: string;
  alt: string;
  width: number;
  height: number;
  caption?: string;
  className?: string;
};

/** 본문 열과 같은 폭의 사진. 제목·본문보다 좁은 가운데 정렬 그림을 두지 않는다. */
export function ContentWidthFigure({
  src,
  alt,
  width,
  height,
  caption,
  className = "",
}: ContentWidthFigureProps) {
  return (
    <figure className={`w-full ${className}`.trim()}>
      <div
        className="relative w-full overflow-hidden rounded-2xl border border-beige-dark bg-beige/40"
        style={{ aspectRatio: `${width} / ${height}` }}
      >
        <Image
          src={encodePublicSrc(src)}
          alt={alt}
          fill
          quality={72}
          className="object-cover"
          sizes="(max-width: 64rem) 100vw, 56rem"
        />
      </div>
      {caption ? (
        <figcaption className="mt-2 text-center text-xs leading-relaxed text-navy/60">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}
