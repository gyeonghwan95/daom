"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { DocSceneHandle } from "@/components/readability/doc-scene";
import { DOC_SCENE, docSceneProgress, docSceneRatio } from "@/lib/readability/doc-scene-layout";

/**
 * 서류 3D 장면 자리(2026-12-25 A③) — '내 서류 체크' 바로 아래, 업무 페이지에 한 번.
 *
 * - 서류 이름은 그 페이지 서류 체크 목록을 그대로 받는다. 글자는 data-name(CSS로 그림)이라 본문 글자가 두 번 늘지 않는다.
 * - 처음에는 같은 비율의 정지 그림(쌓인 서류 + 접수 도장)이 보인다. 칸 높이를 미리 잡아 글이 밀리지 않는다.
 * - 화면 가까이 오면 그때 three.js를 불러와 스크롤에 맞춰 움직인다.
 *   움직임 줄이기, 데이터 절약, WebGL 없음, 불러오기 실패면 정지 그림이 그대로 남는다.
 */

function canUseWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(context);
  } catch {
    return false;
  }
}

export function DocScene({ items }: { items: string[] }) {
  const names = items.slice(0, DOC_SCENE.max);
  const rootRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);
  const key = names.join("\n");

  useEffect(() => {
    const root = rootRef.current;
    const host = hostRef.current;
    if (!root || !host || typeof IntersectionObserver === "undefined") return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let scene: DocSceneHandle | null = null;
    let near: IntersectionObserver | null = null;
    let cancelled = false;
    let frame = 0;

    const update = () => {
      frame = 0;
      const rect = root.getBoundingClientRect();
      scene?.setProgress(docSceneProgress(rect.top, rect.height, window.innerHeight));
    };
    const onScroll = () => {
      if (scene && !frame) frame = window.requestAnimationFrame(update);
    };
    const stop = () => {
      cancelled = true;
      near?.disconnect();
      near = null;
      window.cancelAnimationFrame(frame);
      frame = 0;
      scene?.destroy();
      scene = null;
      setLive(false);
    };
    const start = () => {
      cancelled = false;
      const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
      if (media.matches || saveData) return;
      near = new IntersectionObserver(
        ([entry]) => {
          if (!entry?.isIntersecting) return;
          near?.disconnect();
          near = null;
          if (!canUseWebGL()) return;
          void import("@/components/readability/doc-scene")
            .then(async ({ createDocScene }) => {
              // 이름을 그림으로 그리므로 글꼴이 온 뒤에
              await document.fonts?.ready;
              if (cancelled) return;
              scene = createDocScene({ host, names: key.split("\n"), onReady: () => setLive(true), onLost: stop });
              update();
            })
            .catch(() => undefined);
        },
        { rootMargin: "240px 0px" },
      );
      near.observe(root);
    };
    const onMotionChange = () => {
      stop();
      start();
    };

    start();
    media.addEventListener("change", onMotionChange);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      media.removeEventListener("change", onMotionChange);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      stop();
    };
  }, [key]);

  return (
    <div
      ref={rootRef}
      className="doc-scene"
      data-live={live || undefined}
      style={{ aspectRatio: String(docSceneRatio(names.length)) }}
      role="img"
      aria-label={`준비 서류 ${names.length}가지가 차례로 쌓이고 접수 도장이 찍히는 그림`}
    >
      <div className="doc-scene__poster" aria-hidden="true" style={{ "--n": names.length } as CSSProperties}>
        {names.map((name, i) => (
          <span key={name} className="doc-scene__sheet" data-name={name} style={{ "--i": i } as CSSProperties} />
        ))}
        <span className="doc-scene__stamp" />
      </div>
      <div ref={hostRef} className="doc-scene__host" aria-hidden="true" />
    </div>
  );
}
