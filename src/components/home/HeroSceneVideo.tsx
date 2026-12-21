"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { HERO_SCENE_CLIPS } from "@/lib/home-hero-scene";

type Poster = { src: string; srcSet?: string };

/** 다음 영상과 겹쳐 바꾸는 시간(초). CSS .scene-media__video 전환 시간과 같다 */
const CROSSFADE_S = 0.7;

function subscribeMotion(onChange: () => void) {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

/** 움직임 줄이기·데이터 절약·느린 회선이면 영상을 받지 않고 첫 장면 사진만 둔다 */
function readAutoplayAllowed(): boolean {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (conn?.saveData || /^(slow-2g|2g|3g)$/.test(conn?.effectiveType ?? "")) return false;
  return true;
}

function PauseGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="6.5" y="5.5" width="3.6" height="13" rx="1.1" />
      <rect x="13.9" y="5.5" width="3.6" height="13" rx="1.1" />
    </svg>
  );
}

function PlayGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8.4 5.9v12.2c0 .7.8 1.1 1.4.7l8.9-6.1c.5-.4.5-1.1 0-1.4L9.8 5.2c-.6-.4-1.4 0-1.4.7Z" />
    </svg>
  );
}

/**
 * 첫 장면 배경 — 법무사 인사 → 강의 현장 → 부산MBC 인터뷰 영상을 겹쳐 바꾸며 이어 튼다.
 *
 * - 서버 HTML에는 첫 영상의 첫 프레임 사진만 있다(가장 큰 그림 LCP). 영상 파일은 브라우저에서 재생할 수 있을 때만 받는다.
 * - 다음 영상은 지금 영상이 절반쯤 지나면 미리 받고, 끝나기 0.7초 전에 함께 틀어 겹쳐 바꾼다.
 * - 멈춤 단추 하나가 영상과 아래 사진 띠(.hero-scene[data-paused])를 함께 멈춘다(움직이는 내용 5초 넘으면 멈출 수 있어야 함).
 * - 화면 밖으로 나가거나 탭이 숨으면 멈춘다.
 */
export function HeroSceneVideo({ posters }: { posters: Poster[] }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef<Array<HTMLVideoElement | null>>([]);
  const fillRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState<ReadonlySet<number>>(() => new Set());
  const [ready, setReady] = useState<ReadonlySet<number>>(() => new Set());
  const [userChoice, setUserChoice] = useState<boolean | null>(null);
  const [inView, setInView] = useState(true);
  const [pageVisible, setPageVisible] = useState(true);
  const switchingRef = useRef(false);

  const allowed = useSyncExternalStore(subscribeMotion, readAutoplayAllowed, () => false);
  const wantPlay = userChoice ?? allowed;
  const playing = wantPlay && inView && pageVisible;
  const count = HERO_SCENE_CLIPS.length;
  // 재생할 수 있으면 첫 영상은 바로 받는다. 나머지는 차례가 다가올 때(load)
  const isLoaded = (i: number) => (i === 0 && wantPlay) || loaded.has(i);

  const load = useCallback((i: number) => {
    setLoaded((prev) => (prev.has(i) ? prev : new Set(prev).add(i)));
  }, []);

  useEffect(() => {
    const onVis = () => setPageVisible(document.visibilityState === "visible");
    onVis();
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  useEffect(() => {
    const node = rootRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setInView(Boolean(entry?.isIntersecting)), {
      threshold: 0.15,
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // 사진 띠·최근 기록 줄도 같은 멈춤 상태를 따른다
  useEffect(() => {
    const scene = rootRef.current?.closest<HTMLElement>(".hero-scene");
    if (!scene) return;
    if (wantPlay) scene.removeAttribute("data-paused");
    else scene.setAttribute("data-paused", "");
  }, [wantPlay]);

  // 지금 영상 재생·멈춤
  useEffect(() => {
    const video = videoRefs.current[index];
    if (!video || !((index === 0 && wantPlay) || loaded.has(index))) return;
    if (playing) {
      void video.play().catch(() => undefined);
    } else {
      video.pause();
    }
  }, [index, loaded, playing, wantPlay]);

  const goNext = useCallback(() => {
    if (switchingRef.current) return;
    switchingRef.current = true;
    const next = (index + 1) % count;
    const nextVideo = videoRefs.current[next];
    load(next);
    if (nextVideo) {
      nextVideo.currentTime = 0;
      void nextVideo.play().catch(() => undefined);
    }
    const prev = index;
    setIndex(next);
    window.setTimeout(() => {
      const old = videoRefs.current[prev];
      if (old && prev !== next) {
        old.pause();
        old.currentTime = 0;
      }
      const fill = fillRefs.current[prev];
      if (fill) fill.style.transform = "scaleX(0)";
      switchingRef.current = false;
    }, CROSSFADE_S * 1000 + 80);
  }, [count, index, load]);

  // 진행 막대·다음 영상 미리 받기·겹쳐 바꾸기
  useEffect(() => {
    const video = videoRefs.current[index];
    if (!video) return;
    const onTime = () => {
      const duration = video.duration;
      if (!Number.isFinite(duration) || duration <= 0) return;
      const ratio = Math.min(1, video.currentTime / duration);
      const fill = fillRefs.current[index];
      if (fill) fill.style.transform = `scaleX(${ratio})`;
      if (ratio > 0.4) load((index + 1) % count);
      if (count > 1 && duration - video.currentTime <= CROSSFADE_S) goNext();
    };
    const onEnded = () => {
      if (count > 1) goNext();
      else {
        video.currentTime = 0;
        void video.play().catch(() => undefined);
      }
    };
    video.addEventListener("timeupdate", onTime);
    video.addEventListener("ended", onEnded);
    video.addEventListener("error", onEnded);
    return () => {
      video.removeEventListener("timeupdate", onTime);
      video.removeEventListener("ended", onEnded);
      video.removeEventListener("error", onEnded);
    };
  }, [count, goNext, index, load]);

  const markReady = (i: number) => {
    setReady((prev) => (prev.has(i) ? prev : new Set(prev).add(i)));
  };

  const poster = posters[0];

  return (
    <div ref={rootRef} className={`scene-media${playing ? " is-playing" : ""}`}>
      <div className="scene-media__frame" aria-hidden="true">
        {poster ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            className="scene-media__poster"
            src={poster.src}
            srcSet={poster.srcSet}
            sizes="(min-width: 64rem) 72vw, 100vw"
            alt=""
            fetchPriority="high"
            decoding="async"
            width={1280}
            height={720}
          />
        ) : null}
        {HERO_SCENE_CLIPS.map((clip, i) => (
          <video
            key={clip.src}
            ref={(node) => {
              videoRefs.current[i] = node;
            }}
            className={`scene-media__video${i === index ? " is-active" : ""}${ready.has(i) ? " is-ready" : ""}`}
            src={isLoaded(i) ? clip.src : undefined}
            poster={posters[i]?.src}
            muted
            playsInline
            preload={isLoaded(i) ? "auto" : "none"}
            disablePictureInPicture
            disableRemotePlayback
            tabIndex={-1}
            onPlaying={() => markReady(i)}
          />
        ))}
      </div>

      <div className="scene-reel">
        <button
          type="button"
          className="scene-reel__toggle"
          aria-pressed={!wantPlay}
          aria-label={wantPlay ? "배경 영상과 사진 띠 멈추기" : "배경 영상과 사진 띠 다시 움직이기"}
          onClick={() => setUserChoice(!wantPlay)}
        >
          {wantPlay ? <PauseGlyph /> : <PlayGlyph />}
        </button>
        <ol className="scene-reel__list" aria-hidden="true">
          {HERO_SCENE_CLIPS.map((clip, i) => (
            <li key={clip.src} className={`scene-reel__item${i === index ? " is-on" : ""}`}>
              <span className="scene-reel__bar">
                <span
                  className="scene-reel__fill"
                  ref={(node) => {
                    fillRefs.current[i] = node;
                  }}
                />
              </span>
              <span className="scene-reel__label">{clip.label}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
