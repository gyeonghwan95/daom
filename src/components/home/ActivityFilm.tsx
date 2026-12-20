import Link from "next/link";
import type { ActivityPhoto } from "@/lib/activity-orbit";

type ActivityFilmProps = {
  photos: ActivityPhoto[];
  total: number;
};

/**
 * 휴대폰·태블릿 '활동 필름' — 손가락으로 넘기는 사진 띠. 지원 브라우저에서는 CSS 스크롤 연동 애니메이션
 * (animation-timeline: view(inline))으로 가운데 사진은 정면, 양옆은 기울어진 3D 넘김처럼 보인다.
 * 자바스크립트 없이 동작하고, 지원하지 않는 브라우저에서는 평범한 넘김 띠로 보인다. 데스크톱(3D 무대)에서는 숨긴다.
 */
export function ActivityFilm({ photos, total }: ActivityFilmProps) {
  return (
    <div className="activity-film" aria-labelledby="activity-film-title">
      <div className="activity-film__head">
        <p id="activity-film-title" className="activity-film__title">
          현장 활동 <strong>{total}</strong>
          <span>건의 기록 중 최근 사진</span>
        </p>
        <Link href="/about#timeline" className="activity-film__more">
          전체 기록 →
        </Link>
      </div>
      <ul className="activity-film__track">
        {photos.map((photo) => (
          <li key={photo.key} className="activity-film__item">
            <Link href={photo.href} className={`activity-film__card tl-item--${photo.kind}`}>
              <span className="activity-film__media">
                {/* eslint-disable-next-line @next/next/no-img-element -- 빌드 때 만든 WebP 파생본을 그대로 쓴다 */}
                <img
                  src={photo.thumb}
                  srcSet={`${photo.thumb} 384w, ${photo.thumbLarge} 640w`}
                  sizes="70vw"
                  alt={photo.alt}
                  loading="lazy"
                  decoding="async"
                  width={384}
                  height={256}
                />
                <span className="activity-film__kind">{photo.kindLabel}</span>
              </span>
              <span className="activity-film__text">
                <span className="activity-film__name">{photo.title}</span>
                <span className="activity-film__meta">{photo.meta}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
