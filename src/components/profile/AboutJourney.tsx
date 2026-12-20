"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ActivityPhoto } from "@/lib/activity-orbit";

/** 넓은 화면 + 움직임 허용일 때만 '고정 무대'(스크롤하면 사진이 옆으로 흐름). 나머지는 손가락으로 넘기는 띠 */
const PIN_QUERY = "(min-width: 64rem) and (prefers-reduced-motion: no-preference)";
/** 세로 1px 스크롤에 사진 띠가 몇 px 가는지 — 클수록 고정 구간이 짧다 */
const SPEED = 1.7;

type AboutJourneyProps = {
  photos: ActivityPhoto[];
  total: number;
};

/**
 * 소개 페이지 '현장에서 쌓아 온 시간' — 데스크톱은 무대가 화면에 고정된 채, 스크롤하는 만큼 현장 사진이
 * 오래된 것부터 옆으로 흘러간다. 가운데 사진은 정면, 양옆은 깊이감 있게 기울고, 뒤의 큰 연도가 사진에 맞춰 바뀐다.
 * 휴대폰·태블릿·움직임 줄이기는 손가락으로 넘기는 사진 띠(지원 브라우저는 3D 넘김)로 보인다.
 * 사진을 누르면 그날의 기록(강의 기록·기사·위촉 안내)으로 간다.
 */
export function AboutJourney({ photos, total }: AboutJourneyProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLOListElement>(null);
  const yearRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const [pinned, setPinned] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(PIN_QUERY);
    const sync = () => setPinned(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!pinned) return;
    const section = sectionRef.current;
    const sticky = stickyRef.current;
    const track = trackRef.current;
    if (!section || !sticky || !track) return;
    const items = [...track.querySelectorAll<HTMLElement>(".journey__item")];
    const images = items.map((item) => item.querySelector<HTMLElement>(".journey__media img"));

    let distance = 0;
    let runway = 0;
    let frame = 0;
    let currentYear = "";

    const layout = () => {
      track.style.transform = "none";
      distance = Math.max(0, track.offsetWidth - sticky.clientWidth);
      runway = distance / SPEED;
      section.style.height = `${sticky.offsetHeight + runway}px`;
      update();
    };

    const progress = () => {
      if (runway <= 0) return 0;
      const top = section.getBoundingClientRect().top;
      const stickTop = parseFloat(getComputedStyle(sticky).top) || 0;
      return Math.min(1, Math.max(0, (stickTop - top) / runway));
    };

    const update = () => {
      frame = 0;
      const p = progress();
      track.style.transform = `translate3d(${-p * distance}px, 0, 0)`;
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;

      const box = sticky.getBoundingClientRect();
      const center = box.left + box.width / 2;
      let nearest = 0;
      let nearestDistance = Infinity;
      items.forEach((item, index) => {
        const rect = item.getBoundingClientRect();
        const offset = (rect.left + rect.width / 2 - center) / box.width; // -1 왼쪽 … 1 오른쪽
        const abs = Math.min(1, Math.abs(offset));
        item.style.setProperty("--d", offset.toFixed(3));
        item.style.setProperty("--a", abs.toFixed(3));
        const img = images[index];
        if (img) img.style.transform = `translate3d(${(-offset * 9).toFixed(2)}%, 0, 0) scale(1.18)`;
        if (Math.abs(offset) < nearestDistance) {
          nearestDistance = Math.abs(offset);
          nearest = index;
        }
      });
      const year = items[nearest]?.dataset.year ?? "";
      if (year && year !== currentYear && yearRef.current) {
        currentYear = year;
        const el = yearRef.current;
        el.textContent = year;
        el.classList.remove("is-swap");
        void el.offsetWidth;
        el.classList.add("is-swap");
      }
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    // Tab으로 사진에 들어오면 그 사진이 가운데 오도록 페이지를 옮긴다
    const onFocusIn = (event: FocusEvent) => {
      const item = (event.target as HTMLElement).closest<HTMLElement>(".journey__item");
      if (!item || runway <= 0) return;
      const target = item.offsetLeft + item.offsetWidth / 2 - sticky.clientWidth / 2;
      const p = Math.min(1, Math.max(0, target / distance));
      const stickTop = parseFloat(getComputedStyle(sticky).top) || 0;
      const sectionTop = section.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: sectionTop - stickTop + p * runway, behavior: "auto" });
    };

    let layoutFrame = 0;
    const resize = new ResizeObserver(() => {
      cancelAnimationFrame(layoutFrame);
      layoutFrame = requestAnimationFrame(layout);
    });
    resize.observe(sticky);
    window.addEventListener("scroll", onScroll, { passive: true });
    track.addEventListener("focusin", onFocusIn);
    layout();

    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(layoutFrame);
      resize.disconnect();
      window.removeEventListener("scroll", onScroll);
      track.removeEventListener("focusin", onFocusIn);
      section.style.removeProperty("height");
      track.style.removeProperty("transform");
      items.forEach((item, index) => {
        item.style.removeProperty("--d");
        item.style.removeProperty("--a");
        images[index]?.style.removeProperty("transform");
      });
    };
  }, [pinned]);

  if (photos.length === 0) return null;
  const firstYear = photos[0].year;
  const lastYear = photos[photos.length - 1].year;

  return (
    <section
      ref={sectionRef}
      id="journey"
      aria-labelledby="journey-heading"
      className={pinned ? "journey is-pinned" : "journey"}
    >
      <div ref={stickyRef} className="journey__sticky">
        <span className="journey__year" aria-hidden="true">
          <span ref={yearRef}>{firstYear}</span>
        </span>
        <div className="journey__head">
          <p className="journey__kicker">현장 기록 {firstYear}–{lastYear}</p>
          <h2 id="journey-heading" className="journey__title">
            현장에서 쌓아 온 시간
          </h2>
          <p className="journey__lead">
            강의실·위원회·방송 현장에서 남은 사진입니다. 사진을 누르면 그날의 기록으로 이어집니다.
          </p>
        </div>

        <ol ref={trackRef} className="journey__track">
          {photos.map((photo, index) => (
            <li key={photo.key} className="journey__item" data-year={photo.year}>
              <Link href={photo.href} className="journey__card" draggable={false}>
                <span className="journey__media">
                  {/* eslint-disable-next-line @next/next/no-img-element -- 빌드 때 만든 WebP 파생본을 그대로 쓴다 */}
                  <img
                    src={photo.thumbLarge}
                    srcSet={photo.srcSet ?? `${photo.thumb} 384w, ${photo.thumbLarge} 640w`}
                    sizes="(min-width: 64rem) 26rem, 78vw"
                    alt={photo.alt}
                    loading={index < 3 ? "eager" : "lazy"}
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
                  <span className="journey__more">기록 보기 ›</span>
                </span>
              </Link>
            </li>
          ))}
          <li className="journey__item journey__item--end" data-year={lastYear}>
            <Link href="#timeline" className="journey__end">
              <strong>{total}</strong>
              <span>건의 활동 기록 전체 보기</span>
              <em aria-hidden="true">→</em>
            </Link>
          </li>
        </ol>

        <div className="journey__progress" aria-hidden="true">
          <span>{firstYear}</span>
          <span className="journey__rail">
            <span ref={barRef} className="journey__bar" />
          </span>
          <span>{lastYear}</span>
        </div>
      </div>
    </section>
  );
}
