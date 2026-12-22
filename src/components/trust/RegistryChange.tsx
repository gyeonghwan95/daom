"use client";

import { useEffect, useRef, useState } from "react";

export type RegistryChangeKind = "inheritance" | "sale";

type Row = { rank: string; purpose: string; received: string; cause: string; holder: string; extra?: string };

const BEFORE: Row = {
  rank: "1",
  purpose: "소유권이전",
  received: "20○○년○월○일 제○○○○호",
  cause: "20○○년○월○일 매매",
  holder: "소유자 김○○",
};

const AFTER: Record<RegistryChangeKind, Row> = {
  inheritance: {
    rank: "2",
    purpose: "소유권이전",
    received: "20△△년△월△일 제△△△△호",
    cause: "20△△년△월△일 협의분할에 의한 상속",
    holder: "소유자 김□□",
  },
  sale: {
    rank: "2",
    purpose: "소유권이전",
    received: "20△△년△월△일 제△△△△호",
    cause: "20△△년△월△일 매매",
    holder: "소유자 이□□",
    extra: "거래가액 금○○○,○○○,○○○원",
  },
};

const COPY: Record<RegistryChangeKind, { before: string; after: string }> = {
  inheritance: { before: "등기 전 — 돌아가신 분 이름", after: "등기 후 — 상속인 이름이 새 줄로" },
  sale: { before: "등기 전 — 파는 분 이름", after: "등기 후 — 사는 분 이름이 새 줄로" },
};

/**
 * 등기부 전후 비교 — 갑구(소유권) 칸에 새 줄이 올라가는 장면. 손잡이를 밀면 등기 전/후가 바뀐다(2026-12-20).
 *
 * 왜: "맡기면 결국 무엇이 바뀌나"를 모르는 불안이 크다. 결과 서류(완료통지서) 바로 아래에서 바뀌는 칸을 보여 준다.
 * 실제 사건 기록처럼 보이지 않도록 이름·날짜·번호는 모두 ○·△·□로 비우고 "예시 화면"이라고 적는다.
 * 화면에 들어오면 한 번 저절로 밀린다(움직임 줄이기 설정이면 등기 후 상태로 바로 보인다).
 */
export function RegistryChange({ kind }: { kind: RegistryChangeKind }) {
  const [reveal, setReveal] = useState(0);
  const [touched, setTouched] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const after = AFTER[kind];
  const copy = COPY[kind];

  useEffect(() => {
    const root = rootRef.current;
    if (!root || touched) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || typeof IntersectionObserver === "undefined") {
      const id = window.requestAnimationFrame(() => setReveal(100));
      return () => window.cancelAnimationFrame(id);
    }
    let frame = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const DURATION = 1600;
        const tick = (now: number) => {
          const t = Math.min(1, (now - start - 350) / DURATION);
          if (t > 0) {
            const eased = 1 - Math.pow(1 - t, 3);
            setReveal(Math.round(eased * 100));
          }
          if (t < 1) frame = window.requestAnimationFrame(tick);
        };
        frame = window.requestAnimationFrame(tick);
      },
      { threshold: 0.55 },
    );
    observer.observe(root);
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
    };
  }, [touched]);

  const sheet = (state: "before" | "after") => (
    <div className={`registry-change__sheet is-${state}`} aria-hidden={state === "before" ? reveal >= 50 : reveal < 50}>
      <p className="registry-change__section">【 갑 구 】 (소유권에 관한 사항)</p>
      <table className="registry-change__table">
        <thead>
          <tr>
            <th scope="col">순위번호</th>
            <th scope="col">등기목적</th>
            <th scope="col" className="registry-change__col-received">
              접수
            </th>
            <th scope="col">등기원인</th>
            <th scope="col">권리자 및 기타사항</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>{BEFORE.rank}</td>
            <td>{BEFORE.purpose}</td>
            <td className="registry-change__col-received">{BEFORE.received}</td>
            <td>{BEFORE.cause}</td>
            <td>{BEFORE.holder}</td>
          </tr>
          {state === "after" ? (
            <tr className="registry-change__new">
              <td>{after.rank}</td>
              <td>{after.purpose}</td>
              <td className="registry-change__col-received">{after.received}</td>
              <td>
                <mark>{after.cause}</mark>
              </td>
              <td>
                <mark>{after.holder}</mark>
                {after.extra ? <span className="registry-change__extra">{after.extra}</span> : null}
              </td>
            </tr>
          ) : (
            <tr className="registry-change__empty">
              <td colSpan={5} />
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );

  return (
    <div
      ref={rootRef}
      className="registry-change"
      style={{ "--reveal": `${reveal}%` } as React.CSSProperties}
    >
      <div className="registry-change__head">
        <p className="registry-change__kicker">등기부에서 바뀌는 칸</p>
        <span className="registry-change__badge">예시 화면</span>
      </div>
      <div className="registry-change__labels" aria-hidden>
        <span className={reveal < 50 ? "is-on" : ""}>{copy.before}</span>
        <span className={reveal >= 50 ? "is-on" : ""}>{copy.after}</span>
      </div>
      <div className="registry-change__stage" data-paper="">
        {sheet("before")}
        <div className="registry-change__after-clip">{sheet("after")}</div>
        <span className="registry-change__divider" aria-hidden />
      </div>
      <label className="registry-change__slider">
        <span className="sr-only">등기 전후 비교 — 오른쪽으로 밀면 등기 후 모습</span>
        <input
          type="range"
          min={0}
          max={100}
          value={reveal}
          onChange={(event) => {
            setTouched(true);
            setReveal(Number(event.target.value));
          }}
        />
      </label>
      <p className="registry-change__note">
        이해를 돕기 위해 갑구(소유권) 칸 모양을 본떠 만든 그림입니다. 이름·날짜·번호는 실제 기록이 아니며, 실제 등기부는 등기를
        마친 뒤 인터넷등기소에서 발급해 확인할 수 있습니다.
      </p>
    </div>
  );
}
