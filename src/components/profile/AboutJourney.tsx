"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ActivityPhoto } from "@/lib/activity-orbit";

type AboutJourneyProps = {
  photos: ActivityPhoto[];
  total: number;
  /** 다른 페이지에서 같은 무대를 쓸 때 — 없으면 소개 페이지 문구 */
  id?: string;
  kicker?: string;
  title?: string;
  lead?: string;
  /** 마지막 카드: 전체 기록으로 가는 곳과 숫자 뒤 글자 */
  endHref?: string;
  endLabel?: string;
  /** 눈금 묶음 이름(연도별·월별) */
  tickLabel?: string;
};

/** 저절로 넘어가는 간격 — 화면 안에 있고, 올리거나 만지거나 초점이 없을 때만 */
const AUTO_MS = 4600;

/**
 * 가운데에서 d칸 떨어진 카드의 자세. x는 '카드 폭 × --spacing' 단위(CSS가 곱한다), 서버 HTML에도 같은 값을 넣어 첫 화면이 흔들리지 않는다.
 * 바로 옆 한 칸은 넓게, 그 너머는 촘촘히 겹친다.
 */
function pose(d: number, spread = 1) {
  const a = Math.abs(d);
  const sign = Math.sign(d);
  const x = sign * (Math.min(a, 1) + Math.max(0, a - 1) * 0.42) * spread;
  return {
    x,
    r: sign * Math.min(a, 1.4) * 34 * spread,
    z: -Math.min(a, 3.5) * 170 * spread,
    s: 1 - Math.min(a, 3) * 0.05,
    o: a > 3.4 ? 0 : 1 - Math.max(0, a - 1.4) * 0.5,
    shade: Math.min(1, a * 0.7),
    zi: 100 - Math.round(a * 10),
  };
}

function poseVars(d: number, spread = 1): React.CSSProperties {
  const p = pose(d, spread);
  return {
    "--x": p.x.toFixed(4),
    "--r": p.r.toFixed(3),
    "--z": p.z.toFixed(2),
    "--s": p.s.toFixed(4),
    "--o": p.o.toFixed(3),
    "--shade": p.shade.toFixed(3),
    zIndex: p.zi,
  } as React.CSSProperties;
}

/**
 * 소개 페이지 '현장에서 쌓아 온 시간' — 남색 무대 위 3D 커버플로(스크롤을 붙잡지 않는다).
 * - 가운데 사진은 정면·천천히 다가오고, 양옆은 비스듬히 물러나 겹친다. 뒤의 큰 연도와 번진 빛(그 사진 색)이 함께 바뀐다.
 * - 넘기기: 끌기·옆으로 쓸기(세로 스크롤은 그대로 통과), 좌우 단추, 연도 눈금, ←→ 키, 트랙패드 가로 스와이프.
 * - 처음 화면에 들어오면 카드가 가운데에서 부채처럼 펼쳐지고, 화면 안에 있는 동안 저절로 넘어간다(멈춤 단추, 움직임 줄이기는 없음).
 * - 옆 카드를 누르면 가운데로 오고, 가운데 카드를 누르면 그날의 기록으로 간다.
 */
export function AboutJourney({
  photos,
  total,
  id = "journey",
  kicker,
  title = "현장에서 쌓아 온 시간",
  lead = "강의실·위원회·방송 현장에서 남은 사진입니다. 넘겨 보시고, 가운데 사진을 누르면 그날의 기록으로 이어집니다.",
  endHref = "#timeline",
  endLabel = "건의 활동 기록 전체 보기",
  tickLabel = "연도별로 넘기기",
}: AboutJourneyProps) {
  const count = photos.length + 1; // 마지막은 '전체 기록 보기' 카드
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLLIElement | null)[]>([]);
  const ambientRefs = useRef<(HTMLImageElement | null)[]>([]);
  const yearRef = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [ready, setReady] = useState(false);

  // 움직임 상태(매 프레임 바뀌는 값은 React 상태가 아니라 여기)
  const motion = useRef({ pos: 0, vel: 0, target: 0, spread: 1, dragging: false, raf: 0, last: 0 });
  const activeRef = useRef(0);
  /** 마지막으로 직접 넘긴 때 — 그 뒤 잠깐은 저절로 넘기지 않는다 */
  const interacted = useRef(0);
  const hover = useRef(false);
  const inView = useRef(false);
  const reduce = useRef(false);

  const paint = useCallback(() => {
    const m = motion.current;
    itemRefs.current.forEach((item, index) => {
      if (!item) return;
      const p = pose(index - m.pos, m.spread);
      item.style.setProperty("--x", p.x.toFixed(4));
      item.style.setProperty("--r", p.r.toFixed(3));
      item.style.setProperty("--z", p.z.toFixed(2));
      item.style.setProperty("--s", p.s.toFixed(4));
      item.style.setProperty("--o", p.o.toFixed(3));
      item.style.setProperty("--shade", p.shade.toFixed(3));
      item.style.zIndex = String(p.zi);
    });
    const nearest = Math.min(count - 1, Math.max(0, Math.round(m.pos)));
    if (nearest !== activeRef.current) {
      activeRef.current = nearest;
      setActive(nearest);
    }
  }, [count]);

  // 그리기 루프 — 목표 칸까지 스프링으로 가고, 멈추면 쉰다
  const kickRef = useRef<() => void>(() => {});
  useEffect(() => {
    const m = motion.current;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - (m.last || now)) / 1000) || 0.016;
      m.last = now;
      if (!m.dragging) {
        // 거의 임계 감쇠 — 넘칠 듯 말 듯 부드럽게 멈춘다
        const k = 120;
        const c = 2 * Math.sqrt(k) * 0.92;
        m.vel += ((m.target - m.pos) * k - m.vel * c) * dt;
        m.pos += m.vel * dt;
      }
      paint();
      const settled = !m.dragging && Math.abs(m.target - m.pos) < 0.0005 && Math.abs(m.vel) < 0.0005;
      if (settled) {
        m.pos = m.target;
        paint();
        m.raf = 0;
        m.last = 0;
        return;
      }
      m.raf = requestAnimationFrame(tick);
    };
    kickRef.current = () => {
      if (!m.raf) m.raf = requestAnimationFrame(tick);
    };
    return () => {
      cancelAnimationFrame(m.raf);
      m.raf = 0;
    };
  }, [paint]);

  const kick = useCallback(() => kickRef.current(), []);

  const go = useCallback(
    (index: number, user = true) => {
      const m = motion.current;
      if (user) interacted.current = performance.now();
      m.target = Math.min(count - 1, Math.max(0, index));
      if (reduce.current) {
        m.pos = m.target;
        m.vel = 0;
        paint();
        return;
      }
      kick();
    },
    [count, kick, paint],
  );

  // 연도 글자: 바뀔 때 흐릿하게 올라오며 바뀐다
  const year = active < photos.length ? photos[active].year : photos[photos.length - 1]?.year ?? "";
  useEffect(() => {
    const el = yearRef.current;
    if (!el) return;
    el.classList.remove("is-swap");
    void el.offsetWidth;
    el.classList.add("is-swap");
  }, [year]);

  // 번진 빛: 가운데 사진의 작은 파생본 두 장을 번갈아 겹친다
  useEffect(() => {
    const photo = photos[Math.min(active, photos.length - 1)];
    const layers = ambientRefs.current;
    if (!photo || !layers[0] || !layers[1]) return;
    const shown = layers[0].classList.contains("is-on") ? 0 : 1;
    const next = layers[1 - shown]!;
    if (layers[shown]!.dataset.src === photo.thumb) return;
    const swap = () => {
      next.classList.add("is-on");
      layers[shown]!.classList.remove("is-on");
    };
    next.dataset.src = photo.thumb;
    next.src = photo.thumb;
    if (next.complete) swap();
    else next.onload = swap;
  }, [active, photos]);

  // 처음 화면에 들어올 때 펼치기 + 화면 안에서만 저절로 넘김
  useEffect(() => {
    reduce.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const section = sectionRef.current;
    if (!section) return;
    const m = motion.current;
    if (reduce.current) {
      // 움직임 줄이기는 저절로 넘기지 않는다
      setPlaying(false);
      setReady(true);
      return;
    }
    let opened = false;
    // 화면에 들어오기 전에는 카드를 가운데에 모아 둔다(들어오면 펼쳐진다)
    m.spread = 0.04;
    paint();
    const io = new IntersectionObserver(
      ([entry]) => {
        inView.current = Boolean(entry?.isIntersecting);
        if (inView.current && !opened) {
          opened = true;
          // 가운데에 모였다가 부채처럼 펼쳐진다
          setReady(true);
          const start = performance.now();
          const open = (now: number) => {
            const t = Math.min(1, (now - start) / 1100);
            m.spread = 0.04 + 0.96 * (1 - Math.pow(1 - t, 4));
            paint();
            if (t < 1) requestAnimationFrame(open);
          };
          requestAnimationFrame(open);
        }
      },
      { threshold: 0.35 },
    );
    io.observe(section);
    return () => io.disconnect();
  }, [paint]);

  useEffect(() => {
    if (!playing || !ready) return;
    const timer = window.setInterval(() => {
      if (!inView.current || hover.current || document.visibilityState !== "visible" || motion.current.dragging) return;
      if (stageRef.current?.contains(document.activeElement)) return;
      if (performance.now() - interacted.current < 9000) return;
      const next = activeRef.current >= count - 1 ? 0 : activeRef.current + 1;
      go(next, false);
    }, AUTO_MS);
    return () => window.clearInterval(timer);
  }, [playing, ready, count, go]);

  // 끌기·쓸기·트랙패드 가로 스와이프
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const m = motion.current;
    let startX = 0;
    let startY = 0;
    let startPos = 0;
    let lastX = 0;
    let lastT = 0;
    let velocity = 0;
    let moved = false;
    let decided: "x" | "y" | null = null;
    let pointerId = -1;
    const cardWidth = () => (itemRefs.current[0]?.offsetWidth || 400) * (parseFloat(getComputedStyle(stage).getPropertyValue("--spacing")) || 0.7);

    const onDown = (event: PointerEvent) => {
      if (event.button !== 0 || (event.target as HTMLElement).closest(".journey__controls")) return;
      pointerId = event.pointerId;
      startX = lastX = event.clientX;
      startY = event.clientY;
      startPos = m.pos;
      lastT = performance.now();
      velocity = 0;
      moved = false;
      decided = null;
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      if (!decided) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        decided = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
        if (decided === "x") {
          m.dragging = true;
          interacted.current = performance.now();
          stage.setPointerCapture(event.pointerId);
          stage.classList.add("is-dragging");
          kick();
        }
      }
      if (decided !== "x") return;
      moved = true;
      const now = performance.now();
      velocity = (event.clientX - lastX) / Math.max(1, now - lastT);
      lastX = event.clientX;
      lastT = now;
      const raw = startPos - dx / cardWidth();
      // 양 끝에서는 고무줄처럼 덜 끌린다
      m.pos = raw < 0 ? raw * 0.3 : raw > count - 1 ? count - 1 + (raw - (count - 1)) * 0.3 : raw;
    };
    const onUp = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      pointerId = -1;
      if (decided === "x") {
        m.dragging = false;
        stage.classList.remove("is-dragging");
        const fling = -velocity * 3.2; // px/ms → 칸
        go(Math.round(m.pos + Math.max(-2.5, Math.min(2.5, fling))));
      }
      decided = null;
    };
    // 끈 뒤에 따라오는 클릭은 링크로 가지 않게
    const onClick = (event: MouseEvent) => {
      if (moved) {
        event.preventDefault();
        event.stopPropagation();
        moved = false;
      }
    };
    let wheelTimer = 0;
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return; // 세로 스크롤은 그대로 페이지로
      event.preventDefault();
      interacted.current = performance.now();
      m.dragging = true;
      m.pos = Math.min(count - 1 + 0.3, Math.max(-0.3, m.pos + event.deltaX / cardWidth()));
      kick();
      window.clearTimeout(wheelTimer);
      wheelTimer = window.setTimeout(() => {
        m.dragging = false;
        go(Math.round(m.pos));
      }, 120);
    };

    stage.addEventListener("pointerdown", onDown);
    stage.addEventListener("pointermove", onMove);
    stage.addEventListener("pointerup", onUp);
    stage.addEventListener("pointercancel", onUp);
    stage.addEventListener("click", onClick, true);
    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      stage.removeEventListener("pointerdown", onDown);
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerup", onUp);
      stage.removeEventListener("pointercancel", onUp);
      stage.removeEventListener("click", onClick, true);
      stage.removeEventListener("wheel", onWheel);
      window.clearTimeout(wheelTimer);
    };
  }, [count, go, kick]);

  if (photos.length === 0) return null;
  const firstYear = photos[0].year;
  const lastYear = photos[photos.length - 1].year;

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const next = Math.round(motion.current.target) + (event.key === "ArrowRight" ? 1 : -1);
    go(next);
    // 초점도 새 가운데 카드로
    requestAnimationFrame(() => itemRefs.current[Math.min(count - 1, Math.max(0, next))]?.querySelector<HTMLElement>("a")?.focus({ preventScroll: true }));
  };

  return (
    <section
      ref={sectionRef}
      id={id}
      aria-labelledby={`${id}-heading`}
      aria-roledescription="사진 넘기기"
      className={`journey${ready ? " is-ready" : ""}`}
    >
      <div className="journey__stage-wrap">
        <div className="journey__ambient" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element -- 번진 빛 장식(작은 파생본) */}
          <img ref={(el) => void (ambientRefs.current[0] = el)} alt="" className="is-on" src={photos[0].thumb} data-src={photos[0].thumb} />
          {/* eslint-disable-next-line @next/next/no-img-element -- 번진 빛 장식(작은 파생본) */}
          <img ref={(el) => void (ambientRefs.current[1] = el)} alt="" />
        </div>
        <span className="journey__year" aria-hidden="true">
          <span ref={yearRef}>{year}</span>
        </span>

        <div className="journey__head">
          <p className="journey__kicker">
            {kicker ?? `현장 기록 ${firstYear}–${lastYear}`}
          </p>
          <h2 id={`${id}-heading`} className="journey__title">
            {title}
          </h2>
          <p className="journey__lead">{lead}</p>
        </div>

        <div
          ref={stageRef}
          className="journey__stage"
          onPointerEnter={() => (hover.current = true)}
          onPointerLeave={() => (hover.current = false)}
          onKeyDown={onKeyDown}
        >
          <ol className="journey__track">
            {photos.map((photo, index) => (
              <li
                key={photo.key}
                ref={(el) => void (itemRefs.current[index] = el)}
                className={`journey__item${index === active ? " is-active" : ""}`}
                style={poseVars(index)}
                aria-current={index === active ? "true" : undefined}
              >
                <Link
                  href={photo.href}
                  className="journey__card"
                  draggable={false}
                  onFocus={() => go(index)}
                  onClick={(event) => {
                    // 옆 카드는 먼저 가운데로
                    if (index !== activeRef.current) {
                      event.preventDefault();
                      go(index);
                    }
                  }}
                >
                  <span className="journey__media">
                    {/* eslint-disable-next-line @next/next/no-img-element -- 빌드 때 만든 WebP 파생본을 그대로 쓴다 */}
                    <img
                      src={photo.thumbLarge}
                      srcSet={photo.srcSet ?? `${photo.thumb} 384w, ${photo.thumbLarge} 640w`}
                      sizes="(min-width: 64rem) 30rem, 76vw"
                      alt={photo.alt}
                      loading={index < 4 ? "eager" : "lazy"}
                      decoding="async"
                      width={640}
                      height={427}
                      draggable={false}
                    />
                    <span className="journey__kind">{photo.kindLabel}</span>
                  </span>
                  <span className="journey__text">
                    <span className="journey__date">{photo.meta.split(" · ")[0]}</span>
                    <span className="journey__name">{photo.title}</span>
                    <span className="journey__more">
                      기록 보기 <span aria-hidden="true">→</span>
                    </span>
                  </span>
                </Link>
              </li>
            ))}
            <li
              ref={(el) => void (itemRefs.current[photos.length] = el)}
              className={`journey__item journey__item--end${active === photos.length ? " is-active" : ""}`}
              style={poseVars(photos.length)}
            >
              <Link
                href={endHref}
                className="journey__end"
                onFocus={() => go(photos.length)}
                onClick={(event) => {
                  if (photos.length !== activeRef.current) {
                    event.preventDefault();
                    go(photos.length);
                  }
                }}
              >
                <strong>{total}</strong>
                <span>{endLabel}</span>
                <em aria-hidden="true">→</em>
              </Link>
            </li>
          </ol>
        </div>

        <div className="journey__controls">
          <button
            type="button"
            className="journey__nav"
            aria-label="이전 사진"
            disabled={active === 0}
            onClick={() => go(Math.round(motion.current.target) - 1)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>

          <div className="journey__ticks" role="group" aria-label={tickLabel}>
            <span className="journey__tick-rail" aria-hidden="true">
              <span className="journey__tick-fill" style={{ transform: `scaleX(${active / (count - 1)})` }} />
            </span>
            {photos.map((photo, index) => (
              <button
                key={photo.key}
                type="button"
                className={`journey__tick${index === active ? " is-active" : ""}${index <= active ? " is-past" : ""}`}
                style={{ left: `${(index / (count - 1)) * 100}%` }}
                aria-label={`${photo.meta.split(" · ")[0]} ${photo.title}`}
                aria-current={index === active ? "true" : undefined}
                onClick={() => go(index)}
              >
                {index === 0 || photo.year !== photos[index - 1]?.year ? (
                  <span className="journey__tick-year" aria-hidden="true">
                    {photo.year}
                  </span>
                ) : null}
              </button>
            ))}
            <button
              type="button"
              className={`journey__tick journey__tick--end${active === photos.length ? " is-active is-past" : ""}`}
              style={{ left: "100%" }}
              aria-label="전체 기록 보기 카드"
              onClick={() => go(photos.length)}
            />
          </div>

          <span className="journey__count" aria-live={playing ? "off" : "polite"}>
            <strong>{String(Math.min(active + 1, photos.length)).padStart(2, "0")}</strong> / {String(photos.length).padStart(2, "0")}
          </span>

          <button
            type="button"
            className="journey__nav"
            aria-label="다음 사진"
            disabled={active === count - 1}
            onClick={() => go(Math.round(motion.current.target) + 1)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 5l7 7-7 7" />
            </svg>
          </button>

          <button
            type="button"
            className="journey__play"
            aria-label={playing ? "저절로 넘기기 멈춤" : "저절로 넘기기 다시 시작"}
            aria-pressed={!playing}
            onClick={() => setPlaying((value) => !value)}
          >
            {playing ? (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M9 6v12M15 6v12" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8 5.5v13l10-6.5z" className="is-fill" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
