import Link from "next/link";
import { getActivityPhotos } from "@/lib/activity-orbit";

/**
 * 첫 장면 아래 '활동 사진 띠' — 강의·위촉·언론 등 활동 사진이 천천히 흐른다.
 *
 * - 띠 전체가 링크 하나(연도별 활동 기록). 사진마다 누를 곳을 만들지 않아 첫 화면 누를 것이 늘지 않는다.
 * - 같은 줄을 한 번 더 이어 붙여(aria-hidden) 끊김 없이 돈다. 마우스를 올리거나 초점이 오면 멈추고,
 *   움직임 줄이기 설정이나 멈춤 단추(.hero-scene[data-paused])면 멈춘 채 옆으로 밀어 볼 수 있다.
 * - 사진은 가장 작은 파생본(256px)을 느리게 받는다.
 */
export function HeroActivityStrip({ count = 24 }: { count?: number }) {
  const photos = getActivityPhotos(count);
  if (photos.length === 0) return null;
  const loop = [...photos, ...photos];

  return (
    <Link
      href="/about#timeline"
      className="scene-strip"
      aria-label={`활동 기록 사진 ${photos.length}장 — 연도별 활동 기록 보기`}
      style={{ ["--strip-count" as string]: photos.length }}
    >
      <span className="scene-strip__label" aria-hidden="true">
        <span className="scene-strip__label-kicker">활동 기록</span>
        <span className="scene-strip__label-count">
          사진 <strong>{photos.length}</strong>장
        </span>
        <span className="scene-strip__label-go">전체 보기 →</span>
      </span>
      <span className="scene-strip__viewport" aria-hidden="true">
        <span className="scene-strip__track">
          {loop.map((photo, i) => (
            <span key={`${photo.key}-${i}`} className="scene-strip__item">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.thumbSmall} alt="" loading="lazy" decoding="async" fetchPriority="low" width={256} height={171} />
              <span className="scene-strip__kind">{photo.kindLabel}</span>
            </span>
          ))}
        </span>
      </span>
    </Link>
  );
}
