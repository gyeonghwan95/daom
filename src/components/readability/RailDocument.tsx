"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * 서류가 걸어가는 절차 장면 — 본문 절차 레일(.readability-rail) 선 위로 서류 한 장이 읽는 자리를 따라 한 칸씩 내려가며
 * 상담 메모 → 서류 묶음 → 접수증 → 완료 통지서로 모양이 바뀐다(윤곽선 꼭짓점을 직접 보간하는 실제 변형, 외부 라이브러리 없음).
 *
 * - 레일이 화면에 있을 때만 스크롤을 듣는다(IntersectionObserver로 켜고 끔). 움직임 줄이기·단계 3개 미만이면 붙이지 않는다.
 * - 서류는 번호 도장 사이 칸(선 위)에 앉는다: 읽는 자리가 도장 하나를 지날 때마다 다음 칸으로 '착' 옮겨 앉으며 모양이 바뀌고,
 *   마지막 도장을 지나면 완료 통지서가 되며 금빛 고리가 한 번 퍼진다. 번호 글자는 가리지 않게 도장보다 아래 층에 둔다.
 * - 장식이라 화면 읽기 프로그램에는 숨긴다(aria-hidden). 본문 글자는 바꾸지 않는다.
 */

const VIEW = "0 0 32 40";

/** 네 모양 모두 꼭짓점 8개(M + L×7 + Z) — 같은 구조라 숫자만 보간하면 모양이 이어서 바뀐다 */
const SHAPES: number[][] = [
  // 상담 메모: 접힌 모서리 + 아래 말꼬리
  [4, 4, 22, 4, 28, 10, 28, 29, 15, 29, 9, 35, 10, 29, 4, 29],
  // 서류 묶음: 접힌 모서리 종이
  [4, 5, 22, 5, 28, 11, 28, 36, 18, 36, 12, 36, 6, 36, 4, 36],
  // 접수증: 아래가 톱니로 뜯긴 영수증
  [5, 4, 27, 4, 27, 10, 27, 34, 21.5, 30.5, 16, 34, 10.5, 30.5, 5, 34],
  // 완료 통지서: 넓은 증서 + 가운데 리본 끝
  [3, 6, 29, 6, 29, 12, 29, 32, 20, 32, 16, 37, 12, 32, 3, 32],
];

function toPath(points: number[]): string {
  let d = "";
  for (let i = 0; i < points.length; i += 2) {
    d += `${i === 0 ? "M" : "L"}${points[i].toFixed(2)} ${points[i + 1].toFixed(2)}`;
  }
  return `${d}Z`;
}

const MARKUP = `
<svg viewBox="${VIEW}" class="rail-doc__svg" focusable="false">
  <g class="rail-doc__layer rail-doc__layer--stack">
    <rect x="9" y="1.5" width="21" height="29" rx="1.5" class="rail-doc__back" transform="rotate(6 19 16)"/>
    <rect x="6" y="3" width="21" height="29" rx="1.5" class="rail-doc__back" transform="rotate(-4 16 17)"/>
  </g>
  <path class="rail-doc__sheet" d="${toPath(SHAPES[0])}"/>
  <g class="rail-doc__layer rail-doc__layer--talk">
    <path d="M8.5 11h12M8.5 15.5h15M8.5 20h9" class="rail-doc__lines"/>
  </g>
  <g class="rail-doc__layer rail-doc__layer--pack">
    <path d="M8.5 12h13M8.5 16.5h15M8.5 21h15M8.5 25.5h10" class="rail-doc__lines"/>
  </g>
  <g class="rail-doc__layer rail-doc__layer--receipt">
    <path d="M9 10h14M9 14h9M9 18h12" class="rail-doc__lines"/>
    <g class="rail-doc__stamp">
      <circle cx="20.5" cy="24" r="4.6" class="rail-doc__stamp-ring"/>
      <circle cx="20.5" cy="24" r="3.1" class="rail-doc__stamp-ring rail-doc__stamp-ring--inner"/>
      <path d="M18.6 24h3.8M20.5 22.1v3.8" class="rail-doc__stamp-ring"/>
    </g>
  </g>
  <g class="rail-doc__layer rail-doc__layer--done">
    <rect x="5.6" y="8.6" width="20.8" height="21" rx="1" class="rail-doc__frame"/>
    <path d="M10 13h12M10 16.5h8" class="rail-doc__lines"/>
    <g class="rail-doc__seal">
      <circle cx="16" cy="24" r="4.4" class="rail-doc__seal-disc"/>
      <path d="M13.9 24.1l1.5 1.5 2.9-3.1" class="rail-doc__seal-check"/>
    </g>
  </g>
</svg>`;

type Rail = {
  rail: HTMLElement;
  token: HTMLElement;
  sheet: SVGPathElement;
  numbers: HTMLElement[];
  /** 레일 안 기준: 첫·마지막 번호 중심 y, 선 x */
  centers: number[];
  stage: number;
  /** 지금 앉은 칸(-1은 아직 안 앉음) */
  gap: number;
  placed: boolean;
  done: boolean;
  morph: { from: number[]; to: number[]; start: number } | null;
  current: number[];
  visible: boolean;
};

const MORPH_MS = 560;

function ease(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

/** 칸 k(0부터, 모두 gaps개) → 서류 모양: 첫 칸은 상담 메모, 그다음은 서류 묶음, 뒤쪽은 접수증(완료는 마지막 도장을 지날 때) */
function stageFor(gap: number, gaps: number): number {
  if (gap <= 0) return 0;
  if (gaps <= 2) return 1;
  return 1 + Math.min(1, Math.floor(((gap - 1) * 2) / (gaps - 1)));
}

export function RailDocument() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let rails: Rail[] = [];
    let frame = 0;
    let io: IntersectionObserver | null = null;

    const measure = (item: Rail) => {
      const base = item.rail.getBoundingClientRect();
      item.centers = item.numbers.map((num) => {
        const r = num.getBoundingClientRect();
        return r.top - base.top + r.height / 2;
      });
      const first = item.numbers[0].getBoundingClientRect();
      item.token.style.left = `${first.left - base.left + first.width / 2}px`;
    };

    const setStage = (item: Rail, stage: number, now: number) => {
      if (stage === item.stage) return;
      item.stage = stage;
      item.token.dataset.stage = String(stage);
      item.morph = { from: item.current.slice(), to: SHAPES[stage], start: now };
    };

    /** 칸 k(번호 k와 k+1 사이 선)의 가운데 y */
    const gapCenter = (item: Rail, k: number) => (item.centers[k] + item.centers[k + 1]) / 2;

    const update = (now: number) => {
      frame = 0;
      let animating = false;
      const anchor = window.innerHeight * 0.56;
      for (const item of rails) {
        if (!item.visible || item.centers.length < 3) continue;
        const reading = anchor - item.rail.getBoundingClientRect().top;
        let passed = 0;
        for (const center of item.centers) if (center <= reading) passed += 1;
        const gaps = item.centers.length - 1;
        const gap = Math.min(gaps - 1, Math.max(0, passed - 1));
        const done = passed >= item.centers.length;
        if (gap !== item.gap) {
          item.gap = gap;
          item.token.style.transform = `translate3d(-50%, ${gapCenter(item, gap).toFixed(1)}px, 0) translateY(-50%)`;
          if (item.placed) {
            item.token.classList.remove("is-moving");
            void item.token.offsetWidth;
            item.token.classList.add("is-moving");
          }
          item.placed = true;
        }
        setStage(item, done ? 3 : stageFor(gap, gaps), now);
        if (done !== item.done) {
          item.done = done;
          item.token.classList.toggle("is-done", done);
        }
        item.token.classList.toggle("is-parked", passed === 0);
        if (item.morph) {
          const morph = item.morph;
          const t = Math.min(1, (now - morph.start) / MORPH_MS);
          const k = ease(t);
          item.current = morph.from.map((v, i) => v + (morph.to[i] - v) * k);
          item.sheet.setAttribute("d", toPath(item.current));
          if (t >= 1) item.morph = null;
          else animating = true;
        }
      }
      if (animating) schedule();
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    const remeasure = () => {
      rails.forEach((item) => {
        measure(item);
        item.gap = -1;
        item.placed = false;
      });
      schedule();
    };

    const setup = () => {
      const found = [...document.querySelectorAll<HTMLElement>("#main-content .readability-rail")];
      for (const rail of found) {
        if (rail.querySelector(".rail-doc")) continue;
        const numbers = [...rail.querySelectorAll<HTMLElement>(".readability-timeline__number")];
        if (numbers.length < 3 || rail.offsetParent === null) continue;
        const token = document.createElement("span");
        token.className = "rail-doc";
        token.setAttribute("aria-hidden", "true");
        token.dataset.stage = "0";
        token.innerHTML = MARKUP;
        rail.prepend(token);
        rail.classList.add("has-rail-doc");
        const sheet = token.querySelector<SVGPathElement>(".rail-doc__sheet");
        if (!sheet) continue;
        const item: Rail = {
          rail,
          token,
          sheet,
          numbers,
          centers: [],
          stage: 0,
          gap: -1,
          placed: false,
          done: false,
          morph: null,
          current: SHAPES[0].slice(),
          visible: false,
        };
        measure(item);
        rails.push(item);
      }
      if (!rails.length) return;
      io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const item = rails.find((r) => r.rail === entry.target);
            if (!item) continue;
            item.visible = entry.isIntersecting;
            if (item.visible) {
              measure(item);
              item.gap = -1;
              item.placed = false;
              item.token.classList.add("is-on");
            }
          }
          schedule();
        },
        { rootMargin: "20% 0px 20% 0px" },
      );
      rails.forEach((item) => io?.observe(item.rail));
      window.addEventListener("scroll", schedule, { passive: true });
      window.addEventListener("resize", remeasure);
    };

    // 사진·가계도가 자리를 잡은 뒤 잰다(번호 위치가 바뀌므로 크기 변화도 다시 잰다)
    const timer = window.setTimeout(setup, 700);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(remeasure) : null;
    const main = document.getElementById("main-content");
    if (main && ro) ro.observe(main);

    return () => {
      window.clearTimeout(timer);
      if (frame) cancelAnimationFrame(frame);
      io?.disconnect();
      ro?.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", remeasure);
      rails.forEach((item) => {
        item.token.remove();
        item.rail.classList.remove("has-rail-doc");
      });
      rails = [];
    };
  }, [pathname]);

  return null;
}
