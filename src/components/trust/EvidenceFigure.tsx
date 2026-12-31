import { RecordZoom } from "@/components/trust/RecordZoom";
import { encodePublicSrc } from "@/lib/encode-public-src";

type EvidenceFigureProps = {
  src: string;
  alt: string;
  title: string;
  /** 사진에서 직접 읽을 수 있는 사실만 적는다 */
  body: string;
  width: number;
  height: number;
  /** 섹션 안에서는 h3, 섹션 사이에 혼자 놓일 때는 p */
  titleAs?: "h3" | "p";
};

/**
 * 실제 업무 서류 한 장과 설명 — 사진 위에 문구를 얹지 않아 법원 이름과 '대리인 법무사 안윤정'을 그대로 읽을 수 있다(2026-12-31).
 * 눌러서 크게 볼 수 있고(RecordZoom), 스크롤 전에도 낮은 우선순위로 미리 받는다.
 */
export function EvidenceFigure({ src, alt, title, body, width, height, titleAs: Title = "h3" }: EvidenceFigureProps) {
  return (
    <figure className="overflow-hidden rounded-2xl border border-navy/10 bg-white sm:grid sm:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] sm:items-center">
      <div className="p-3 pb-0 sm:h-full sm:p-0">
        <RecordZoom
          src={encodePublicSrc(src)}
          alt={alt}
          label={title}
          width={width}
          height={height}
          eager
          className="rounded-xl sm:h-full sm:rounded-none"
          imgClassName="block aspect-[4/3] h-auto w-full object-cover sm:h-full"
        />
      </div>
      <figcaption className="px-5 pb-5 pt-4 sm:px-6 sm:py-6">
        <Title className="text-balance text-[1.05rem] font-bold leading-snug text-navy sm:text-lg">{title}</Title>
        <p className="mt-2 text-[0.95rem] leading-relaxed text-navy/80">{body}</p>
      </figcaption>
    </figure>
  );
}
