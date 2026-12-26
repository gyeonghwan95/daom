/**
 * 서류 3D 장면(three.js) — 준비 서류가 한 장씩 내려와 계단처럼 쌓이고, 마지막 장에 접수 도장이 찍힌다(2026-12-25 A③).
 * DocScene이 화면 가까이 왔을 때만 동적으로 불러온다. 첫 화면 번들에는 없다.
 *
 * - 진행은 밖에서 정한 값(0~1, 스크롤)만 따른다. 되돌려 올리면 서류도 되돌아 올라간다.
 * - 늘 돌아가는 그리기가 없다: 목표 진행값에 다 닿으면 멈추고, 스크롤로 값이 바뀔 때만 다시 그린다.
 * - 뒤 장의 이름 줄이 가려지지 않게 앞으로 조금씩 밀어 쌓는다.
 */
import {
  AmbientLight,
  BoxGeometry,
  CanvasTexture,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShadowMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";
import { DOC_SCENE as S, docSceneDepth, docSceneTimeline } from "@/lib/readability/doc-scene-layout";

export type DocSceneHandle = { setProgress: (value: number) => void; destroy: () => void };

const NAVY = "#152a45";
const GOLD = "#a87f2f";
const INK = "#b3302a";
const TEX_W = 1024;

/** 이름은 그대로 쓴다 — 길면 글자를 줄이고, 그래도 넘치면 두 줄로 나눈다 */
function drawName(ctx: CanvasRenderingContext2D, name: string, x: number, mid: number, max: number, family: string) {
  ctx.fillStyle = NAVY;
  ctx.textBaseline = "middle";
  for (let size = 46; size >= 36; size -= 2) {
    ctx.font = `700 ${size}px ${family}`;
    if (ctx.measureText(name).width <= max) {
      ctx.fillText(name, x, mid);
      return;
    }
  }
  ctx.font = `700 33px ${family}`;
  const lines = ["", ""];
  let row = 0;
  for (const ch of name) {
    if (row === 0 && ctx.measureText(lines[0] + ch).width > max) row = 1;
    lines[row] += ch;
  }
  // 낱말 가운데가 잘리지 않게 앞줄 끝 띄어쓰기·가운뎃점에서 나눈다
  const cut = Math.max(lines[0].lastIndexOf(" "), lines[0].lastIndexOf("·"), lines[0].lastIndexOf("("));
  if (lines[1] && cut > lines[0].length * 0.5) {
    const at = lines[0][cut] === "(" ? cut : cut + 1;
    lines[1] = lines[0].slice(at) + lines[1];
    lines[0] = lines[0].slice(0, at);
  }
  while (ctx.measureText(lines[1]).width > max && lines[1].length > 4) lines[1] = `${lines[1].slice(0, -2)}…`;
  ctx.fillText(lines[0].trim(), x, mid - 20);
  ctx.fillText(lines[1].trim(), x, mid + 20);
}

function paperTexture(name: string, index: number, family: string): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = TEX_W;
  canvas.height = Math.round((TEX_W * S.paperH) / S.paperW);
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#fffdf8";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const strip = (TEX_W * S.step) / S.paperW;
    ctx.fillStyle = GOLD;
    ctx.fillRect(0, 0, 14, canvas.height);
    ctx.font = `800 34px ${family}`;
    ctx.textBaseline = "middle";
    ctx.fillText(String(index + 1), 48, strip / 2);
    drawName(ctx, name, 104, strip / 2, TEX_W - 150, family);
    ctx.fillStyle = "rgba(21,42,69,0.16)";
    ctx.fillRect(48, strip - 4, TEX_W - 96, 2);
    // 본문 줄(글자가 아니라 줄 모양)
    ctx.fillStyle = "rgba(21,42,69,0.1)";
    for (let y = strip + 44, i = 0; y < canvas.height - 30; y += 46, i += 1) ctx.fillRect(48, y, (TEX_W - 96) * [0.94, 0.86, 0.9, 0.62][i % 4], 11);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function stampTexture(family: string): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 320;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(160, 160, 142, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(160, 160, 120, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = `800 108px ${family}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("접수", 160, 166);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function createDocScene({ host, names, onReady, onLost }: { host: HTMLElement; names: string[]; onReady: () => void; onLost: () => void }): DocSceneHandle {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.domElement.className = "doc-scene__canvas";
  host.appendChild(renderer.domElement);

  const family = getComputedStyle(document.body).fontFamily;
  const n = names.length;
  const depth = docSceneDepth(n);
  const scene = new Scene();
  const camera = new PerspectiveCamera(24, 1, 0.5, 80);

  scene.add(new AmbientLight(0xffffff, 0.95));
  scene.add(new HemisphereLight(0xfffcf5, 0xd9cfbd, 0.9));
  const sun = new DirectionalLight(0xffffff, 1.5);
  sun.position.set(-4, 10, 3.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const reach = Math.max(S.paperW, depth) * 0.75 + 1;
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 30 });
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0006;
  scene.add(sun);

  const ground = new Mesh(new PlaneGeometry(40, 40), new ShadowMaterial({ color: 0x152a45, opacity: 0.18 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const edge = new MeshStandardMaterial({ color: "#e9dfca", roughness: 0.95 });
  const paperGeometry = new BoxGeometry(S.paperW, S.paperT, S.paperH);
  const sheets = names.map((name, i) => {
    const face = new MeshStandardMaterial({ map: paperTexture(name, i, family), roughness: 0.92 });
    const mesh = new Mesh(paperGeometry, [edge, edge, face, edge, edge, edge]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return {
      mesh,
      face,
      rest: new Vector3(i % 2 ? 0.05 : -0.04, S.paperT * (i + 0.6) + i * 0.012, -depth / 2 + S.paperH / 2 + i * S.step),
      turn: MathUtils.degToRad([-0.9, 0.7, -0.4, 1][i % 4]),
    };
  });

  // 접수 도장: 나무 손잡이 + 받침, 찍힌 자국
  const last = sheets[n - 1];
  const at = new Vector3(S.paperW / 2 - 1.05, last.rest.y + S.paperT, last.rest.z + S.paperH / 2 - 0.95);
  const stamp = new Group();
  const wood = new MeshStandardMaterial({ color: "#7a4a22", roughness: 0.55 });
  const base = new Mesh(new CylinderGeometry(0.72, 0.72, 0.26, 40), new MeshStandardMaterial({ color: INK, roughness: 0.6 }));
  base.position.y = 0.13;
  const neck = new Mesh(new CylinderGeometry(0.26, 0.5, 0.85, 32), wood);
  neck.position.y = 0.68;
  const knob = new Mesh(new SphereGeometry(0.4, 32, 24), wood);
  knob.position.y = 1.3;
  for (const mesh of [base, neck, knob]) mesh.castShadow = true;
  stamp.add(base, neck, knob);
  scene.add(stamp);

  const mark = new Mesh(
    new PlaneGeometry(1.45, 1.45),
    new MeshBasicMaterial({ map: stampTexture(family), transparent: true, opacity: 0, depthWrite: false }),
  );
  mark.rotation.set(-Math.PI / 2, 0, MathUtils.degToRad(-9));
  mark.position.copy(at).setY(at.y + 0.012);
  scene.add(mark);

  const look = new Vector3(0, 0, 0);
  const ELEVATION = MathUtils.degToRad(57);
  const YAW = MathUtils.degToRad(-7);
  const corners = [-1, 1].flatMap((x) => [-1, 1].map((z) => new Vector3((x * (S.paperW + 0.35)) / 2, 0, (z * (depth + 0.3)) / 2)));
  const fit = () => {
    let lo = 4;
    let hi = 60;
    for (let i = 0; i < 20; i += 1) {
      const distance = (lo + hi) / 2;
      camera.position.set(Math.sin(YAW) * Math.cos(ELEVATION) * distance, Math.sin(ELEVATION) * distance, Math.cos(YAW) * Math.cos(ELEVATION) * distance);
      camera.lookAt(look);
      camera.updateMatrixWorld();
      const fits = corners.every((corner) => {
        const p = corner.clone().project(camera);
        return Math.abs(p.x) < 0.8 && Math.abs(p.y) < 0.86;
      });
      if (fits) hi = distance;
      else lo = distance;
    }
  };

  const timeline = docSceneTimeline(n);
  const ease = (t: number) => 1 - Math.pow(1 - t, 3);
  const pose = (p: number) => {
    sheets.forEach(({ mesh, rest, turn }, i) => {
      const [from, to] = timeline.sheets[i];
      const t = ease(MathUtils.clamp((p - from) / (to - from), 0, 1));
      mesh.visible = t > 0;
      mesh.position.set(rest.x + (1 - t) * (i % 2 ? 1.6 : -1.6), rest.y + (1 - t) * 3.4, rest.z - (1 - t) * 0.8);
      mesh.rotation.set((1 - t) * -0.55, turn + (1 - t) * (i % 2 ? -0.35 : 0.35), (1 - t) * (i % 2 ? 0.25 : -0.25));
    });
    const [down, hit, up] = timeline.stamp;
    const fall = MathUtils.clamp((p - down) / (hit - down), 0, 1);
    const lift = MathUtils.clamp((p - hit) / (up - hit), 0, 1);
    stamp.visible = fall > 0 && lift < 1;
    stamp.position.set(at.x + lift * 1.6, at.y + (1 - fall * fall) * 3.2 + ease(lift) * 3.6, at.z);
    stamp.rotation.set(0, 0, (1 - fall) * -0.3 - lift * 0.35);
    mark.material.opacity = p >= hit ? 0.92 : 0;
  };

  let target = 0;
  let current = 0;
  let frame = 0;
  let before = 0;
  const draw = (now: number) => {
    frame = 0;
    const dt = Math.min(0.05, (now - before) / 1000 || 0.016);
    before = now;
    current += (target - current) * (1 - Math.exp(-dt * 9));
    if (Math.abs(target - current) < 0.0008) current = target;
    pose(current);
    renderer.render(scene, camera);
    if (current !== target) frame = window.requestAnimationFrame(draw);
  };
  const wake = () => {
    if (frame) return;
    before = performance.now();
    frame = window.requestAnimationFrame(draw);
  };

  const resize = () => {
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    fit();
    pose(current);
    renderer.render(scene, camera);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  const onContextLost = (event: Event) => {
    event.preventDefault();
    onLost();
  };
  renderer.domElement.addEventListener("webglcontextlost", onContextLost);
  onReady();

  return {
    setProgress(value) {
      target = MathUtils.clamp(value, 0, 1);
      wake();
    },
    destroy() {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      scene.traverse((object) => {
        if (!(object instanceof Mesh)) return;
        object.geometry.dispose();
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
          material.map?.dispose();
          material.dispose();
        }
      });
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
