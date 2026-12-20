/**
 * 홈 두 번째 화면 '활동 무대' — 가운데 법무사 사진 둘레를 활동 사진이 두 궤도로 돈다(three.js, WebGL).
 * ActivityOrbit.tsx가 넓은 화면·움직임 허용·WebGL 가능할 때만 동적으로 불러온다(휴대폰 번들에는 없다).
 *
 * - 마우스 위치에 따라 시점이 살짝 움직이고, 사진에 올리면 궤도가 느려지며 그 사진이 커진다.
 * - 끌면 궤도가 돌고(관성), 짧게 누르면 그 기록 페이지로 간다. 터치는 첫 탭에 이름, 두 번째 탭에 이동.
 * - 화면 밖이거나 탭이 숨겨지면 그리기를 멈춘다.
 */
import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  FrontSide,
  Group,
  LineBasicMaterial,
  LineLoop,
  LinearMipmapLinearFilter,
  MathUtils,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  PointsMaterial,
  Raycaster,
  SRGBColorSpace,
  Scene,
  ShaderMaterial,
  TextureLoader,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Texture,
} from "three";

export type OrbitSceneItem = {
  thumb: string;
  /** 사진 아래 가는 띠 색(활동 종류) */
  accent: string;
};

export type OrbitSceneOptions = {
  host: HTMLElement;
  target: HTMLElement;
  tooltip: HTMLElement;
  items: OrbitSceneItem[];
  portrait: { src: string; width: number; height: number };
  /** index: 활동 사진 번호, -1: 가운데 사진, null: 없음 */
  onHover: (index: number | null) => void;
  onOpen: (index: number) => void;
  onReady: () => void;
};

export type OrbitSceneHandle = { destroy: () => void };

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/** 둥근 모서리·사진 꽉 채우기(cover)·뒷면 남색·종류 색 띠·올렸을 때 밝기를 한 셰이더에서 */
const FRAGMENT = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec2 uPlane;
  uniform vec2 uImage;
  uniform float uRadius;
  uniform float uOpacity;
  uniform float uHover;
  uniform float uDim;
  uniform float uLoaded;
  uniform float uAccentOn;
  uniform float uFacing;
  uniform vec3 uBack;
  uniform vec3 uTint;
  uniform vec3 uAccent;
  varying vec2 vUv;

  float roundedBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  void main() {
    vec2 p = (vUv - 0.5) * uPlane;
    float d = roundedBox(p, uPlane * 0.5, uRadius);
    float aa = fwidth(d) * 1.2;
    float mask = 1.0 - smoothstep(-aa, aa, d);
    if (mask <= 0.001) discard;

    vec2 uv = vUv;
    float planeAspect = uPlane.x / uPlane.y;
    float imageAspect = uImage.x / max(uImage.y, 1.0);
    if (imageAspect > planeAspect) {
      uv.x = (uv.x - 0.5) * (planeAspect / imageAspect) + 0.5;
    } else {
      uv.y = (uv.y - 0.5) * (imageAspect / planeAspect) + 0.5;
    }

    vec3 col = mix(uTint, texture2D(uMap, uv).rgb, uLoaded);
    float alpha = mask * uOpacity;

    if (!gl_FrontFacing) {
      // 뒤로 돈 사진은 옅은 남색 판으로(거울 글자 대신)
      col = mix(uBack, uBack * 1.35, vUv.y);
      alpha *= 0.14;
    } else {
      // 옆으로 돌아갈수록 흐려진다(정면일 때 가장 또렷)
      alpha *= mix(0.16, 1.0, smoothstep(-0.05, 0.5, uFacing));
      col *= mix(1.0, 0.52, uDim);
      col += uHover * 0.06;
      float band = step(vUv.y, 0.055) * uAccentOn;
      col = mix(col, uAccent, band);
      // 올렸을 때 테두리 빛
      float rim = smoothstep(-0.05, 0.0, d) * uHover;
      col = mix(col, vec3(1.0), rim * 0.85);
    }

    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`;

const GLOW_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uStrength;
  varying vec2 vUv;
  void main() {
    float r = distance(vUv, vec2(0.5));
    float a = smoothstep(0.5, 0.0, r);
    gl_FragColor = vec4(uColor, a * a * uStrength);
    #include <colorspace_fragment>
  }
`;

type Card = {
  mesh: Mesh<PlaneGeometry, ShaderMaterial>;
  ring: number;
  index: number;
  delay: number;
  hover: number;
  baseY: number;
};

type Ring = {
  tilt: Group;
  spin: Group;
  radius: number;
  speed: number;
};

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

function makeCardMaterial(plane: [number, number], radius: number, accent: Color | null): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    side: accent ? DoubleSide : FrontSide,
    depthWrite: true,
    uniforms: {
      uMap: { value: null },
      uPlane: { value: new Vector2(plane[0], plane[1]) },
      uImage: { value: new Vector2(1, 1) },
      uRadius: { value: radius },
      uOpacity: { value: 0 },
      uHover: { value: 0 },
      uDim: { value: 0 },
      uLoaded: { value: 0 },
      uAccentOn: { value: accent ? 1 : 0 },
      uFacing: { value: 1 },
      uBack: { value: new Color("#1c3552") },
      uTint: { value: new Color("#d9d0c3") },
      uAccent: { value: accent ?? new Color("#152a45") },
    },
  });
}

export function createActivityOrbit(options: OrbitSceneOptions): OrbitSceneHandle {
  const { host, target, tooltip, items, portrait, onHover, onOpen, onReady } = options;

  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  const canvas = renderer.domElement;
  canvas.className = "activity-orbit__gl";
  host.appendChild(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 100);
  const loader = new TextureLoader();
  const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const textures: Texture[] = [];
  const disposables: { dispose: () => void }[] = [];

  /* ── 가운데 법무사 사진 + 뒤의 은은한 빛 ─────────────────────────── */
  const PORTRAIT_H = 3.4;
  const PORTRAIT_W = PORTRAIT_H * 0.86;
  const portraitGeo = new PlaneGeometry(PORTRAIT_W, PORTRAIT_H);
  const portraitMat = makeCardMaterial([PORTRAIT_W, PORTRAIT_H], 0.16, null);
  const portraitMesh = new Mesh(portraitGeo, portraitMat);
  portraitMesh.position.set(0, 0.1, 0);
  scene.add(portraitMesh);
  disposables.push(portraitGeo, portraitMat);

  const glowGeo = new PlaneGeometry(7.5, 7.5);
  const glowMat = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: GLOW_FRAGMENT,
    transparent: true,
    depthWrite: false,
    uniforms: { uColor: { value: new Color("#ffffff") }, uStrength: { value: 0.75 } },
  });
  const glow = new Mesh(glowGeo, glowMat);
  glow.position.set(0, 0.1, -0.6);
  scene.add(glow);
  disposables.push(glowGeo, glowMat);

  let portraitReady = false;
  loader.load(portrait.src, (tex) => {
    tex.colorSpace = SRGBColorSpace;
    tex.anisotropy = maxAniso;
    tex.minFilter = LinearMipmapLinearFilter;
    textures.push(tex);
    const img = tex.image as HTMLImageElement;
    portraitMat.uniforms.uMap.value = tex;
    portraitMat.uniforms.uImage.value.set(img.width || portrait.width, img.height || portrait.height);
    portraitMat.uniforms.uLoaded.value = 1;
    portraitReady = true;
  });

  /* ── 두 궤도 ─────────────────────────────────────────────────────── */
  const ringSpecs = [
    { radius: 2.55, count: 0, card: [0.98, 0.66] as [number, number], tiltX: 0.4, tiltZ: -0.1, y: 0.25, speed: 0.09 },
    { radius: 3.4, count: 0, card: [1.08, 0.72] as [number, number], tiltX: 0.2, tiltZ: 0.12, y: -0.35, speed: -0.06 },
  ];
  const innerCount = Math.min(16, Math.round(items.length * 0.44));
  ringSpecs[0].count = innerCount;
  ringSpecs[1].count = Math.max(0, items.length - innerCount);

  const rings: Ring[] = [];
  const cards: Card[] = [];
  let itemCursor = 0;

  ringSpecs.forEach((spec, ringIndex) => {
    const tilt = new Group();
    tilt.rotation.set(spec.tiltX, 0, spec.tiltZ);
    tilt.position.y = spec.y;
    const spin = new Group();
    tilt.add(spin);
    scene.add(tilt);
    rings.push({ tilt, spin, radius: spec.radius, speed: spec.speed });

    // 궤도 선
    const segments = 96;
    const linePos: number[] = [];
    for (let i = 0; i < segments; i += 1) {
      const a = (i / segments) * Math.PI * 2;
      linePos.push(Math.sin(a) * spec.radius, 0, Math.cos(a) * spec.radius);
    }
    const lineGeo = new BufferGeometry();
    lineGeo.setAttribute("position", new Float32BufferAttribute(linePos, 3));
    const lineMat = new LineBasicMaterial({ color: new Color("#152a45"), transparent: true, opacity: 0.13 });
    const line = new LineLoop(lineGeo, lineMat);
    tilt.add(line);
    disposables.push(lineGeo, lineMat);

    const geo = new PlaneGeometry(spec.card[0], spec.card[1]);
    disposables.push(geo);
    for (let i = 0; i < spec.count; i += 1) {
      const item = items[itemCursor];
      const index = itemCursor;
      itemCursor += 1;
      if (!item) break;
      const mat = makeCardMaterial(spec.card, 0.07, new Color(item.accent));
      disposables.push(mat);
      const mesh = new Mesh(geo, mat);
      const angle = (i / spec.count) * Math.PI * 2 + ringIndex * 0.35;
      const baseY = Math.sin(i * 2.3 + ringIndex) * 0.16;
      mesh.position.set(Math.sin(angle) * spec.radius, baseY, Math.cos(angle) * spec.radius);
      mesh.rotation.y = angle;
      mesh.scale.setScalar(0.001);
      mesh.userData.index = index;
      spin.add(mesh);
      cards.push({ mesh, ring: ringIndex, index, delay: (index / Math.max(items.length, 1)) * 0.55, hover: 0, baseY });

      loader.load(item.thumb, (tex) => {
        tex.colorSpace = SRGBColorSpace;
        tex.anisotropy = maxAniso;
        tex.minFilter = LinearMipmapLinearFilter;
        textures.push(tex);
        const img = tex.image as HTMLImageElement;
        mat.uniforms.uMap.value = tex;
        mat.uniforms.uImage.value.set(img.width || 4, img.height || 3);
        mat.uniforms.uLoaded.value = 1;
      });
    }
  });

  /* ── 공간감을 주는 먼지 입자 ─────────────────────────────────────── */
  const dustCount = 420;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i += 1) {
    const r = 2.6 + Math.random() * 4.2;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    dustPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    dustPos[i * 3 + 1] = r * Math.cos(phi) * 0.55;
    dustPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const dustGeo = new BufferGeometry();
  dustGeo.setAttribute("position", new Float32BufferAttribute(dustPos, 3));
  const dustMat = new PointsMaterial({
    color: new Color("#c4b7a3"),
    size: 0.045,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const dust = new Points(dustGeo, dustMat);
  scene.add(dust);
  disposables.push(dustGeo, dustMat);

  /* ── 크기 맞춤 ───────────────────────────────────────────────────── */
  let width = 1;
  let height = 1;
  let distance = 14;
  const resize = () => {
    const rect = host.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const tanHalf = Math.tan(MathUtils.degToRad(camera.fov / 2));
    const needW = ringSpecs[1].radius + 0.5;
    const needH = PORTRAIT_H / 2 + 1.25;
    distance = Math.max(needW / (tanHalf * camera.aspect), needH / tanHalf);
    camera.updateProjectionMatrix();
  };
  resize();
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);

  /* ── 포인터: 시점·올림·끌기·누름 ─────────────────────────────────── */
  const pointer = new Vector2(0, 0);
  const pointerTarget = new Vector2(0, 0);
  let pointerInside = false;
  let dragging = false;
  let dragMoved = 0;
  let downX = 0;
  let downY = 0;
  let downTime = 0;
  let downIndex: number | null = null;
  let lastX = 0;
  let lastMoveTime = 0;
  let spinVelocity = 0;
  let hovered: number | null = null;
  let tappedOnce: number | null = null;
  const raycaster = new Raycaster();
  const tmpDir = new Vector3();
  const tmpPos = new Vector3();
  const tmpToCam = new Vector3();

  const toLocal = (event: PointerEvent) => {
    const rect = host.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    return { x, y };
  };

  const onPointerMove = (event: PointerEvent) => {
    const { x, y } = toLocal(event);
    pointer.set(x, y);
    pointerTarget.set(MathUtils.clamp(x, -1, 1), MathUtils.clamp(y, -1, 1));
    pointerInside = true;
    if (dragging) {
      const dx = event.clientX - lastX;
      const now = performance.now();
      const dt = Math.max(1, now - lastMoveTime) / 1000;
      // 누른 곳에서 가로·세로 어느 쪽으로든 얼마나 멀어졌는지(되돌아와도 줄지 않게 최대값)
      dragMoved = Math.max(dragMoved, Math.hypot(event.clientX - downX, event.clientY - downY));
      const delta = dx * 0.0065;
      for (const ring of rings) ring.spin.rotation.y += delta * Math.sign(ring.speed);
      spinVelocity = MathUtils.clamp(delta / dt, -3, 3);
      lastX = event.clientX;
      lastMoveTime = now;
    }
  };
  const onPointerDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    // 글자 선택·브라우저 기본 이미지 끌기를 막는다(끌기가 시작되면 pointercancel이 와서 끌기가 끊겼다)
    event.preventDefault();
    dragging = true;
    dragMoved = 0;
    downX = event.clientX;
    downY = event.clientY;
    downTime = performance.now();
    lastX = event.clientX;
    lastMoveTime = performance.now();
    spinVelocity = 0;
    target.setPointerCapture?.(event.pointerId);
    onPointerMove(event);
    pick();
    downIndex = hovered;
  };
  /**
   * 누름 판정: 거의 움직이지 않았고(6px 미만), 짧게 눌렀고(0.6초 미만), 누른 사진과 뗀 자리의 사진이 같을 때만 연다.
   * 끌어서 돌린 뒤 놓으면 열리지 않는다(2026-12-20: 끌기 끝에 페이지가 넘어가던 문제).
   */
  const onPointerUp = (event: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    target.releasePointerCapture?.(event.pointerId);
    const wasTap = dragMoved < 6 && performance.now() - downTime < 600;
    const pressed = downIndex;
    downIndex = null;
    if (!wasTap) return;
    pick();
    if (hovered === null || hovered !== pressed) return;
    if (event.pointerType !== "mouse" && tappedOnce !== hovered) {
      tappedOnce = hovered;
      return;
    }
    tappedOnce = null;
    onOpen(hovered);
  };
  /** 브라우저가 끌기를 가로채 취소한 경우 — 끌기만 끝내고 절대 열지 않는다 */
  const onPointerCancel = (event: PointerEvent) => {
    dragging = false;
    downIndex = null;
    target.releasePointerCapture?.(event.pointerId);
  };
  const onDragStart = (event: DragEvent) => event.preventDefault();
  const onPointerLeave = () => {
    pointerInside = false;
    pointerTarget.set(0, 0);
    setHovered(null);
  };
  target.addEventListener("pointermove", onPointerMove);
  target.addEventListener("pointerdown", onPointerDown);
  target.addEventListener("pointerup", onPointerUp);
  target.addEventListener("pointercancel", onPointerCancel);
  target.addEventListener("pointerleave", onPointerLeave);
  target.addEventListener("dragstart", onDragStart);

  const setHovered = (next: number | null) => {
    if (next === hovered) return;
    hovered = next;
    target.style.cursor = next === null ? "" : "pointer";
    onHover(next);
  };

  const pickables: Mesh[] = [portraitMesh, ...cards.map((c) => c.mesh)];
  const pick = () => {
    if (!pointerInside) {
      setHovered(null);
      return;
    }
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickables, false);
    for (const hit of hits) {
      const mesh = hit.object as Mesh;
      if (mesh === portraitMesh) {
        setHovered(-1);
        return;
      }
      mesh.getWorldDirection(tmpDir);
      mesh.getWorldPosition(tmpPos);
      tmpToCam.copy(camera.position).sub(tmpPos);
      if (tmpDir.dot(tmpToCam) <= 0) continue; // 뒤로 돈 사진은 고르지 않는다
      setHovered(mesh.userData.index as number);
      return;
    }
    setHovered(null);
  };

  /* ── 말풍선 위치 ─────────────────────────────────────────────────── */
  const placeTooltip = () => {
    if (hovered === null) return;
    const mesh = hovered === -1 ? portraitMesh : cards.find((c) => c.index === hovered)?.mesh;
    if (!mesh) return;
    mesh.getWorldPosition(tmpPos);
    tmpPos.y += hovered === -1 ? PORTRAIT_H * 0.5 : 0.5 * mesh.scale.y;
    tmpPos.project(camera);
    const x = (tmpPos.x * 0.5 + 0.5) * width;
    const y = (-tmpPos.y * 0.5 + 0.5) * height;
    tooltip.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0) translate(-50%, calc(-100% - 10px))`;
  };

  /* ── 그리기 ──────────────────────────────────────────────────────── */
  let running = false;
  let frame = 0;
  let last = 0;
  let started = 0;
  let elapsed = 0;
  let readyFired = false;
  let spinFactor = 1;

  const render = (now: number) => {
    frame = requestAnimationFrame(render);
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    elapsed += dt;

    if (!portraitReady) return;
    if (!started) started = elapsed;
    const intro = Math.min(1, (elapsed - started) / 1.9);
    if (!readyFired) {
      readyFired = true;
      onReady();
    }

    // 시점
    pointer.lerp(pointerTarget, 0.06);
    camera.position.x += (pointerTarget.x * 0.7 - camera.position.x) * 0.05;
    camera.position.y += (0.35 + pointerTarget.y * 0.4 - camera.position.y) * 0.05;
    camera.position.z = distance + (1 - easeOut(intro)) * 3.5;
    camera.lookAt(0, 0.05, 0);

    // 궤도 회전(올리면 느려짐, 끈 뒤 관성)
    spinFactor += ((hovered !== null ? 0.12 : 1) - spinFactor) * 0.06;
    if (!dragging) {
      spinVelocity *= Math.exp(-dt * 2.4);
      for (const ring of rings) {
        ring.spin.rotation.y += (ring.speed * spinFactor + spinVelocity * Math.sign(ring.speed)) * dt;
      }
    }

    // 등장·올림 효과
    const radiusScale = 0.62 + 0.38 * easeOut(intro);
    for (const card of cards) {
      const p = easeOut(MathUtils.clamp((intro - card.delay) / 0.45, 0, 1));
      const isHovered = hovered === card.index;
      card.hover += ((isHovered ? 1 : 0) - card.hover) * 0.14;
      const mat = card.mesh.material;
      mat.uniforms.uOpacity.value = p;
      mat.uniforms.uHover.value = card.hover;
      const dimTarget = hovered !== null && !isHovered ? 1 : 0;
      mat.uniforms.uDim.value += (dimTarget - mat.uniforms.uDim.value) * 0.1;
      card.mesh.scale.setScalar(Math.max(0.001, p * (1 + card.hover * 0.28)));
      const ring = rings[card.ring];
      const angle = card.mesh.rotation.y;
      const r = ring.radius * radiusScale;
      card.mesh.position.x = Math.sin(angle) * r;
      card.mesh.position.z = Math.cos(angle) * r;
      card.mesh.position.y = card.baseY + Math.sin(elapsed * 0.9 + card.index) * 0.04 + card.hover * 0.12;
      card.mesh.getWorldDirection(tmpDir);
      card.mesh.getWorldPosition(tmpPos);
      tmpToCam.copy(camera.position).sub(tmpPos).normalize();
      mat.uniforms.uFacing.value = tmpDir.dot(tmpToCam);
    }
    portraitMat.uniforms.uOpacity.value = Math.min(1, intro * 2.2);
    portraitMat.uniforms.uHover.value += ((hovered === -1 ? 0.6 : 0) - portraitMat.uniforms.uHover.value) * 0.12;
    portraitMesh.position.y = 0.1 + Math.sin(elapsed * 0.7) * 0.035;
    dust.rotation.y += dt * 0.02;

    if (pointerInside && !dragging) pick();
    placeTooltip();
    renderer.render(scene, camera);
  };

  const start = () => {
    if (running) return;
    running = true;
    last = 0;
    frame = requestAnimationFrame(render);
  };
  const stop = () => {
    running = false;
    cancelAnimationFrame(frame);
  };

  let visible = false;
  const sync = () => (visible && !document.hidden ? start() : stop());
  const io = new IntersectionObserver(
    ([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      sync();
    },
    { threshold: 0.05 },
  );
  io.observe(host);
  document.addEventListener("visibilitychange", sync);

  return {
    destroy() {
      stop();
      io.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", sync);
      target.removeEventListener("pointermove", onPointerMove);
      target.removeEventListener("pointerdown", onPointerDown);
      target.removeEventListener("pointerup", onPointerUp);
      target.removeEventListener("pointercancel", onPointerCancel);
      target.removeEventListener("pointerleave", onPointerLeave);
      target.removeEventListener("dragstart", onDragStart);
      target.style.cursor = "";
      for (const tex of textures) tex.dispose();
      for (const item of disposables) item.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
