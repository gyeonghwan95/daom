"use client";

import { useId, useState, useSyncExternalStore } from "react";
import { InquiryStartButton } from "@/components/consultation/InquiryStartButton";
import { trackCtaEvent } from "@/lib/admin-ops/track-client";
import {
  HEIR_LIMITS,
  agreementSigners,
  computeHeirs,
  fractionText,
  normalizeHeirInput,
  type HeirInput,
} from "@/lib/case-file/heirs";
import {
  getServerCaseFileStore,
  readCaseFileStore,
  saveCaseFileAnswers,
  saveHeirInput,
  subscribeCaseFileStore,
} from "@/lib/case-file/memory";

const DEFAULT_INPUT: HeirInput = { spouse: true, children: 2, parents: 0, siblings: 0 };

/** SVG 좌표(가로 640) */
const W = 640;
const NODE_W = 92;
const NODE_H = 66;
const ROW = { parent: 58, self: 200, child: 342 } as const;

type Node = {
  key: string;
  x: number;
  y: number;
  /** 카드 폭(형제자매가 많으면 좁아진다) */
  w?: number;
  title: string;
  sub?: string;
  share?: { num: number; den: number };
  kind: "deceased" | "heir" | "other";
};

type Line = { key: string; d: string; heir: boolean };

function spread(count: number, center: number, gap: number): number[] {
  const start = center - ((count - 1) * gap) / 2;
  return Array.from({ length: count }, (_, i) => start + i * gap);
}

function layout(input: HeirInput) {
  const result = computeHeirs(input);
  const heirKeys = new Set(result.heirs.map((h) => h.key));
  const shareOf = (key: string) => result.heirs.find((h) => h.key === key);
  const nodes: Node[] = [];
  const lines: Line[] = [];

  const showSiblings = input.children === 0 && input.parents === 0 && input.siblings > 0;
  // 고인은 가운데, 배우자는 오른쪽 — 형제자매가 보이면 왼쪽에 자리를 준다
  const selfX = showSiblings ? (input.spouse ? 420 : 560) : input.spouse ? W / 2 - 64 : W / 2;
  nodes.push({ key: "deceased", x: selfX, y: ROW.self, title: "고인", sub: "돌아가신 분", kind: "deceased" });

  const spouseX = selfX + 128;
  if (input.spouse) {
    const heir = shareOf("spouse");
    nodes.push({
      key: "spouse",
      x: spouseX,
      y: ROW.self,
      title: "배우자",
      sub: heir ? undefined : "상속인 아님",
      share: heir,
      kind: heir ? "heir" : "other",
    });
    lines.push({
      key: "marriage",
      d: `M${selfX + NODE_W / 2} ${ROW.self} H${spouseX - NODE_W / 2}`,
      heir: Boolean(heir),
    });
  }

  // 자녀 — 부부 사이(또는 고인 아래)에서 내려온다
  if (input.children > 0) {
    const from = input.spouse ? (selfX + spouseX) / 2 : selfX;
    const gap = Math.min(104, (W - 40) / input.children);
    const xs = spread(input.children, from, gap);
    const barY = (ROW.self + ROW.child) / 2;
    lines.push({
      key: "child-stem",
      d: `M${from} ${input.spouse ? ROW.self : ROW.self + NODE_H / 2} V${barY}`,
      heir: true,
    });
    if (xs.length > 1) lines.push({ key: "child-bar", d: `M${xs[0]} ${barY} H${xs[xs.length - 1]}`, heir: true });
    xs.forEach((x, i) => {
      const key = `child-${i}`;
      const heir = shareOf(key);
      nodes.push({
        key,
        x,
        y: ROW.child,
        title: input.children > 1 ? `자녀 ${i + 1}` : "자녀",
        share: heir,
        kind: heir ? "heir" : "other",
      });
      lines.push({ key: `child-line-${i}`, d: `M${x} ${barY} V${ROW.child - NODE_H / 2}`, heir: Boolean(heir) });
    });
  }

  // 부모 — 고인 위. 자녀가 있으면 흐리게(상속인 아님)
  if (input.parents > 0) {
    const xs = spread(input.parents, selfX, 120);
    const barY = (ROW.parent + ROW.self) / 2;
    xs.forEach((x, i) => {
      const key = `parent-${i}`;
      const heir = heirKeys.has(key) ? shareOf(key) : undefined;
      nodes.push({
        key,
        x,
        y: ROW.parent,
        title: heir?.label ?? (input.parents > 1 ? (i === 0 ? "아버지" : "어머니") : "부모"),
        sub: heir ? undefined : "상속인 아님",
        share: heir,
        kind: heir ? "heir" : "other",
      });
      lines.push({ key: `parent-line-${i}`, d: `M${x} ${ROW.parent + NODE_H / 2} V${barY}`, heir: Boolean(heir) });
    });
    if (xs.length > 1) lines.push({ key: "parent-bar", d: `M${xs[0]} ${barY} H${xs[xs.length - 1]}`, heir: result.rank === "parent" });
    lines.push({ key: "parent-stem", d: `M${selfX} ${barY} V${ROW.self - NODE_H / 2}`, heir: result.rank === "parent" });
  }

  // 형제자매 — 고인 왼쪽, 위에서 묶는다(같은 부모). 배우자가 있으면 흐리게
  if (showSiblings) {
    // 배우자가 있으면 형제자매는 상속인이 아니므로 한 장으로 묶어 흐리게 둔다
    const count = input.spouse ? 1 : input.siblings;
    const gap = Math.min(104, (selfX - NODE_W / 2 - 24) / count);
    const w = Math.min(NODE_W, gap - 8);
    const xs = Array.from({ length: count }, (_, i) => selfX - gap * (count - i));
    const bracketY = ROW.self - NODE_H / 2 - 26;
    lines.push({
      key: "sibling-bar",
      d: `M${xs[0]} ${bracketY} H${selfX}`,
      heir: result.rank === "sibling",
    });
    lines.push({ key: "sibling-self", d: `M${selfX} ${bracketY} V${ROW.self - NODE_H / 2}`, heir: result.rank === "sibling" });
    xs.forEach((x, i) => {
      const key = `sibling-${i}`;
      const heir = heirKeys.has(key) ? shareOf(key) : undefined;
      nodes.push({
        key,
        x,
        y: ROW.self,
        w,
        title: "형제자매",
        sub: heir ? undefined : input.spouse ? `${input.siblings}명 · 상속인 아님` : "상속인 아님",
        share: heir,
        kind: heir ? "heir" : "other",
      });
      lines.push({ key: `sibling-line-${i}`, d: `M${x} ${bracketY} V${ROW.self - NODE_H / 2}`, heir: Boolean(heir) });
    });
  }

  const top = input.parents > 0 ? ROW.parent - NODE_H / 2 - 12 : ROW.self - NODE_H / 2 - (showSiblings ? 44 : 14);
  const bottom = input.children > 0 ? ROW.child + NODE_H / 2 + 14 : ROW.self + NODE_H / 2 + 14;
  // 그림이 있는 폭만 잘라 보여 준다(가족이 적을 때 작게 떠 보이지 않게) — 너무 좁으면 글자가 커 보여 최소 폭을 둔다
  const left = Math.min(...nodes.map((n) => n.x - (n.w ?? NODE_W) / 2)) - 16;
  const right = Math.max(...nodes.map((n) => n.x + (n.w ?? NODE_W) / 2)) + 16;
  const width = Math.max(360, right - left);
  const x = (left + right) / 2 - width / 2;
  return { result, nodes, lines, viewBox: `${x} ${top} ${width} ${bottom - top}` };
}

function ShareRing({ num, den }: { num: number; den: number }) {
  const r = 9;
  const c = 2 * Math.PI * r;
  return (
    <g className="heir-tree__ring" aria-hidden="true">
      <circle r={r} className="heir-tree__ring-bg" />
      <circle r={r} className="heir-tree__ring-fg" strokeDasharray={`${(c * num) / den} ${c}`} transform="rotate(-90)" />
    </g>
  );
}

function Stepper({
  label,
  value,
  max,
  onChange,
}: {
  label: string;
  value: number;
  max: number;
  onChange: (next: number) => void;
}) {
  return (
    <div className="heir-tree__stepper" role="group" aria-label={label}>
      <span className="heir-tree__control-label">{label}</span>
      <div className="heir-tree__stepper-row">
        <button type="button" aria-label={`${label} 줄이기`} disabled={value <= 0} onClick={() => onChange(value - 1)}>
          −
        </button>
        <output aria-live="polite">{value}명</output>
        <button type="button" aria-label={`${label} 늘리기`} disabled={value >= max} onClick={() => onChange(value + 1)}>
          +
        </button>
      </div>
    </div>
  );
}

function Segmented<T extends string | number | boolean>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (next: T) => void;
}) {
  return (
    <div className="heir-tree__segmented" role="group" aria-label={label}>
      <span className="heir-tree__control-label">{label}</span>
      <div className="heir-tree__segmented-row">
        {options.map((option) => (
          <button
            key={String(option.value)}
            type="button"
            aria-pressed={option.value === value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * 상속 가계도 — 배우자·자녀·부모·형제자매를 고르면 가계도 선이 그려지고, 상속인마다 법정상속분 고리와
 * 서명·인감증명서 개수가 붙는다. 상속인이 아닌 가족(자녀가 있을 때의 부모 등)은 흐리게 두고 이유를 적는다.
 *
 * - 계산은 민법의 일반 원칙만(lib/case-file/heirs) — 대습상속·포기 같은 개별 사정은 상담에서 확인한다고 적는다.
 * - 고른 구성은 이 기기에만 저장하고, 첫 화면 내 사건 정리표의 '서명할 사람'도 같은 수로 맞춘다.
 * - 그림(SVG)은 장식이고, 같은 내용을 아래 글 목록으로도 적는다(화면 읽기 프로그램용).
 */
export function HeirTree() {
  const uid = useId();
  const store = useSyncExternalStore(subscribeCaseFileStore, readCaseFileStore, getServerCaseFileStore);
  const [draft, setDraft] = useState<HeirInput | null>(null);
  const [minor, setMinor] = useState(false);
  const [abroad, setAbroad] = useState(false);
  const input = normalizeHeirInput(store?.heirs ?? draft ?? DEFAULT_INPUT);
  const { result, nodes, lines, viewBox } = layout(input);
  const signers = agreementSigners(result);
  // 바뀔 때마다 그림이 다시 그려지도록(선 긋기·카드 등장) 구성으로 key를 만든다
  const drawKey = `${input.spouse ? 1 : 0}${input.children}${input.parents}${input.siblings}`;

  const update = (patch: Partial<HeirInput>) => {
    const next = normalizeHeirInput({ ...input, ...patch });
    trackCtaEvent("heir-tree-change");
    setDraft(next);
    saveHeirInput(next);
    const count = computeHeirs(next).heirs.length;
    if (count > 0) {
      const prev = readCaseFileStore()?.files.inherit ?? {};
      saveCaseFileAnswers("inherit", {
        ...prev,
        third: String(Math.min(5, count)),
        skipped: (prev.skipped ?? []).filter((i) => i !== 2),
      });
    }
  };

  const note = [
    "상속 가계도",
    `배우자 ${input.spouse ? "있음" : "없음"}`,
    `자녀 ${input.children}명`,
    input.children === 0 ? `부모 ${input.parents}명` : null,
    input.children === 0 && input.parents === 0 ? `형제자매 ${input.siblings}명` : null,
    minor ? "미성년 자녀 있음" : null,
    abroad ? "해외 거주 상속인 있음" : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <section id="heir-tree" className="heir-tree" aria-labelledby={`${uid}-title`}>
      <div className="heir-tree__head">
        <p className="heir-tree__kicker">가계도로 보는 상속인</p>
        <h3 id={`${uid}-title`} className="heir-tree__title">
          누가 상속인이고, 누가 서명하나요?
        </h3>
        <p className="heir-tree__lead">가족 구성을 고르면 상속인과 법정상속분, 협의서에 서명할 사람이 그려집니다.</p>
      </div>

      <div className="heir-tree__body">
        <div className="heir-tree__controls">
          <Segmented
            label="배우자"
            value={input.spouse}
            options={[
              { value: true, label: "있음" },
              { value: false, label: "없음" },
            ]}
            onChange={(spouse) => update({ spouse })}
          />
          <Stepper label="자녀" value={input.children} max={HEIR_LIMITS.children} onChange={(children) => update({ children })} />
          {input.children === 0 ? (
            <Segmented
              label="살아 계신 부모"
              value={input.parents}
              options={[
                { value: 0, label: "없음" },
                { value: 1, label: "1명" },
                { value: 2, label: "2명" },
              ]}
              onChange={(parents) => update({ parents })}
            />
          ) : null}
          {input.children === 0 && input.parents === 0 ? (
            <Stepper
              label="형제자매"
              value={input.siblings}
              max={HEIR_LIMITS.siblings}
              onChange={(siblings) => update({ siblings })}
            />
          ) : null}
          <div className="heir-tree__flags">
            {input.children > 0 ? (
              <label className="heir-tree__flag">
                <input type="checkbox" checked={minor} onChange={(event) => setMinor(event.target.checked)} />
                <span>미성년 자녀가 있어요</span>
              </label>
            ) : null}
            <label className="heir-tree__flag">
              <input type="checkbox" checked={abroad} onChange={(event) => setAbroad(event.target.checked)} />
              <span>해외에 사는 상속인이 있어요</span>
            </label>
          </div>
        </div>

        <div className="heir-tree__stage">
          <svg key={drawKey} className="heir-tree__svg" viewBox={viewBox} role="img" aria-labelledby={`${uid}-svg`}>
            <title id={`${uid}-svg`}>
              {result.heirs.length > 0
                ? `상속인 ${result.heirs.length}명: ${result.heirs.map((h) => `${h.label} ${fractionText(h)}`).join(", ")}`
                : "1~3순위 상속인과 배우자가 없는 경우"}
            </title>
            <defs>
              <linearGradient id={`${uid}-gold`} x1="0" x2="1" y1="0" y2="1">
                <stop offset="0" stopColor="#e9d29b" />
                <stop offset="1" stopColor="#b8913f" />
              </linearGradient>
            </defs>
            {lines.map((line, i) => (
              <path
                key={line.key}
                d={line.d}
                pathLength={1}
                className={`heir-tree__line${line.heir ? " is-heir" : ""}`}
                style={{ ["--i" as string]: i }}
              />
            ))}
            {nodes.map((node, i) => (
              <g
                key={node.key}
                className={`heir-tree__node heir-tree__node--${node.kind}`}
                transform={`translate(${node.x} ${node.y})`}
                style={{ ["--i" as string]: i }}
              >
                <g className="heir-tree__node-inner">
                  <rect
                    x={-(node.w ?? NODE_W) / 2}
                    y={-NODE_H / 2}
                    width={node.w ?? NODE_W}
                    height={NODE_H}
                    rx={14}
                    stroke={node.kind === "heir" ? `url(#${uid}-gold)` : undefined}
                  />
                  {node.kind === "deceased" ? (
                    <path className="heir-tree__ribbon" d={`M${NODE_W / 2 - 22} ${-NODE_H / 2} l22 22 v-22 z`} />
                  ) : null}
                  <text className="heir-tree__node-title" y={node.share ? -6 : node.sub ? -4 : 5} textAnchor="middle">
                    {node.title}
                  </text>
                  {node.share ? (
                    <>
                      <g transform={`translate(${(node.w ?? NODE_W) < 80 ? -14 : -18} ${16})`}>
                        <ShareRing num={node.share.num} den={node.share.den} />
                      </g>
                      <text className="heir-tree__node-share" x={-4} y={20}>
                        {fractionText(node.share)}
                      </text>
                    </>
                  ) : node.sub ? (
                    <text className="heir-tree__node-sub" y={15} textAnchor="middle">
                      {node.sub}
                    </text>
                  ) : null}
                </g>
              </g>
            ))}
          </svg>
          <p className="heir-tree__legend" aria-hidden="true">
            <span className="is-heir">상속인</span>
            <span className="is-other">상속인 아님</span>
            <span className="is-ring">법정상속분</span>
          </p>
        </div>
      </div>

      <div key={`sum-${drawKey}`} className="heir-tree__summary" aria-live="polite">
        {result.needsFourthRank ? (
          <p className="heir-tree__big">4순위 확인 필요</p>
        ) : (
          <p className="heir-tree__big">
            상속인 <strong>{result.heirs.length}</strong>명
            <span>{signers > 0 ? ` · 분할협의서 서명 ${signers}명 · 인감증명서 ${signers}통` : " · 단독 상속(협의서 필요 없음)"}</span>
          </p>
        )}
        <ul className="heir-tree__list">
          {result.heirs.map((heir) => (
            <li key={heir.key}>
              <span>{heir.label}</span>
              <strong>{fractionText(heir)}</strong>
            </li>
          ))}
        </ul>
        <ul className="heir-tree__notes">
          {result.parentsExcludedByChildren ? <li>자녀가 있으면 부모님은 상속인이 아닙니다(민법 제1000조 순위).</li> : null}
          {result.siblingsExcludedBySpouse ? (
            <li>자녀·부모님이 없고 배우자가 있으면 배우자 혼자 상속합니다. 형제자매는 상속인이 아닙니다(민법 제1003조).</li>
          ) : null}
          {result.needsFourthRank ? (
            <li>배우자·자녀·부모·형제자매가 모두 없으면 4촌 이내 친척이 상속인인지 제적등본으로 찾아야 합니다.</li>
          ) : null}
          {minor && input.children > 0 ? (
            <li>
              미성년 자녀와 부모가 함께 상속인이면, 재산을 나누는 협의에 가정법원이 선임한 특별대리인이 필요합니다(민법 제921조).
            </li>
          ) : null}
          {abroad ? (
            <li>
              해외에 사는 상속인은 재외공관 서명인증·위임장으로 서류를 준비합니다. 서류가 오가는 시간이 있어 일찍 시작하는 편이 좋고,
              상속 취득세 기한은 사망한 달 말일부터 9개월로 늘어납니다.
            </li>
          ) : null}
        </ul>
        <p className="heir-tree__fine">
          법정상속분은 법이 정한 기본 비율이고, 상속인끼리 협의하면 다르게 나눌 수 있습니다. 먼저 돌아가신 자녀가 있거나(대습상속) 상속을
          포기한 분이 있으면 달라지므로 상담에서 가족관계 서류로 확인합니다.
        </p>
        <InquiryStartButton className="heir-tree__cta" source="cta" note={note} presetSituationIds={["family-passed"]}>
          이 가계도로 상담 남기기
        </InquiryStartButton>
      </div>
    </section>
  );
}
