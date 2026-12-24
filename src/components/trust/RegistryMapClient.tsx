"use client";

import { useEffect, useRef, useState } from "react";
import {
  BUSAN_FAMILY_COURT,
  BUSAN_REGISTRY_OFFICES,
  type BusanRegistryOfficeId,
} from "@/lib/geo/busan-registry";
import { trackCtaEvent } from "@/lib/admin-ops/track-client";
import type { RegistrySceneHandle } from "@/components/trust/registry-map-scene";

/** 3D 지도는 넓은 화면·움직임 허용일 때만(휴대폰은 아래 칸 모식도) */
const DESKTOP_QUERY = "(min-width: 64rem) and (prefers-reduced-motion: no-preference)";

function canUseWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

/**
 * 부산 16개 구·군 모식도 — 위치를 대략 나타낸 칸(가로 100 × 세로 76 좌표의 가운데 점).
 * 실제 지도 모양이 아니라 서로의 방향만 맞춘 그림이라 화면에도 그렇게 적는다.
 */
const TILES: { name: string; x: number; y: number }[] = [
  { name: "북구", x: 30, y: 24 },
  { name: "금정구", x: 52, y: 8 },
  { name: "기장군", x: 86, y: 14 },
  { name: "강서구", x: 9, y: 40 },
  { name: "사상구", x: 25, y: 40 },
  { name: "부산진구", x: 42, y: 38 },
  { name: "동래구", x: 55, y: 20 },
  { name: "연제구", x: 58, y: 32 },
  { name: "해운대구", x: 82, y: 30 },
  { name: "사하구", x: 16, y: 58 },
  { name: "서구", x: 32, y: 62 },
  { name: "동구", x: 42, y: 50 },
  { name: "남구", x: 57, y: 47 },
  { name: "수영구", x: 71, y: 42 },
  { name: "중구", x: 47, y: 66 },
  { name: "영도구", x: 62, y: 68 },
];
const TILE_W = 14;
const TILE_H = 9;
const MAP_H = 76;

/** 등기소 위치 점(주소 기준 대략 위치) */
const PINS: Record<BusanRegistryOfficeId, { x: number; y: number }> = {
  deunggiguk: { x: 52, y: 27 },
  dongbu: { x: 70, y: 22 },
  nambusan: { x: 64, y: 45 },
  seobu: { x: 12, y: 47 },
  bukbusan: { x: 31, y: 31 },
};
/** 사무소(센텀동로, 동해선 재송역·센텀역 도보 5분) */
const OFFICE = { x: 75, y: 36 };

const OFFICE_BY_DISTRICT: Record<string, BusanRegistryOfficeId> = Object.fromEntries(
  Object.values(BUSAN_REGISTRY_OFFICES).flatMap((office) => office.districts.map((district) => [district, office.id])),
);
/** 3D 장면에 넘기는 선택: 고른 구, 그 등기소, 같은 등기소 관할의 다른 구 */
function selectionFor(name: string) {
  const id = OFFICE_BY_DISTRICT[name] ?? "deunggiguk";
  return { district: name, officeId: id, same: BUSAN_REGISTRY_OFFICES[id].districts.filter((d) => d !== name) };
}

export type MapPhoto = { src: string; srcSet?: string; label: string };

/** 사무소 → 등기소 곡선(가운데를 살짝 들어 올린 2차 곡선) */
function routePath(to: { x: number; y: number }) {
  const mx = (OFFICE.x + to.x) / 2;
  const my = (OFFICE.y + to.y) / 2;
  const dx = to.x - OFFICE.x;
  const dy = to.y - OFFICE.y;
  const len = Math.hypot(dx, dy) || 1;
  const bend = Math.min(10, len * 0.28);
  return `M${OFFICE.x} ${OFFICE.y} Q${mx - (dy / len) * bend} ${my + (dx / len) * bend} ${to.x} ${to.y}`;
}

/**
 * 부산 관할 지도 — 구·군을 누르면 그 지역 부동산등기를 신청하는 등기소가 사무소에서 선으로 이어지고,
 * 사무소가 직접 찍은 등기소·구청 사진과 주소가 나온다(2026-12-20).
 * 관할은 src/lib/geo/busan-registry.ts(공식 기준) 하나만 쓴다.
 */
export function RegistryMapClient({
  initialDistrict = "해운대구",
  registryPhotos,
  guPhotos,
}: {
  initialDistrict?: string;
  registryPhotos: Record<BusanRegistryOfficeId, MapPhoto>;
  /** 구·군 이름 → 구청 사진 */
  guPhotos: Record<string, MapPhoto>;
}) {
  const [district, setDistrict] = useState(OFFICE_BY_DISTRICT[initialDistrict] ? initialDistrict : "해운대구");
  const [is3d, setIs3d] = useState(false);
  const [inView, setInView] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const officeLabelRef = useRef<HTMLSpanElement>(null);
  const labelRefs = useRef(new Map<string, HTMLElement>());
  const sceneRef = useRef<RegistrySceneHandle | null>(null);
  const pickRef = useRef<(name: string) => void>(() => {});
  const districtRef = useRef(district);
  const officeId = OFFICE_BY_DISTRICT[district] ?? "deunggiguk";
  const office = BUSAN_REGISTRY_OFFICES[officeId];
  const photo = registryPhotos[officeId];
  const guPhoto = guPhotos[district];
  const pin = PINS[officeId];

  // 화면에 들어오면 칸·점·선이 차례로 나타난다
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (typeof IntersectionObserver === "undefined") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- 관찰기가 없는 브라우저는 바로 보이게
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setInView(true);
        observer.disconnect();
      },
      { threshold: 0.3 },
    );
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  const pick = (name: string) => {
    if (name === district) return;
    setDistrict(name);
    trackCtaEvent("registry-map");
  };

  useEffect(() => {
    pickRef.current = pick;
  });

  // 넓은 화면: 지도 가까이 오면 three.js 장면을 불러와 실제 구 경계 모양으로 세운다(실패하면 칸 모식도 그대로)
  useEffect(() => {
    const root = rootRef.current;
    const host = hostRef.current;
    if (!root || !host) return;
    const media = window.matchMedia(DESKTOP_QUERY);
    let cancelled = false;
    let near: IntersectionObserver | null = null;

    const teardown = () => {
      cancelled = true;
      near?.disconnect();
      near = null;
      sceneRef.current?.destroy();
      sceneRef.current = null;
      setIs3d(false);
    };

    const setup = () => {
      cancelled = false;
      if (!media.matches || !canUseWebGL() || typeof IntersectionObserver === "undefined") return;
      near = new IntersectionObserver(
        ([entry]) => {
          if (!entry?.isIntersecting) return;
          near?.disconnect();
          near = null;
          void import("@/components/trust/registry-map-scene")
            .then(({ createRegistryMapScene }) => {
              if (cancelled || !hostRef.current) return;
              sceneRef.current = createRegistryMapScene({
                host: hostRef.current,
                labels: labelRefs.current,
                officeLabel: officeLabelRef.current,
                initial: selectionFor(districtRef.current),
                onPick: (name) => pickRef.current(name),
                onReady: () => {
                  if (!cancelled) setIs3d(true);
                },
              });
            })
            .catch(() => {});
        },
        { rootMargin: "600px 0px" },
      );
      near.observe(root);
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
  }, []);

  useEffect(() => {
    districtRef.current = district;
    sceneRef.current?.select(selectionFor(district));
  }, [district]);

  return (
    <div ref={rootRef} className={`registry-map${inView ? " is-in" : ""}${is3d ? " is-3d" : ""}`}>
      <p className="registry-map__lead">부동산이 있는 구·군을 누르면 신청하는 등기소가 나옵니다.</p>
      <div className="registry-map__layout">
        <div className="registry-map__board" role="group" aria-label="부산 구·군 선택">
          <div ref={hostRef} className="registry-map__host" aria-hidden="true" />
          {/* 선은 칸 아래(구 이름을 가리지 않게), 점은 칸 위에 그린다 */}
          <svg className="registry-map__lines registry-map__lines--route" viewBox={`0 0 100 ${MAP_H}`} aria-hidden>
            <path key={officeId} d={routePath(pin)} pathLength={1} className="registry-map__route" />
          </svg>
          <svg className="registry-map__lines" viewBox={`0 0 100 ${MAP_H}`} aria-hidden>
            {(Object.keys(PINS) as BusanRegistryOfficeId[]).map((id) => (
              <g key={id} className={`registry-map__pin${id === officeId ? " is-active" : ""}`}>
                {id === officeId ? <circle cx={PINS[id].x} cy={PINS[id].y} r={4.2} className="registry-map__pin-halo" /> : null}
                <circle cx={PINS[id].x} cy={PINS[id].y} r={id === officeId ? 2.3 : 1.5} />
              </g>
            ))}
            <g className="registry-map__office">
              <circle cx={OFFICE.x} cy={OFFICE.y} r="3.6" className="registry-map__office-pulse" />
              <circle cx={OFFICE.x} cy={OFFICE.y} r="1.9" className="registry-map__office-dot" />
            </g>
          </svg>
          {TILES.map((tile, index) => {
            const tileOffice = OFFICE_BY_DISTRICT[tile.name];
            const selected = tile.name === district;
            const sameOffice = !selected && tileOffice === officeId;
            return (
              <button
                key={tile.name}
                type="button"
                className={`registry-map__tile${selected ? " is-selected" : ""}${sameOffice ? " is-same" : ""}`}
                style={
                  {
                    left: `${tile.x - TILE_W / 2}%`,
                    top: `${((tile.y - TILE_H / 2) / MAP_H) * 100}%`,
                    width: `${TILE_W}%`,
                    height: `${(TILE_H / MAP_H) * 100}%`,
                    "--i": index,
                  } as React.CSSProperties
                }
                aria-pressed={selected}
                ref={(el) => {
                  if (el) labelRefs.current.set(tile.name, el);
                  else labelRefs.current.delete(tile.name);
                }}
                onPointerEnter={() => sceneRef.current?.hover(tile.name)}
                onPointerLeave={() => sceneRef.current?.hover(null)}
                onClick={() => pick(tile.name)}
              >
                {tile.name}
              </button>
            );
          })}
          <span
            ref={officeLabelRef}
            className="registry-map__office-label"
            style={{ left: `${OFFICE.x}%`, top: `${(OFFICE.y / MAP_H) * 100}%` }}
            aria-hidden
          >
            사무소
          </span>
        </div>

        <div key={officeId + district} className="registry-map__card" aria-live="polite">
          {photo ? (
            <figure className="registry-map__photo">
              {/* 파생본은 서버 감싸개(RegistryMap)가 골라 준다 */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.src}
                srcSet={photo.srcSet}
                sizes="(min-width: 1024px) 360px, 90vw"
                alt={`${photo.label} 건물 — 다옴법무사사무소가 직접 찍은 사진`}
                width={1200}
                height={900}
                loading="lazy"
                decoding="async"
              />
              <figcaption>사무소가 직접 찍은 사진</figcaption>
            </figure>
          ) : null}
          <p className="registry-map__kicker">{district} 부동산등기</p>
          <p className="registry-map__name">{office.name}</p>
          <p className="registry-map__address">{office.address}</p>
          <p className="registry-map__scope">관할: {office.districts.join("·")}</p>
          {office.note ? <p className="registry-map__note">{office.note}</p> : null}
          <ul className="registry-map__more">
            <li>
              {guPhoto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={guPhoto.src}
                  srcSet={guPhoto.srcSet}
                  sizes="64px"
                  alt={`${guPhoto.label} — 다옴법무사사무소가 직접 찍은 사진`}
                  width={1200}
                  height={900}
                  loading="lazy"
                  decoding="async"
                  className="registry-map__thumb"
                />
              ) : null}
              <span>
                <strong>취득세 신고</strong> 부동산이 있는 {district.endsWith("군") ? "군청" : "구청"}({district})
              </span>
            </li>
            <li>
              <span>
                <strong>법인등기</strong> 부산 어느 구·군이든 부산지방법원 등기국
              </span>
            </li>
            <li>
              <span>
                <strong>상속포기·한정승인</strong> {BUSAN_FAMILY_COURT.name}({BUSAN_FAMILY_COURT.address})
              </span>
            </li>
          </ul>
        </div>
      </div>
      {is3d ? (
        <p className="registry-map__source">구·군 경계: 통계청 행정구역 경계 자료를 단순화한 모양입니다.</p>
      ) : null}
      <p className="registry-map__foot">
        그림은 위치를 대략 나타낸 것입니다. 상속·유증 등기는 관할 특례(부동산등기법 제7조의3)로 다른 등기소에서도 할 수 있어,
        접수처는 상담할 때 등기부와 주소로 다시 확인합니다.
      </p>
    </div>
  );
}
