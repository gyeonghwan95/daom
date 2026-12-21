/**
 * 홈 데스크톱(한 화면씩 넘기기): 첫 장면 → 두 번째 화면 이어짐.
 *
 * 첫 장면에서 아래로 넘기면, 지금 흐르는 영상 장면(정지 화면)이 화면에서 떨어져 나와 작아지며
 * 두 번째 화면 가운데 법무사 사진 자리에 내려앉고, 그 자리에서 실제 사진(3D 활동 무대)으로 녹아든다.
 * 두 화면은 Swiper가 평소처럼 위로 밀고, 이 장면은 그 위에 떠 있는 한 장(position: fixed)만 움직인다.
 *
 * - 3D 무대가 준비됐으면 무대가 알려 준 사진 자리(.activity-orbit__anchor), 아니면 그냥 사진(.home-trust__photo)으로.
 * - 영상이 아직 없으면(첫 프레임 전·데이터 절약) 포스터 사진으로 한다.
 * - 움직임 줄이기에서는 한 화면 넘기기 자체가 꺼지므로 여기까지 오지 않는다.
 * - 돌려준 함수를 부르면 바로 끝낸다(도중에 다른 화면으로 넘기면 첫 장면 영상이 숨은 채 남지 않게).
 */

const EASE = "cubic-bezier(0.65, 0, 0.25, 1)";
/** 영상 위쪽에 박힌 로고 띠·아래쪽 자막 띠는 떠 오지 않는다(첫 장면도 이 부분은 잘라 내거나 그늘로 가린다) */
const CROP_TOP = 0.1;
const CROP_BOTTOM = 0.82;
/** 첫 장면 영상의 object-position(세로) — globals.css .scene-media__video와 같아야 한다 */
const FRAME_FOCUS_Y = 0.38;
/** 내려앉을 때 얼굴이 가운데 오게(세로 기준점) */
const LAND_FOCUS_Y = 0.35;

type Box = { left: number; top: number; width: number; height: number };

function place(el: HTMLElement, box: Box) {
  el.style.left = `${box.left}px`;
  el.style.top = `${box.top}px`;
  el.style.width = `${box.width}px`;
  el.style.height = `${box.height}px`;
}

function boxKeyframe(box: Box) {
  return { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` };
}

/** 지금 보이는 장면(영상, 없으면 포스터)을 로고·자막 띠를 뺀 한 장으로 떠 온다 — 같은 출처라 캔버스에 그릴 수 있다 */
function snapshot(
  media: HTMLElement,
): { canvas: HTMLCanvasElement; vw: number; vh: number; clip: number; time: number } | null {
  const video = media.querySelector<HTMLVideoElement>("video.is-active");
  // 몇 번째 영상의 몇 초인지 — 두 번째 화면 가운데 영상이 그 자리에서 이어 튼다
  let clip = 0;
  let time = 0;
  const poster = media.querySelector<HTMLImageElement>(".scene-media__poster");
  let source: CanvasImageSource | null = null;
  let vw = 0;
  let vh = 0;
  if (video && video.readyState >= 2 && video.videoWidth > 0) {
    source = video;
    vw = video.videoWidth;
    vh = video.videoHeight;
    clip = Math.max(0, Array.from(media.querySelectorAll("video")).indexOf(video));
    time = video.currentTime;
  } else if (poster?.complete && poster.naturalWidth > 0) {
    source = poster;
    vw = poster.naturalWidth;
    vh = poster.naturalHeight;
  }
  if (!source) return null;
  try {
    const canvas = document.createElement("canvas");
    canvas.width = vw;
    canvas.height = Math.round(vh * (CROP_BOTTOM - CROP_TOP));
    canvas.getContext("2d")?.drawImage(source, 0, vh * CROP_TOP, vw, canvas.height, 0, 0, vw, canvas.height);
    return { canvas, vw, vh, clip, time };
  } catch {
    return null;
  }
}

function copyCanvas(src: HTMLCanvasElement): HTMLCanvasElement {
  const copy = document.createElement("canvas");
  copy.width = src.width;
  copy.height = src.height;
  copy.getContext("2d")?.drawImage(src, 0, 0);
  return copy;
}

export function runHeroMorph({
  root,
  from,
  to,
  duration = 900,
}: {
  /** Swiper 뿌리(넘김이 끝났을 때 화면의 맨 위) */
  root: HTMLElement;
  /** 첫 장면 슬라이드 */
  from: HTMLElement;
  /** 두 번째 화면 슬라이드 */
  to: HTMLElement;
  duration?: number;
}): () => void {
  const noop = () => undefined;
  const media = from.querySelector<HTMLElement>(".scene-media");
  const frame = media?.querySelector<HTMLElement>(".scene-media__frame");
  const hero = from.querySelector<HTMLElement>(".hero-scene");
  const stage = to.querySelector<HTMLElement>(".home-trust__stage");
  // 3D 무대가 만들어졌으면(그리기 시작 전이라도) 무대가 계산한 사진 자리로, 아니면 그냥 사진으로
  const anchor = to.querySelector<HTMLElement>(".activity-orbit__anchor");
  const target = anchor ?? to.querySelector<HTMLElement>(".home-trust__photo");
  if (!media || !frame || !hero || !target || typeof Element.prototype.animate !== "function") return noop;

  const shot = snapshot(media);
  if (!shot) return noop;

  // 두 번째 화면의 등장 효과(아래에서 떠오름)를 이 무대에만 끈다 — 내려앉을 자리가 움직이지 않게
  stage?.classList.add("is-morph-target");
  // 3D 무대로 내려앉을 때는 3D가 그려지기 전 잠깐 보이는 대체 사진을 숨긴다(겹쳐 비치지 않게)
  if (anchor) stage?.classList.add("is-morph-3d");

  const mediaRect = media.getBoundingClientRect();
  const frameRect = frame.getBoundingClientRect();
  const heroRect = hero.getBoundingClientRect();
  const targetRect = target.getBoundingClientRect();
  const toRect = to.getBoundingClientRect();
  const rootRect = root.getBoundingClientRect();
  // 넘김이 끝났을 때의 자리: 두 번째 화면이 뿌리 맨 위에 온다
  const end: Box = {
    left: targetRect.left - toRect.left + rootRect.left,
    top: targetRect.top - toRect.top + rootRect.top,
    width: targetRect.width,
    height: targetRect.height,
  };
  const endRadius = getComputedStyle(target).borderRadius || "18px";

  // 첫 장면에서 영상이 실제로 그려진 자리(cover) 가운데 떠 온 부분 — 겹쳐 놓으면 한 점도 어긋나지 않는다
  const scale = Math.max(frameRect.width / shot.vw, frameRect.height / shot.vh);
  const shownW = shot.vw * scale;
  const shownH = shot.vh * scale;
  const startPic: Box = {
    left: frameRect.left - mediaRect.left + (frameRect.width - shownW) * 0.5,
    top: frameRect.top - mediaRect.top + (frameRect.height - shownH) * FRAME_FOCUS_Y + shownH * CROP_TOP,
    width: shownW,
    height: shownH * (CROP_BOTTOM - CROP_TOP),
  };
  // 내려앉은 자리에서는 사진 칸을 꽉 채우고(cover) 얼굴이 가운데
  const aspect = shot.canvas.width / shot.canvas.height;
  const endW = Math.max(end.width, end.height * aspect);
  const endH = endW / aspect;
  const endPic: Box = {
    left: (end.width - endW) * 0.5,
    top: (end.height - endH) * LAND_FOCUS_Y,
    width: endW,
    height: endH,
  };

  const overlay = document.createElement("div");
  overlay.className = "hero-morph";
  overlay.setAttribute("aria-hidden", "true");
  place(overlay, mediaRect);

  // 아래층: 첫 장면 그늘만큼 투명하게(제목·글이 그대로 비쳐 보인다) / 위층: 온전한 장면이 떠오르며 차오른다
  const under = document.createElement("div");
  under.className = "hero-morph__layer hero-morph__layer--masked";
  under.style.setProperty("--mask-x", `${heroRect.left - mediaRect.left}px`);
  under.style.setProperty("--mask-y", `${heroRect.top - mediaRect.top}px`);
  under.style.setProperty("--mask-w", `${heroRect.width}px`);
  under.style.setProperty("--mask-h", `${heroRect.height}px`);
  const over = document.createElement("div");
  over.className = "hero-morph__layer";
  const pics = [shot.canvas, copyCanvas(shot.canvas)];
  [under, over].forEach((layer, i) => {
    const pic = pics[i];
    pic.className = "hero-morph__img";
    place(pic, startPic);
    layer.appendChild(pic);
    overlay.appendChild(layer);
  });

  document.body.appendChild(overlay);
  media.style.visibility = "hidden";

  // 3D 무대: 시점 당김 없이 기다렸다가, 장면이 녹아들 때 사진을 띄운다
  const landAt = duration * 0.82;
  window.dispatchEvent(
    new CustomEvent("daom:hero-morph", { detail: { hold: landAt, clip: shot.clip, time: shot.time } }),
  );
  const reveal = anchor
    ? null
    : target.animate([{ opacity: 0 }, { opacity: 0, offset: 0.78 }, { opacity: 1 }], {
        duration: duration * 1.05,
        easing: "linear",
      });

  const timing: KeyframeAnimationOptions = { duration, easing: EASE, fill: "forwards" };
  const fly = overlay.animate(
    [
      { ...boxKeyframe(mediaRect), borderRadius: "0px", boxShadow: "0 0 0 0 rgb(5 12 22 / 0)" },
      { boxShadow: "0 40px 80px -30px rgb(5 12 22 / 0.55)", offset: 0.55 },
      { ...boxKeyframe(end), borderRadius: endRadius, boxShadow: "0 24px 48px -24px rgb(5 12 22 / 0.3)" },
    ],
    timing,
  );
  for (const pic of pics) pic.animate([boxKeyframe(startPic), boxKeyframe(endPic)], timing);
  over.animate([{ opacity: 0 }, { opacity: 1 }], { duration: duration * 0.42, easing: "ease-in-out", fill: "forwards" });
  const fade = overlay.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: duration * 0.32,
    delay: landAt,
    easing: "ease-in-out",
    fill: "forwards",
  });

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    overlay.remove();
    media.style.visibility = "";
    reveal?.cancel();
    // 내려앉은 뒤에는 평소 규칙으로 — 3D가 아직 준비 전이면 대체 사진이 다시 보인다
    stage?.classList.remove("is-morph-target", "is-morph-3d");
  };
  Promise.all([fly.finished, fade.finished]).then(cleanup, cleanup);
  // 애니메이션이 멈춘 채 남는 경우(탭 숨김 등)만 치운다 — 아직 재생 중이면 다시 기다린다
  const guard = () => {
    if (cleaned) return;
    if (fly.playState === "running" || fade.playState === "running") {
      window.setTimeout(guard, 500);
      return;
    }
    cleanup();
  };
  window.setTimeout(guard, duration * 1.6);
  return cleanup;
}
