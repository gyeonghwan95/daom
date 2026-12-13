"use client";

import {
  useCallback,
  useEffect,
  useId,
  useSyncExternalStore,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import Image from "next/image";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { optimizedImageSrc } from "@/lib/image-variants";
import {
  HOME_HERO_SLIDE_MS,
  HOME_HERO_VIDEO_MAX_MS,
  homeHeroMediaPlaylist,
  type HomeHeroMediaItem,
} from "@/lib/home-hero-media";

const PLAYLIST = homeHeroMediaPlaylist;
const FIRST_IMAGE_INDEX = PLAYLIST.findIndex((item) => item.kind === "image");
/** 미디어 이벤트가 없어도 다음 장으로 넘긴다. ended보다 약간 뒤에 둔다. */
const VIDEO_WATCHDOG_MS = HOME_HERO_VIDEO_MAX_MS + 800;

function PlayGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="home-hero-stage__glyph">
      <path d="M8.2 5.7v12.6c0 .7.8 1.1 1.4.7l9.2-6.3c.5-.4.5-1.1 0-1.5L9.6 5c-.6-.4-1.4 0-1.4.7Z" />
    </svg>
  );
}

function PauseGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="home-hero-stage__glyph">
      <rect x="6.4" y="5.2" width="3.6" height="13.6" rx="1.1" />
      <rect x="14" y="5.2" width="3.6" height="13.6" rx="1.1" />
    </svg>
  );
}

function NudgeGlyph({ dir }: { dir: "prev" | "next" }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="home-hero-stage__nudge-icon">
      {dir === "prev" ? (
        <path
          d="M14.5 6.5 9 12l5.5 5.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M9.5 6.5 15 12l-5.5 5.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

function VideoBadge() {
  return (
    <span className="home-hero-stage__kind" aria-hidden="true">
      <svg viewBox="0 0 24 24">
        <path d="M8.4 6.4v11.2c0 .6.7 1 1.2.6l8.2-5.6c.5-.3.5-1 0-1.3L9.6 5.8c-.5-.4-1.2 0-1.2.6Z" />
      </svg>
    </span>
  );
}

function itemPoster(item: HomeHeroMediaItem): string {
  if (item.kind === "image") return item.src;
  return item.poster;
}

const VIDEO_MAX_S = HOME_HERO_VIDEO_MAX_MS / 1000;

function videoWindow(item: HomeHeroMediaItem, duration: number) {
  const start = item.kind === "video" ? (item.startSeconds ?? 0) : 0;
  const maxEnd = start + VIDEO_MAX_S;
  const naturalEnd =
    Number.isFinite(duration) && duration > 0 ? duration : maxEnd;
  const clipEnd =
    item.kind === "video" && item.endSeconds && item.endSeconds > start
      ? item.endSeconds
      : naturalEnd;
  return { start, end: Math.min(naturalEnd, clipEnd, maxEnd) };
}

function videoProgressRatio(node: HTMLVideoElement, item: HomeHeroMediaItem) {
  if (item.kind !== "video") return 0;
  const { start, end } = videoWindow(item, node.duration);
  const span = Math.max(end - start, 0.001);
  return Math.min(1, Math.max(0, (node.currentTime - start) / span));
}

function StageVisual({
  item,
  active,
  warmed,
  loadMedia,
  playing,
  priority,
  onComplete,
  onProgress,
}: {
  item: HomeHeroMediaItem;
  active: boolean;
  warmed: boolean;
  /** 이 슬라이드의 이미지를 받을지. 첫 로드에는 지금·다음 슬라이드만, 페이지가 한가해지면 전부. */
  loadMedia: boolean;
  playing: boolean;
  priority: boolean;
  onComplete?: () => void;
  onProgress?: (ratio: number) => void;
}) {
  const fileRef = useRef<HTMLVideoElement>(null);
  const completeRef = useRef(onComplete);
  const progressRef = useRef(onProgress);
  const playingRef = useRef(playing);
  const finishedRef = useRef(false);

  useEffect(() => {
    completeRef.current = onComplete;
    progressRef.current = onProgress;
    playingRef.current = playing;
  }, [onComplete, onProgress, playing]);

  useEffect(() => {
    if (!active || item.kind !== "video") return;

    const node = fileRef.current;
    if (!node) return;

    finishedRef.current = false;
    const start = item.startSeconds ?? 0;
    let retryTimer = 0;
    let retries = 0;

    const reportProgress = () => {
      progressRef.current?.(videoProgressRatio(node, item));
    };

    const finish = () => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      window.clearTimeout(retryTimer);
      progressRef.current?.(1);
      node.pause();
      completeRef.current?.();
    };

    const tryPlay = () => {
      if (finishedRef.current || !playingRef.current) return;
      void node.play().then(() => {
        retries = 0;
      }).catch(() => {
        if (finishedRef.current || !playingRef.current || retries >= 10) return;
        retries += 1;
        retryTimer = window.setTimeout(tryPlay, 140);
      });
    };

    const onLoaded = () => {
      if (start > 0 && Math.abs(node.currentTime - start) > 0.2) {
        node.currentTime = start;
        return;
      }
      reportProgress();
      tryPlay();
    };
    const onTimeUpdate = () => {
      const { end } = videoWindow(item, node.duration);
      if (node.currentTime >= end - 0.05) {
        finish();
        return;
      }
      reportProgress();
    };
    const onPlaying = () => {
      retries = 0;
    };

    node.addEventListener("loadedmetadata", onLoaded);
    node.addEventListener("canplay", tryPlay);
    node.addEventListener("seeked", tryPlay);
    node.addEventListener("playing", onPlaying);
    node.addEventListener("timeupdate", onTimeUpdate);
    node.addEventListener("ended", finish);
    node.addEventListener("error", finish);
    if (node.readyState >= 1) onLoaded();
    if (node.readyState >= 2) tryPlay();

    return () => {
      window.clearTimeout(retryTimer);
      node.removeEventListener("loadedmetadata", onLoaded);
      node.removeEventListener("canplay", tryPlay);
      node.removeEventListener("seeked", tryPlay);
      node.removeEventListener("playing", onPlaying);
      node.removeEventListener("timeupdate", onTimeUpdate);
      node.removeEventListener("ended", finish);
      node.removeEventListener("error", finish);
    };
  }, [active, item]);

  useEffect(() => {
    if (item.kind !== "video") return;
    const node = fileRef.current;
    if (!node) return;
    if (active && playing) {
      void node.play().catch(() => undefined);
      return;
    }
    node.pause();
  }, [active, item, playing]);

  const imageLayer = () => (
    <Image
      src={item.src}
      alt=""
      fill
      priority={priority}
      quality={80}
      sizes="100vw"
      className="home-hero-stage__media home-hero-stage__media--fit"
    />
  );

  // 배경 레이어는 22~32px로 흐리게 깔리므로 큰 원본이 필요 없다
  const fillLayer = loadMedia ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={optimizedImageSrc(itemPoster(item), 640)}
      alt=""
      loading={warmed ? undefined : "lazy"}
      decoding="async"
      className="home-hero-stage__media home-hero-stage__media--fill"
    />
  ) : null;

  if (item.kind === "image") {
    return (
      <>
        <div className="home-hero-stage__fill" aria-hidden>
          {fillLayer}
        </div>
        <div className="home-hero-stage__fit">{loadMedia ? imageLayer() : null}</div>
      </>
    );
  }

  return (
    <>
      <div className="home-hero-stage__fill" aria-hidden>
        {fillLayer}
      </div>
      <div className="home-hero-stage__fit">
        {/* 영상 파일은 재생 차례가 된 슬라이드만 받는다. 다음 차례는 포스터만 미리 둔다 */}
        {!active && warmed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={optimizedImageSrc(item.poster, 1280)}
            alt=""
            decoding="async"
            className="home-hero-stage__media home-hero-stage__media--fit"
          />
        ) : null}
        {active ? (
          <video
            ref={fileRef}
            className="home-hero-stage__media home-hero-stage__media--fit home-hero-stage__file-video"
            src={item.src}
            poster={optimizedImageSrc(item.poster, 1280)}
            muted
            playsInline
            // 서버 HTML이 모든 기기에 같은 값을 갖도록 항상 metadata. 재생이 시작되면(play) 브라우저가 필요한 만큼 받는다.
            preload="metadata"
            disablePictureInPicture
            disableRemotePlayback
            controlsList="nodownload nofullscreen noremoteplayback"
            tabIndex={-1}
            aria-hidden
            onContextMenu={(event) => event.preventDefault()}
          />
        ) : null}
      </div>
    </>
  );
}

function subscribeAutoplayPreference(onChange: () => void) {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

/**
 * 움직임 줄이기, 데이터 절약 모드, 느린 회선(2G·3G)에서는 영상을 자동으로 받지 않고 포스터만 보여 준다.
 * 재생 버튼을 누르면 그때부터 받는다. (홈 영상 약 0.5MB가 첫 로드에 같이 받아지던 것을 피한다)
 */
function readAutoplayAllowed(): boolean {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (conn?.saveData || /^(slow-2g|2g|3g)$/.test(conn?.effectiveType ?? "")) return false;
  return true;
}

export function HeroStage() {
  const reduced = useReducedMotion();
  const labelId = useId();
  const [index, setIndex] = useState(0);
  // 자동 재생 여부: 서버 HTML은 항상 '재생'으로 그리고, 브라우저에서 설정을 읽어 바로 맞춘다.
  // 첫 상태를 useState 초기값으로 브라우저 설정에서 정하면 움직임 줄이기 사용자에게 하이드레이션 오류가 났다(2026-12-12 점검).
  const autoplayAllowed = useSyncExternalStore(
    subscribeAutoplayPreference,
    readAutoplayAllowed,
    () => true,
  );
  // 사용자가 재생/정지를 직접 누르면 그 선택을 따른다.
  const [userChoice, setUserChoice] = useState<boolean | null>(null);
  const userPlaying = userChoice ?? autoplayAllowed;
  const [pageVisible, setPageVisible] = useState(true);
  // 슬라이드 13장이 화면 같은 자리에 겹쳐 있어 loading="lazy"가 듣지 않았다(첫 로드에 약 0.7MB).
  // 첫 화면은 지금·다음 슬라이드만 받고, 페이지가 한가해진 뒤 나머지를 받아 둬서 썸네일로 건너뛰어도 바로 보이게 한다.
  const [warmAll, setWarmAll] = useState(false);
  useEffect(() => {
    let idleId: number | undefined;
    const timer = window.setTimeout(() => {
      if ("requestIdleCallback" in window) {
        idleId = window.requestIdleCallback(() => setWarmAll(true), { timeout: 3000 });
      } else {
        setWarmAll(true);
      }
    }, 4000);
    return () => {
      window.clearTimeout(timer);
      if (idleId !== undefined && "cancelIdleCallback" in window) window.cancelIdleCallback(idleId);
    };
  }, []);
  const fillRef = useRef<HTMLSpanElement>(null);
  const elapsedRef = useRef(0);
  const advancingRef = useRef(false);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const listRef = useRef<HTMLUListElement>(null);
  const [overflow, setOverflow] = useState({ left: false, right: false });

  const stageRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  const current = PLAYLIST[index] ?? PLAYLIST[0];
  const isPlaying = userPlaying && pageVisible && inView && PLAYLIST.length > 1;

  useEffect(() => {
    const onVis = () => setPageVisible(document.visibilityState === "visible");
    onVis();
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  // 홈 다음 섹션으로 넘어가면 보이지 않는 영상을 계속 받지 않게 멈춘다
  useEffect(() => {
    const node = stageRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(Boolean(entry?.isIntersecting)),
      { threshold: 0.2 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    advancingRef.current = false;
  }, [index]);

  const resetFill = useCallback(() => {
    elapsedRef.current = 0;
    if (fillRef.current) fillRef.current.style.transform = "scaleX(0)";
  }, []);

  const goTo = useCallback((next: number, resume = true) => {
    const length = PLAYLIST.length;
    if (length === 0) return;
    advancingRef.current = false;
    setIndex(((next % length) + length) % length);
    resetFill();
    if (resume) setUserChoice(true);
  }, [resetFill]);

  const advance = useCallback(() => {
    if (advancingRef.current) return;
    advancingRef.current = true;
    resetFill();
    setIndex((currentIndex) => (currentIndex + 1) % PLAYLIST.length);
  }, [resetFill]);

  const onVideoProgress = useCallback((ratio: number) => {
    if (fillRef.current) fillRef.current.style.transform = `scaleX(${ratio})`;
  }, []);

  const updateOverflow = useCallback(() => {
    const list = listRef.current;
    if (!list) return;
    const max = list.scrollWidth - list.clientWidth;
    setOverflow({
      left: list.scrollLeft > 6,
      right: max - list.scrollLeft > 6,
    });
  }, []);

  const scrollList = useCallback((direction: -1 | 1) => {
    const list = listRef.current;
    if (!list) return;
    const distance = Math.min(list.clientWidth * 0.72, 260);
    list.scrollBy({
      left: direction * distance,
      behavior: reduced ? "auto" : "smooth",
    });
  }, [reduced]);

  useEffect(() => {
    if (!isPlaying) return;
    if (current.kind === "video") return;

    let frame = 0;
    const started = performance.now() - elapsedRef.current;

    const tick = (now: number) => {
      const elapsed = now - started;
      if (elapsed >= HOME_HERO_SLIDE_MS) {
        advance();
        return;
      }
      elapsedRef.current = elapsed;
      if (fillRef.current) {
        fillRef.current.style.transform = `scaleX(${elapsed / HOME_HERO_SLIDE_MS})`;
      }
      frame = window.requestAnimationFrame(tick);
    };

    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [advance, current.kind, isPlaying, index]);

  useEffect(() => {
    if (!isPlaying) return;
    const limit =
      current.kind === "video" ? VIDEO_WATCHDOG_MS : HOME_HERO_SLIDE_MS + 800;
    const timer = window.setTimeout(() => {
      advance();
    }, limit);
    return () => window.clearTimeout(timer);
  }, [advance, current.kind, index, isPlaying]);

  useEffect(() => {
    const button = itemRefs.current[index];
    const list = listRef.current;
    if (!button || !list) return;

    const itemRect = button.getBoundingClientRect();
    const listRect = list.getBoundingClientRect();
    const delta =
      itemRect.left + itemRect.width / 2 - (listRect.left + listRect.width / 2);
    list.scrollBy({
      left: delta,
      behavior: reduced ? "auto" : "smooth",
    });
  }, [index, reduced]);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;

    updateOverflow();
    list.addEventListener("scroll", updateOverflow, { passive: true });
    const observer = new ResizeObserver(updateOverflow);
    observer.observe(list);
    return () => {
      list.removeEventListener("scroll", updateOverflow);
      observer.disconnect();
    };
  }, [updateOverflow]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      goTo(index + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      goTo(index - 1);
    } else if (event.key === " ") {
      const target = event.target as HTMLElement;
      if (target.closest("button")) return;
      event.preventDefault();
      setUserChoice(!userPlaying);
    }
  };

  if (!current) return null;

  const positionLabel = `${index + 1} / ${PLAYLIST.length}`;
  const nextIndex = (index + 1) % PLAYLIST.length;

  return (
    <div
      ref={stageRef}
      className={`home-hero__stage home-hero-stage${isPlaying ? "" : " is-paused"}`}
      role="region"
      aria-labelledby={labelId}
      onKeyDown={onKeyDown}
    >
      <div className="home-hero__stage-media" aria-hidden>
        {PLAYLIST.map((item, itemIndex) => (
          <div
            key={item.id}
            data-kind={item.kind}
            className={`home-hero-stage__slide home-hero-stage__slide--${item.kind}${
              itemIndex === index ? " is-active" : ""
            }`}
          >
            <StageVisual
              item={item}
              active={itemIndex === index}
              warmed={itemIndex === index || itemIndex === nextIndex}
              loadMedia={warmAll || itemIndex === index || itemIndex === nextIndex}
              playing={isPlaying}
              priority={itemIndex === FIRST_IMAGE_INDEX}
              onComplete={itemIndex === index ? advance : undefined}
              onProgress={itemIndex === index ? onVideoProgress : undefined}
            />
          </div>
        ))}
      </div>

      <div className="home-hero__stage-shade" />

      <div
        className="home-hero-stage__deck"
        onPointerDown={(event) => event.stopPropagation()}
        onTouchStart={(event) => event.stopPropagation()}
      >
        <div
          className="home-hero-stage__progress"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={
            current.kind === "image"
              ? HOME_HERO_SLIDE_MS / 1000
              : HOME_HERO_VIDEO_MAX_MS / 1000
          }
          aria-valuetext={`${current.title}, ${positionLabel}`}
          aria-label="표시 시간"
        >
          <span ref={fillRef} className="home-hero-stage__progress-fill" />
        </div>

        <div className="home-hero-stage__transport">
          <button
            type="button"
            className="home-hero-stage__play"
            aria-pressed={userPlaying}
            aria-label={userPlaying ? "일시정지" : "재생"}
            onClick={() => setUserChoice(!userPlaying)}
          >
            {userPlaying ? <PauseGlyph /> : <PlayGlyph />}
          </button>

          <div className="home-hero-stage__now">
            <p id={labelId} className="home-hero-stage__now-title" aria-live="polite">
              {current.title}
            </p>
            <p className="home-hero-stage__now-meta">
              {current.kind === "video" ? "영상" : "사진"}
              <span aria-hidden="true"> · </span>
              {positionLabel}
            </p>
          </div>
        </div>

        <div
          className={`home-hero-stage__scroller${overflow.left ? " has-left" : ""}${
            overflow.right ? " has-right" : ""
          }`}
        >
          {overflow.left ? (
            <button
              type="button"
              className="home-hero-stage__nudge home-hero-stage__nudge--prev"
              aria-label="이전 목록 보기"
              onClick={() => scrollList(-1)}
            >
              <NudgeGlyph dir="prev" />
            </button>
          ) : null}

          <ul
            ref={listRef}
            className="home-hero-stage__list"
            aria-label="재생 목록"
          >
            {PLAYLIST.map((item, itemIndex) => {
              const selected = itemIndex === index;
              return (
                <li key={item.id} className="home-hero-stage__entry">
                  <button
                    type="button"
                    ref={(node) => {
                      itemRefs.current[itemIndex] = node;
                    }}
                    className={`home-hero-stage__item${selected ? " is-active" : ""}`}
                    aria-current={selected ? "true" : undefined}
                    aria-label={`${item.title} ${item.kind === "video" ? "영상" : "사진"} 재생`}
                    onClick={() => goTo(itemIndex, true)}
                  >
                    <span className="home-hero-stage__thumb">
                      {item.kind === "image" ? (
                        <Image
                          src={item.src}
                          alt=""
                          fill
                          sizes="120px"
                          quality={55}
                          className="object-cover"
                        />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={optimizedImageSrc(itemPoster(item), 256)} alt="" decoding="async" fetchPriority="low" />
                      )}
                      {item.kind === "video" ? <VideoBadge /> : null}
                    </span>
                    <span className="home-hero-stage__item-title">{item.title}</span>
                  </button>
                </li>
              );
            })}
          </ul>

          {overflow.right ? (
            <button
              type="button"
              className="home-hero-stage__nudge home-hero-stage__nudge--next"
              aria-label="다음 목록 보기"
              onClick={() => scrollList(1)}
            >
              <NudgeGlyph dir="next" />
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
