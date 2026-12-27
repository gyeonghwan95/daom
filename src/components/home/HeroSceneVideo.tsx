"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { HERO_SCENE_CLIPS } from "@/lib/home-hero-scene";

type Poster = { src: string; srcSet?: string; mobileSrc: string; mobileSrcSet?: string };

/** 이보다 좁으면 휴대폰용으로 따로 자른 영상·사진을 쓴다(globals.css 첫 장면 데스크톱 배치와 같은 기준) */
const NARROW = "(max-width: 63.999rem)";

function subscribeNarrow(onChange: () => void) {
  const media = window.matchMedia(NARROW);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

/** 다음 영상과 겹쳐 바꾸는 시간(초). CSS .scene-media__video 전환 시간과 같다 */
const CROSSFADE_S = 0.7;
/** 장면이 바뀔 때 사진 띠가 넘어가는 장수 */
const STRIP_STEP = 2;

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
 * 첫 장면 배경 — 상담 → 서류 작성 → 법원 업무 → 강의 → MBC 출연 영상을 겹쳐 바꾸며 이어 튼다.
 *
 * - 서버 HTML에는 첫 영상의 첫 프레임 사진만 있다(가장 큰 그림 LCP). 영상 파일은 브라우저에서 재생할 수 있을 때만 받는다.
 * - 다음 영상은 지금 영상이 절반쯤 지나면 미리 받고, 끝나기 0.7초 전에 함께 틀어 겹쳐 바꾼다.
 * - 장면 이름은 단추다 — 누르면 그 영상을 처음부터 틀고, 끝나면 다음 장면으로 이어진다(멈춘 상태였으면 다시 움직인다).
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
  /** 겹쳐 바꾸는 중이면 정리 예약 번호, 아니면 0 */
  const switchTimerRef = useRef(0);
  const sceneRef = useRef(0);

  const allowed = useSyncExternalStore(subscribeMotion, readAutoplayAllowed, () => false);
  const narrow = useSyncExternalStore(subscribeNarrow, () => window.matchMedia(NARROW).matches, () => false);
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

  // 최근 기록 줄도 같은 멈춤 상태를 따른다
  useEffect(() => {
    const scene = rootRef.current?.closest<HTMLElement>(".hero-scene");
    if (!scene) return;
    if (wantPlay) scene.removeAttribute("data-paused");
    else scene.setAttribute("data-paused", "");
  }, [wantPlay]);

  // 장면이 바뀌면 아래 활동 사진 띠도 같은 박자로 넘어간다(데스크톱). 마우스를 올려 보고 있을 때는 두고, 끝에 닿으면 처음으로
  useEffect(() => {
    if (sceneRef.current === index) return;
    sceneRef.current = index;
    if (narrow) return;
    const strip = rootRef.current?.closest(".hero-scene")?.querySelector<HTMLElement>(".scene-strip__viewport");
    const item = strip?.querySelector<HTMLElement>(".scene-strip__item");
    if (!strip || !item || strip.matches(":hover")) return;
    const atEnd = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 8;
    const step = (item.offsetWidth + parseFloat(getComputedStyle(item).marginRight)) * STRIP_STEP;
    strip.scrollTo({ left: atEnd ? 0 : strip.scrollLeft + step, behavior: "smooth" });
  }, [index, narrow]);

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

  const goTo = useCallback(
    (next: number) => {
      const nextVideo = videoRefs.current[next];
      load(next);
      if (nextVideo) {
        nextVideo.currentTime = 0;
        void nextVideo.play().catch(() => undefined);
      }
      setIndex(next);
      // 겹치는 시간이 지나면 보이지 않는 영상은 모두 멈추고 처음으로 — 연달아 눌러도 마지막에 고른 것만 남는다
      window.clearTimeout(switchTimerRef.current);
      switchTimerRef.current = window.setTimeout(() => {
        switchTimerRef.current = 0;
        videoRefs.current.forEach((video, i) => {
          if (!video || i === next) return;
          video.pause();
          if (video.currentTime > 0) video.currentTime = 0;
        });
      }, CROSSFADE_S * 1000 + 80);
      fillRefs.current.forEach((fill) => {
        if (fill) fill.style.transform = "scaleX(0)";
      });
    },
    [load],
  );

  useEffect(() => () => window.clearTimeout(switchTimerRef.current), []);

  const goNext = useCallback(() => {
    if (switchTimerRef.current) return;
    goTo((index + 1) % count);
  }, [count, goTo, index]);

  const pickScene = (i: number) => {
    setUserChoice(true);
    goTo(i);
  };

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
    <>
    <div ref={rootRef} className={`scene-media${playing ? " is-playing" : ""}`}>
      <div className="scene-media__frame" aria-hidden="true">
        {poster ? (
          <picture>
            <source media={NARROW} srcSet={poster.mobileSrcSet ?? poster.mobileSrc} sizes="100vw" />
            <img
              className="scene-media__poster"
              src={poster.src}
              srcSet={poster.srcSet}
              sizes="72vw"
              alt=""
              fetchPriority="high"
              decoding="async"
              width={1440}
              height={960}
            />
          </picture>
        ) : null}
        {HERO_SCENE_CLIPS.map((clip, i) => (
          <video
            key={clip.src}
            ref={(node) => {
              videoRefs.current[i] = node;
            }}
            className={`scene-media__video${i === index ? " is-active" : ""}${ready.has(i) ? " is-ready" : ""}`}
            src={isLoaded(i) ? (narrow ? clip.mobileSrc : clip.src) : undefined}
            poster={isLoaded(i) ? (narrow ? posters[i]?.mobileSrc : posters[i]?.src) : undefined}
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
    </div>

      {/* 그늘(.hero-scene__shade) 위에 있어야 글자가 흐려지지 않는다 — 영상 칸 밖에 둔다 */}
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
        <ol className="scene-reel__list" aria-label="배경 영상 고르기">
          {HERO_SCENE_CLIPS.map((clip, i) => (
            <li key={clip.src} className={`scene-reel__item${i === index ? " is-on" : ""}`}>
              <button
                type="button"
                className="scene-reel__pick"
                aria-label={`${clip.label} 영상 보기`}
                aria-current={i === index ? "true" : undefined}
                onClick={() => pickScene(i)}
              >
                <span className="scene-reel__bar">
                  <span
                    className="scene-reel__fill"
                    ref={(node) => {
                      fillRefs.current[i] = node;
                    }}
                  />
                </span>
                <span className="scene-reel__label">{clip.label}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </>
  );
}
