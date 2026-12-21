"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { ActivityPhoto } from "@/lib/activity-orbit";
import { HERO_SCENE_CLIPS } from "@/lib/home-hero-scene";
import type { OrbitSceneHandle } from "@/components/home/activity-orbit-scene";

/** 활동 종류 색 — /about 연도별 활동 범례(tl-*)와 같은 색 */
const KIND_COLOR: Record<string, string> = {
  policy: "#1d4e89",
  lecture: "#23665c",
  press: "#8a4b0f",
  award: "#7a5d00",
  community: "#5a4688",
  credential: "#46596f",
  office: "#152a45",
};

const DESKTOP_QUERY = "(min-width: 64rem) and (prefers-reduced-motion: no-preference)";

function canUseWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

type ActivityOrbitProps = {
  photos: ActivityPhoto[];
  portrait: { src: string; width: number; height: number; label: string; href: string };
  /** 정적 HTML·휴대폰·WebGL 없는 환경에서 그대로 보이는 사진 */
  children: ReactNode;
};

/**
 * 데스크톱 '활동 무대' 껍데기. 3D(three.js)는 넓은 화면·움직임 허용·WebGL일 때만, 첫 화면이 그려진 뒤
 * 쉬는 틈에 불러온다. 그 전·그 밖의 환경에서는 children(법무사 사진)이 그대로 보인다.
 * 캔버스는 꾸밈(aria-hidden)이고 같은 기록은 아래 언론·대외활동 화면과 /about에 글 링크로 있다.
 */
export function ActivityOrbit({ photos, portrait, children }: ActivityOrbitProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [hovered, setHovered] = useState<number | null>(null);

  useEffect(() => {
    const media = window.matchMedia(DESKTOP_QUERY);
    let handle: OrbitSceneHandle | null = null;
    let cancelled = false;
    let idle = 0;

    const teardown = () => {
      cancelled = true;
      if (idle) {
        if (typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idle);
        else clearTimeout(idle);
        idle = 0;
      }
      handle?.destroy();
      handle = null;
      setReady(false);
      setHovered(null);
    };

    const setup = () => {
      cancelled = false;
      if (!media.matches || !canUseWebGL()) return;
      const run = async () => {
        idle = 0;
        const { createActivityOrbit } = await import("@/components/home/activity-orbit-scene");
        if (cancelled || !stageRef.current || !hostRef.current || !tipRef.current) return;
        handle = createActivityOrbit({
          host: hostRef.current,
          target: stageRef.current,
          tooltip: tipRef.current,
          items: photos.map((photo) => ({ thumb: photo.thumb, accent: KIND_COLOR[photo.kind] ?? "#152a45" })),
          portrait,
          // 가운데 화면은 첫 장면 영상을 이어 튼다(같은 파일이라 이미 받은 만큼은 다시 받지 않는다)
          reel: HERO_SCENE_CLIPS.map(({ src, poster }) => ({ src, poster })),
          pauseSource: document.querySelector<HTMLElement>(".hero-scene"),
          onHover: setHovered,
          onOpen: (index) => {
            const href = index === -1 ? portrait.href : photos[index]?.href;
            if (!href) return;
            if (href.startsWith("/")) router.push(href);
            else window.open(href, "_blank", "noopener");
          },
          onReady: () => setReady(true),
        });
      };
      // 첫 화면(영상·문구)을 먼저 그리고, 쉬는 틈에 3D를 준비한다
      if (typeof window.requestIdleCallback === "function") {
        idle = window.requestIdleCallback(() => void run(), { timeout: 2500 });
      } else {
        idle = Number(setTimeout(() => void run(), 1200));
      }
    };

    const onChange = () => {
      teardown();
      setup();
    };

    setup();
    media.addEventListener("change", onChange);
    return () => {
      media.removeEventListener("change", onChange);
      teardown();
    };
  }, [photos, portrait, router]);

  const item = hovered !== null && hovered >= 0 ? photos[hovered] : null;

  return (
    <div ref={stageRef} className={`activity-orbit swiper-no-swiping${ready ? " is-ready" : ""}`}>
      <div className="activity-orbit__fallback">{children}</div>
      <div ref={hostRef} className="activity-orbit__host" aria-hidden="true">
        <div ref={tipRef} className={`activity-orbit__tip${hovered !== null ? " is-shown" : ""}`}>
          {item ? (
            <>
              <span className="activity-orbit__tip-kind" style={{ background: KIND_COLOR[item.kind] }}>
                {item.kindLabel}
              </span>
              <strong className="activity-orbit__tip-title">{item.title}</strong>
              <span className="activity-orbit__tip-meta">{item.meta}</span>
              <span className="activity-orbit__tip-cta">눌러서 기록 보기 →</span>
            </>
          ) : hovered === -1 ? (
            <>
              <strong className="activity-orbit__tip-title">{portrait.label}</strong>
              <span className="activity-orbit__tip-cta">눌러서 소개 보기 →</span>
            </>
          ) : null}
        </div>
      </div>
      {ready ? (
        <p className="activity-orbit__hint" aria-hidden="true">
          활동 사진 {photos.length}장 · 끌어서 돌리고, 사진을 누르면 기록이 열립니다
        </p>
      ) : null}
    </div>
  );
}
