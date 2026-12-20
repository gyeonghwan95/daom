"use client";

import { useEffect, useRef, useState } from "react";
import { reviewMonthLabel } from "@/lib/naver-place-reviews/topic-label";
import type { NaverPlaceReviewPreview } from "@/lib/naver-place-reviews/types";

/** 넓은 화면 + 움직임 허용일 때만 3D 원통. 나머지는 CSS 넘김 띠(휴대폰)·격자(JS 없음) */
const RING_QUERY = "(min-width: 64rem) and (prefers-reduced-motion: no-preference)";
const AUTO_MS = 4500;
const RESUME_MS = 5000;

/** 후기 글에서 맡기는 분이 가장 궁금해하는 말만 형광펜처럼 칠한다(글은 고치지 않음) */
const HIGHLIGHT =
  /(꼼꼼하[게고]|꼼꼼히|친절하[게고시]|신속하[고게]|빠르게|차근차근|안심하고|편안하게|알기 쉽게|상세하게|깔끔하게|바로바로|초스피드)/;

function Highlighted({ text }: { text: string }) {
  const parts = text.split(HIGHLIGHT);
  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <mark key={index} className="review-ring__mark">
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  );
}

type ReviewRingProps = {
  items: NaverPlaceReviewPreview[];
  reviewUrl: string;
};

/**
 * 후기 3D 원통 — 실제 후기 카드가 원통 둘레에 서서 4.5초마다 한 장씩 앞으로 돈다.
 * 끌어서 돌리고, 옆 카드를 누르면 그 카드가 앞으로 오고, 앞 카드를 누르면 네이버 원문이 새 창으로 열린다.
 * 마우스를 올리거나 Tab으로 카드에 들어오면 멈춘다. 끌다 놓을 때는 링크가 열리지 않는다.
 */
export function ReviewRing({ items, reviewUrl }: ReviewRingProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [ring, setRing] = useState(false);
  const [front, setFront] = useState(0);
  const api = useRef<{ go: (delta: number) => void } | null>(null);
  const n = items.length;

  useEffect(() => {
    const media = window.matchMedia(RING_QUERY);
    const sync = () => setRing(media.matches && n >= 5);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, [n]);

  useEffect(() => {
    if (!ring) return;
    const root = rootRef.current;
    const list = listRef.current;
    if (!root || !list) return;
    const cards = [...list.querySelectorAll<HTMLElement>(".review-ring__item")];
    const step = 360 / n;

    let width = cards[0]?.offsetWidth || 320;
    let radius = (width / 2) / Math.tan(Math.PI / n) + 36;
    let rot = 0; // 지금 각도(도)
    let target = 0; // 도착할 각도
    let velocity = 0;
    let dragging = false;
    let moved = 0;
    let lastX = 0;
    let downX = 0;
    let lastT = 0;
    let hovered = false;
    let focused = false;
    let resumeAt = 0;
    let nextAuto = performance.now() + AUTO_MS;
    let frame = 0;
    let visible = true;
    let lastFront = -1;
    let suppressClick = false;

    const measure = () => {
      width = cards[0]?.offsetWidth || 320;
      radius = (width / 2) / Math.tan(Math.PI / n) + 36;
      list.style.setProperty("--ring-r", `${radius}px`);
    };
    measure();

    const frontIndex = () => {
      const index = Math.round(-rot / step) % n;
      return (index + n) % n;
    };

    const render = () => {
      for (let i = 0; i < n; i += 1) {
        const angle = i * step + rot;
        const rad = (angle * Math.PI) / 180;
        const facing = Math.cos(rad); // 1 정면 … -1 뒤
        const card = cards[i];
        card.style.transform = `translate(-50%, -50%) rotateY(${angle}deg) translateZ(${radius}px)`;
        // 앞쪽 반원은 불투명(뒤 카드 글씨가 비치지 않게)하고 어두운 막으로 깊이를 낸다. 옆으로 넘어가면 사라진다
        card.style.opacity = String(Math.min(1, Math.max(0, (facing - 0.05) / 0.25)));
        card.style.setProperty("--dim", Math.min(0.78, Math.max(0, (1 - facing) * 1.8)).toFixed(3));
        card.style.setProperty("--facing", facing.toFixed(3));
        // 3D 깊이 정렬을 못 하는 환경에서도 앞 카드가 위에 오게
        card.style.zIndex = String(100 + Math.round(facing * 100));
        // 뒤쪽 카드는 누를 수 없게(앞쪽 반원만)
        card.style.pointerEvents = facing > 0.2 ? "auto" : "none";
      }
      const current = frontIndex();
      if (current !== lastFront) {
        cards[lastFront]?.classList.remove("is-front");
        cards[current]?.classList.add("is-front");
        lastFront = current;
        setFront(current);
      }
    };

    const snap = (index: number) => {
      // 가장 가까운 쪽으로 돈다
      const want = -index * step;
      let delta = (want - target) % 360;
      if (delta > 180) delta -= 360;
      if (delta < -180) delta += 360;
      target += delta;
    };

    const go = (delta: number) => {
      snap((frontIndexFromTarget() + delta + n) % n);
      pauseFor(RESUME_MS);
    };
    const frontIndexFromTarget = () => ((Math.round(-target / step) % n) + n) % n;
    api.current = { go };

    const pauseFor = (ms: number) => {
      resumeAt = performance.now() + ms;
      nextAuto = resumeAt + AUTO_MS;
    };

    const tick = (now: number) => {
      frame = 0;
      if (!visible) return;
      if (!dragging) {
        if (Math.abs(velocity) > 0.01) {
          // 놓은 뒤 관성 → 멈추면 가장 가까운 카드에 붙는다
          target += velocity;
          velocity *= 0.92;
          if (Math.abs(velocity) <= 0.01) {
            velocity = 0;
            target = -Math.round(-target / step) * step;
          }
        } else if (!hovered && !focused && now >= resumeAt && now >= nextAuto) {
          snap((frontIndexFromTarget() + 1) % n);
          nextAuto = now + AUTO_MS;
        }
        rot += (target - rot) * 0.085;
        if (Math.abs(target - rot) < 0.01) rot = target;
      }
      render();
      frame = requestAnimationFrame(tick);
    };
    const start = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      dragging = true;
      moved = 0;
      downX = lastX = event.clientX;
      lastT = performance.now();
      velocity = 0;
      suppressClick = false;
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!dragging) return;
      const dx = event.clientX - lastX;
      const now = performance.now();
      moved = Math.max(moved, Math.abs(event.clientX - downX));
      if (moved > 6 && !list.hasPointerCapture(event.pointerId)) {
        // 움직였을 때만 붙잡는다(그냥 누르기는 링크로 그대로 간다)
        list.setPointerCapture(event.pointerId);
        root.classList.add("is-dragging");
      }
      const perPx = 360 / (2 * Math.PI * radius) * 1.15;
      rot += dx * perPx;
      target = rot;
      velocity = (dx * perPx) / Math.max(1, (now - lastT) / 16.7);
      lastX = event.clientX;
      lastT = now;
      pauseFor(RESUME_MS);
      start();
    };
    const onPointerUp = (event: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      root.classList.remove("is-dragging");
      if (list.hasPointerCapture(event.pointerId)) list.releasePointerCapture(event.pointerId);
      if (moved > 6) {
        suppressClick = true;
        velocity = Math.max(-6, Math.min(6, velocity));
        if (Math.abs(velocity) < 0.3) {
          velocity = 0;
          target = -Math.round(-rot / step) * step;
        }
      }
    };
    const onClick = (event: MouseEvent) => {
      if (suppressClick) {
        event.preventDefault();
        event.stopPropagation();
        suppressClick = false;
        return;
      }
      const card = (event.target as HTMLElement).closest<HTMLElement>(".review-ring__item");
      if (!card) return;
      const index = cards.indexOf(card);
      if (index >= 0 && index !== frontIndex()) {
        // 옆 카드는 먼저 앞으로 데려온다
        event.preventDefault();
        snap(index);
        pauseFor(RESUME_MS);
      }
    };
    const onFocusIn = (event: FocusEvent) => {
      focused = true;
      const card = (event.target as HTMLElement).closest<HTMLElement>(".review-ring__item");
      const index = card ? cards.indexOf(card) : -1;
      if (index >= 0) snap(index);
    };
    const onFocusOut = () => {
      focused = false;
      pauseFor(1500);
    };
    const onEnter = () => (hovered = true);
    const onLeave = () => {
      hovered = false;
      pauseFor(1200);
    };
    const preventDrag = (event: Event) => event.preventDefault();

    list.addEventListener("pointerdown", onPointerDown);
    list.addEventListener("pointermove", onPointerMove);
    list.addEventListener("pointerup", onPointerUp);
    list.addEventListener("pointercancel", onPointerUp);
    list.addEventListener("click", onClick, true);
    list.addEventListener("dragstart", preventDrag);
    root.addEventListener("focusin", onFocusIn);
    root.addEventListener("focusout", onFocusOut);
    list.addEventListener("pointerenter", onEnter);
    list.addEventListener("pointerleave", onLeave);

    let measureFrame = 0;
    const resize = new ResizeObserver(() => {
      cancelAnimationFrame(measureFrame);
      measureFrame = requestAnimationFrame(() => {
        measure();
        render();
      });
    });
    resize.observe(list);

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        nextAuto = performance.now() + AUTO_MS;
        start();
      }
    });
    io.observe(root);

    const onVisibility = () => {
      visible = document.visibilityState === "visible";
      if (visible) start();
    };
    document.addEventListener("visibilitychange", onVisibility);

    render();
    start();

    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(measureFrame);
      list.removeEventListener("pointerdown", onPointerDown);
      list.removeEventListener("pointermove", onPointerMove);
      list.removeEventListener("pointerup", onPointerUp);
      list.removeEventListener("pointercancel", onPointerUp);
      list.removeEventListener("click", onClick, true);
      list.removeEventListener("dragstart", preventDrag);
      root.removeEventListener("focusin", onFocusIn);
      root.removeEventListener("focusout", onFocusOut);
      list.removeEventListener("pointerenter", onEnter);
      list.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      resize.disconnect();
      io.disconnect();
      for (const card of cards) {
        card.style.removeProperty("transform");
        card.style.removeProperty("opacity");
        card.style.removeProperty("pointer-events");
        card.style.removeProperty("z-index");
        card.classList.remove("is-front");
      }
      api.current = null;
    };
  }, [ring, n]);

  if (n === 0) return null;

  return (
    <div ref={rootRef} className={ring ? "review-ring is-ring" : "review-ring"}>
      <div className="review-ring__stage">
        <ul ref={listRef} className="review-ring__list">
          {items.map((review) => (
            <li key={review.id} className="review-ring__item">
              <a
                href={reviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                draggable={false}
                className="review-ring__card card-action card-action--cued"
              >
                <span className="review-ring__top">
                  <span className="review-ring__topic">{review.topic}</span>
                  <span className="review-ring__date">{reviewMonthLabel(review.createdSortKey)}</span>
                </span>
                <blockquote className="review-ring__quote">
                  <p>
                    <Highlighted text={review.excerpt} />
                  </p>
                </blockquote>
                <span className="review-ring__foot">
                  <span className="review-ring__name">{review.nickname} · 네이버 플레이스</span>
                  <span className="review-ring__more">
                    원문 보기 ›<span className="sr-only"> (새 창)</span>
                  </span>
                </span>
                <span className="review-ring__veil" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </div>
      {ring ? (
        <div className="review-ring__controls">
          <button type="button" className="review-ring__btn" onClick={() => api.current?.go(-1)} aria-label="이전 후기">
            ‹
          </button>
          <span className="review-ring__count">
            <strong>{front + 1}</strong> / {n}
          </span>
          <button type="button" className="review-ring__btn" onClick={() => api.current?.go(1)} aria-label="다음 후기">
            ›
          </button>
          <span className="review-ring__hint">끌어서 돌리고, 옆 카드를 누르면 앞으로 옵니다</span>
        </div>
      ) : null}
    </div>
  );
}
