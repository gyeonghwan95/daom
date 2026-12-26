import type { CSSProperties } from "react";

/**
 * 강의 이력 상세 '이날 수업 흐름' 칠판(2026-12-26) — 강사소개 '네 자격의 수업' 칠판과 같은 모양.
 * 화면에 들어오면 단계 사이 분필 선이 위에서 아래로 그어지고 단계가 하나씩 올라온다(CSS 스크롤 타임라인, 지원 안 하면 처음부터 다 보임).
 * 실제 그날 다룬 순서(entry.curriculum)만 쓴다 — 시간 배분처럼 기록에 없는 값은 만들지 않는다.
 */
export function LectureFlowBoard({
  steps,
  heading = "이날 수업 흐름",
  note,
}: {
  steps: string[];
  heading?: string;
  note?: string;
}) {
  if (!steps.length) return null;
  return (
    <div className="lecture-flow">
      <div className="lecture-flow__head">
        <p className="lecture-flow__title">{heading}</p>
        <span className="lecture-flow__count">{steps.length}단계</span>
      </div>
      <ol className="lecture-flow__steps">
        {steps.map((step, index) => (
          <li key={step} style={{ "--i": index } as CSSProperties}>
            <span className="lecture-flow__num" aria-hidden="true">
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="lecture-flow__body">{step}</span>
          </li>
        ))}
      </ol>
      {note ? <p className="lecture-flow__note">{note}</p> : null}
    </div>
  );
}
