/**
 * 부산 관할 지도 3D 장면 — 16개 구·군을 실제 경계 모양으로 세우고(three.js, WebGL),
 * 고른 구는 남색으로 높이 솟고 같은 등기소 관할 구는 반쯤 솟으며, 사무소에서 그 등기소까지 금빛 길이 그려진다.
 * RegistryMapClient가 넓은 화면·움직임 허용·WebGL 가능할 때만 동적으로 불러온다(휴대폰 번들에는 없다).
 *
 * - 구 이름 단추(접근 가능한 진짜 버튼)는 그대로 두고, 이 장면이 매 프레임 각 구의 화면 위치로 옮겨 준다.
 * - 구를 눌러도(광선 판정) 단추를 눌러도 같은 선택이 된다. 마우스 위치에 따라 시점이 살짝 움직인다.
 * - 화면 밖이거나 탭이 숨겨지면 그리기를 멈춘다.
 */
import {
  AmbientLight,
  BufferGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  LineBasicMaterial,
  LineLoop,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  QuadraticBezierCurve3,
  Raycaster,
  RingGeometry,
  Scene,
  ShadowMaterial,
  Shape,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { BUSAN_DISTRICT_SHAPES, BUSAN_MAP_HEIGHT, BUSAN_MAP_PLACES } from "@/lib/geo/busan-district-shapes";
import type { BusanRegistryOfficeId } from "@/lib/geo/busan-registry";

export type RegistrySelection = { district: string; officeId: BusanRegistryOfficeId; same: readonly string[] };

export type RegistrySceneHandle = {
  select: (selection: RegistrySelection) => void;
  hover: (district: string | null) => void;
  destroy: () => void;
};

type Options = {
  host: HTMLElement;
  /** 구 이름 → 단추(화면 위치를 옮겨 준다) */
  labels: Map<string, HTMLElement>;
  officeLabel: HTMLElement | null;
  initial: RegistrySelection;
  onPick: (district: string) => void;
  onReady: () => void;
};

const H_BASE = 1.3;
const H_SAME = 2.9;
const H_SELECTED = 5.4;
const H_HOVER = 0.9;

const NAVY = new Color("#152a45");
const PAPER = new Color("#ffffff");
const SAME = new Color("#d9e0ea");
const SIDE_PAPER = new Color("#d9cfbd");
const SIDE_SAME = new Color("#aeb9c9");
const SIDE_NAVY = new Color("#0c1a2c");
const GOLD = new Color("#b8913f");

/** 작은 구가 몰린 원도심은 이름이 겹치지 않게 조금 옮긴다(지도 좌표) */
const LABEL_NUDGE: Record<string, [number, number]> = {
  서구: [-2.6, 4.2],
  중구: [2.6, 3.2],
  동구: [0.6, -1],
  연제구: [-0.6, 0.6],
  수영구: [-0.8, 0.8],
  // 사무소 표시(재송동)와 겹치지 않게 동쪽으로
  해운대구: [5, 1.5],
};

const toWorld = (x: number, y: number) => new Vector3(x - 50, 0, y - BUSAN_MAP_HEIGHT / 2);

type DistrictMesh = {
  name: string;
  group: Group;
  top: MeshStandardMaterial;
  side: MeshStandardMaterial;
  outline: LineBasicMaterial;
  height: number;
  target: number;
  delay: number;
  label: Vector3;
};

export function createRegistryMapScene({ host, labels, officeLabel, initial, onPick, onReady }: Options): RegistrySceneHandle {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.domElement.className = "registry-map__canvas";
  host.appendChild(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 1, 600);

  scene.add(new AmbientLight(0xffffff, 0.9));
  scene.add(new HemisphereLight(0xfffcf5, 0xb9c8d8, 0.9));
  const sun = new DirectionalLight(0xffffff, 1.35);
  sun.position.set(-34, 70, 46);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -64;
  sun.shadow.camera.right = 64;
  sun.shadow.camera.top = 64;
  sun.shadow.camera.bottom = -64;
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 200;
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0008;
  scene.add(sun);

  // 바다 위에 지는 그림자만 받는 바닥(색은 CSS 배경)
  const ground = new Mesh(new PlaneGeometry(260, 260), new ShadowMaterial({ color: 0x152a45, opacity: 0.16 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.01;
  ground.receiveShadow = true;
  scene.add(ground);

  // ── 구·군
  const office = BUSAN_MAP_PLACES.office;
  const districts: DistrictMesh[] = BUSAN_DISTRICT_SHAPES.map((shape) => {
    const group = new Group();
    const top = new MeshStandardMaterial({ color: PAPER.clone(), roughness: 0.82, metalness: 0 });
    const side = new MeshStandardMaterial({ color: SIDE_PAPER.clone(), roughness: 0.9, metalness: 0 });
    const outline = new LineBasicMaterial({ color: 0x8c98a8, transparent: true, opacity: 0.55 });
    for (const ring of shape.rings) {
      const s = new Shape(ring.map(([x, y]) => new Vector2(x - 50, -(y - BUSAN_MAP_HEIGHT / 2))));
      const geometry = new ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 1 });
      geometry.rotateX(-Math.PI / 2);
      const mesh = new Mesh(geometry, [top, side]);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.district = shape.name;
      group.add(mesh);
      // 윗면 테두리(단위 높이 1에 그려 두고 group 크기로 따라 올라간다)
      const points: number[] = [];
      for (const [x, y] of ring) points.push(x - 50, 1.002, y - BUSAN_MAP_HEIGHT / 2);
      const lineGeometry = new BufferGeometry();
      lineGeometry.setAttribute("position", new Float32BufferAttribute(points, 3));
      group.add(new LineLoop(lineGeometry, outline));
    }
    group.scale.y = 0.001;
    scene.add(group);
    const nudge = LABEL_NUDGE[shape.name] ?? [0, 0];
    const distance = Math.hypot(shape.label[0] - office[0], shape.label[1] - office[1]);
    return {
      name: shape.name,
      group,
      top,
      side,
      outline,
      height: 0.001,
      target: H_BASE,
      delay: distance * 14,
      label: toWorld(shape.label[0] + nudge[0], shape.label[1] + nudge[1]),
    };
  });
  const byName = new Map(districts.map((d) => [d.name, d]));
  const districtAt = (x: number, y: number) =>
    BUSAN_DISTRICT_SHAPES.find((shape) => shape.rings.some((ring) => inside([x, y], ring)))?.name ?? "";

  // ── 등기소·사무소 기둥
  const pinGeometry = new CylinderGeometry(0.85, 0.85, 1, 28);
  const pins = new Map<BusanRegistryOfficeId, { mesh: Mesh; material: MeshStandardMaterial; at: Vector3; district: string }>();
  (["deunggiguk", "dongbu", "nambusan", "seobu", "bukbusan"] as BusanRegistryOfficeId[]).forEach((id) => {
    const [x, y] = BUSAN_MAP_PLACES[id];
    const material = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0.15 });
    const mesh = new Mesh(pinGeometry, material);
    mesh.castShadow = true;
    scene.add(mesh);
    pins.set(id, { mesh, material, at: toWorld(x, y), district: districtAt(x, y) });
  });
  const officeAt = toWorld(office[0], office[1]);
  const officeDistrict = districtAt(office[0], office[1]);
  const officePin = new Mesh(
    new CylinderGeometry(1, 1, 1, 32),
    new MeshStandardMaterial({ color: NAVY, roughness: 0.45, metalness: 0.2 }),
  );
  officePin.castShadow = true;
  scene.add(officePin);
  const officeCap = new Mesh(new CircleGeometry(0.62, 32), new MeshBasicMaterial({ color: 0xffffff }));
  officeCap.rotation.x = -Math.PI / 2;
  scene.add(officeCap);

  // 퍼지는 고리(사무소·고른 등기소)
  const ringGeometry = new RingGeometry(0.9, 1.25, 48);
  const makeHalo = (color: Color) => {
    const material = new MeshBasicMaterial({ color, transparent: true, opacity: 0.6, side: DoubleSide, depthWrite: false });
    const mesh = new Mesh(ringGeometry, material);
    mesh.rotation.x = -Math.PI / 2;
    scene.add(mesh);
    return { mesh, material };
  };
  const officeHalo = makeHalo(GOLD);
  const pinHalo = makeHalo(GOLD);

  // ── 사무소 → 등기소 금빛 길
  const routeMaterial = new MeshStandardMaterial({
    color: GOLD,
    emissive: new Color("#7a5a1c"),
    emissiveIntensity: 0.55,
    roughness: 0.35,
    metalness: 0.45,
  });
  let route: Mesh | null = null;
  let routeCurve: QuadraticBezierCurve3 | null = null;
  let routeStart = 0;
  const comet = new Mesh(new SphereGeometry(0.55, 20, 16), new MeshBasicMaterial({ color: 0xfff4d6 }));
  comet.visible = false;
  scene.add(comet);

  let selection = initial;
  let hovered: string | null = null;
  let started = 0;

  const heightOf = (name: string) => byName.get(name)?.height ?? H_BASE;

  const buildRoute = () => {
    if (route) {
      scene.remove(route);
      route.geometry.dispose();
    }
    const pin = pins.get(selection.officeId);
    if (!pin) return;
    const from = officeAt.clone().setY(targetOf(officeDistrict) + 2.4);
    const to = pin.at.clone().setY(targetOf(pin.district) + 3.2);
    const span = from.distanceTo(to);
    const mid = from.clone().lerp(to, 0.5).setY(Math.max(from.y, to.y) + 3 + span * 0.42);
    routeCurve = new QuadraticBezierCurve3(from, mid, to);
    route = new Mesh(new TubeGeometry(routeCurve, 96, 0.3, 10, false), routeMaterial);
    route.castShadow = true;
    route.geometry.setDrawRange(0, 0);
    scene.add(route);
    routeStart = performance.now();
  };

  const targetOf = (name: string) => {
    if (name === selection.district) return H_SELECTED;
    if (selection.same.includes(name)) return H_SAME;
    return H_BASE;
  };

  const applySelection = () => {
    for (const d of districts) d.target = targetOf(d.name) + (hovered === d.name ? H_HOVER : 0);
    for (const [id, pin] of pins) {
      const active = id === selection.officeId;
      pin.material.color.set(active ? GOLD : new Color("#ffffff"));
      pin.material.emissive.set(active ? new Color("#5c4214") : new Color("#000000"));
    }
    buildRoute();
  };

  // ── 카메라 맞추기(지도 전체가 들어오게 거리 조절)
  const corners = [
    toWorld(0, 0),
    toWorld(100, 0),
    toWorld(0, BUSAN_MAP_HEIGHT),
    toWorld(100, BUSAN_MAP_HEIGHT),
    toWorld(0, 0).setY(H_SELECTED + 4),
    toWorld(100, 0).setY(H_SELECTED + 4),
  ];
  const look = new Vector3(0, 0, 3);
  let distance = 150;
  const ELEVATION = MathUtils.degToRad(52);
  const placeCamera = (yaw: number, pitch: number) => {
    const el = ELEVATION + pitch;
    camera.position.set(
      look.x + Math.sin(yaw) * Math.cos(el) * distance,
      look.y + Math.sin(el) * distance,
      look.z + Math.cos(yaw) * Math.cos(el) * distance,
    );
    camera.lookAt(look);
    camera.updateMatrixWorld();
  };
  const fit = () => {
    let lo = 40;
    let hi = 400;
    for (let i = 0; i < 22; i++) {
      distance = (lo + hi) / 2;
      placeCamera(0, 0);
      const fits = corners.every((c) => {
        const p = c.clone().project(camera);
        return Math.abs(p.x) < 0.95 && Math.abs(p.y) < 0.93;
      });
      if (fits) hi = distance;
      else lo = distance;
    }
    distance = hi;
  };

  let width = 0;
  let height = 0;
  const resize = () => {
    const rect = host.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    fit();
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(host);

  // ── 마우스: 시점 흔들기, 구 위에 올리기·누르기
  const pointer = new Vector2(0, 0);
  const aim = new Vector2(0, 0);
  const raycaster = new Raycaster();
  let pointerInside = false;
  const ndc = new Vector2();
  const pick = (event: PointerEvent) => {
    const rect = renderer.domElement.getBoundingClientRect();
    ndc.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects(
      districts.flatMap((d) => d.group.children.filter((child) => child instanceof Mesh)),
      false,
    )[0];
    return (hit?.object.userData.district as string | undefined) ?? null;
  };
  const onMove = (event: PointerEvent) => {
    const rect = host.getBoundingClientRect();
    pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, ((event.clientY - rect.top) / rect.height) * 2 - 1);
    pointerInside = true;
    if (event.target === renderer.domElement) {
      const name = pick(event);
      if (name !== hovered) setHover(name);
      renderer.domElement.style.cursor = name ? "pointer" : "";
    }
  };
  const onLeave = () => {
    pointerInside = false;
    setHover(null);
  };
  const onClick = (event: PointerEvent) => {
    const name = pick(event);
    if (name) onPick(name);
  };
  host.addEventListener("pointermove", onMove);
  host.addEventListener("pointerleave", onLeave);
  renderer.domElement.addEventListener("click", onClick as EventListener);

  const setHover = (name: string | null) => {
    if (hovered === name) return;
    hovered = name;
    for (const [n, el] of labels) el.classList.toggle("is-hover", n === name);
    for (const d of districts) d.target = targetOf(d.name) + (hovered === d.name ? H_HOVER : 0);
  };

  // ── 그리기
  let raf = 0;
  let visible = true;
  let last = performance.now();
  const projected = new Vector3();
  const frame = (now: number) => {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!started) started = now;
    const since = now - started;

    // 시점: 마우스 쪽으로 살짝(안에 없으면 가운데로)
    aim.lerp(pointerInside ? pointer : new Vector2(0, 0), 1 - Math.exp(-dt * 3));
    placeCamera(aim.x * MathUtils.degToRad(7), aim.y * MathUtils.degToRad(-3.5));

    // 구 높이: 처음엔 사무소에서 먼 순서로 물결처럼 솟고, 그 뒤엔 목표 높이로 부드럽게
    const k = 1 - Math.exp(-dt * 7);
    for (const d of districts) {
      const goal = since > d.delay ? d.target : 0.001;
      d.height += (goal - d.height) * k;
      d.group.scale.y = d.height;
      const selected = d.name === selection.district;
      const same = selection.same.includes(d.name);
      d.top.color.lerp(selected ? NAVY : same ? SAME : PAPER, k);
      d.side.color.lerp(selected ? SIDE_NAVY : same ? SIDE_SAME : SIDE_PAPER, k);
      d.outline.color.set(selected ? 0x6d84a3 : 0x8c98a8);
    }

    // 기둥은 서 있는 구 높이 위에
    for (const [id, pin] of pins) {
      const active = id === selection.officeId;
      const tall = active ? 3.2 : 1.6;
      pin.mesh.scale.y += (tall - pin.mesh.scale.y) * k;
      pin.mesh.position.set(pin.at.x, heightOf(pin.district) + pin.mesh.scale.y / 2, pin.at.z);
      if (active) {
        const t = ((now / 1600) % 1 + 1) % 1;
        pinHalo.mesh.position.set(pin.at.x, heightOf(pin.district) + 0.03, pin.at.z);
        pinHalo.mesh.scale.setScalar(1 + t * 1.8);
        pinHalo.material.opacity = 0.6 * (1 - t);
      }
    }
    const officeTop = heightOf(officeDistrict);
    officePin.scale.y = 2.4;
    officePin.position.set(officeAt.x, officeTop + 1.2, officeAt.z);
    officeCap.position.set(officeAt.x, officeTop + 2.41, officeAt.z);
    const ot = ((now / 2000) % 1 + 1) % 1;
    officeHalo.mesh.position.set(officeAt.x, officeTop + 0.03, officeAt.z);
    officeHalo.mesh.scale.setScalar(1 + ot * 2.2);
    officeHalo.material.opacity = 0.55 * (1 - ot);

    // 길: 구가 다 솟은 뒤 0.9초에 걸쳐 그려지고, 빛 알갱이가 사무소에서 등기소로 흐른다
    if (route && routeCurve) {
      const begin = Math.max(routeStart, started + 900);
      const p = MathUtils.clamp((now - begin) / 900, 0, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      const total = route.geometry.index?.count ?? 0;
      route.geometry.setDrawRange(0, Math.floor((total * eased) / 60) * 60);
      comet.visible = p >= 1;
      if (comet.visible) {
        const t = ((now - begin - 900) / 1800) % 1;
        routeCurve.getPoint(t, comet.position);
        comet.scale.setScalar(0.7 + Math.sin(t * Math.PI) * 0.6);
      }
    }

    renderer.render(scene, camera);

    // 이름 단추를 구 윗면 위치로
    for (const d of districts) {
      const el = labels.get(d.name);
      if (!el) continue;
      projected.copy(d.label).setY(d.height + 0.4).project(camera);
      el.style.setProperty("--lx", `${((projected.x + 1) / 2) * width}px`);
      el.style.setProperty("--ly", `${((1 - projected.y) / 2) * height}px`);
    }
    if (officeLabel) {
      projected.copy(officeAt).setY(officeTop + 2.8).project(camera);
      officeLabel.style.setProperty("--lx", `${((projected.x + 1) / 2) * width}px`);
      officeLabel.style.setProperty("--ly", `${((1 - projected.y) / 2) * height}px`);
    }

    if (visible) raf = requestAnimationFrame(frame);
  };

  const io = new IntersectionObserver(([entry]) => {
    visible = Boolean(entry?.isIntersecting) && document.visibilityState === "visible";
    if (visible && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  });
  io.observe(host);
  const onVisibility = () => {
    visible = document.visibilityState === "visible" && host.getBoundingClientRect().bottom > 0;
    if (visible && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };
  document.addEventListener("visibilitychange", onVisibility);

  applySelection();
  // 첫 그림을 그린 뒤에 '준비됨'을 알린다(단추가 제자리로 옮겨진 다음 바뀌게)
  requestAnimationFrame(() => {
    started = 0;
    onReady();
  });

  return {
    select(next) {
      selection = next;
      applySelection();
    },
    hover(name) {
      setHover(name);
    },
    destroy() {
      cancelAnimationFrame(raf);
      raf = 0;
      visible = false;
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      renderer.domElement.removeEventListener("click", onClick as EventListener);
      for (const el of labels.values()) {
        el.style.removeProperty("--lx");
        el.style.removeProperty("--ly");
        el.classList.remove("is-hover");
      }
      officeLabel?.style.removeProperty("--lx");
      officeLabel?.style.removeProperty("--ly");
      scene.traverse((object) => {
        if (object instanceof Mesh || object instanceof LineLoop) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          for (const material of materials) material.dispose();
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

function inside(pt: [number, number], ring: [number, number][]) {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
