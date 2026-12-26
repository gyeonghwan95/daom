import Link from "next/link";
import type { CSSProperties } from "react";

/**
 * 강의 이력 상세 '이 강의를 듣고 나면 · 현장에서 정리한 장면'(2026-12-26).
 * 학습 목표는 화면에 들어올 때 체크 표시가 그어지고, 하이라이트는 종이 쪽지처럼 살짝 기울어 놓인다.
 * 아래에 이날 다룬 주제를 칩으로 — 주제 안내 페이지가 있으면 링크.
 */
export function LectureTakeaways({
  objectives,
  highlights,
  topics,
}: {
  objectives: string[];
  highlights: string[];
  topics: { label: string; href?: string | null }[];
}) {
  if (!objectives.length && !highlights.length && !topics.length) return null;
  return (
    <div className="lecture-take">
      {objectives.length ? (
        <div className="lecture-take__goals">
          <p className="lecture-take__label">이 강의를 듣고 나면</p>
          <ul>
            {objectives.map((item, index) => (
              <li key={item} style={{ "--i": index } as CSSProperties}>
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M4.5 10.5 8.3 14l7.2-8" />
                </svg>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {highlights.length ? (
        <div className="lecture-take__notes">
          <p className="lecture-take__label">현장에서 정리한 장면</p>
          <ul>
            {highlights.map((item, index) => (
              <li key={item} style={{ "--i": index } as CSSProperties}>
                <span className="lecture-take__pin" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {topics.length ? (
        <div className="lecture-take__topics">
          <p className="lecture-take__label">다룬 주제</p>
          <ul>
            {topics.map((topic) => (
              <li key={topic.label}>
                {topic.href ? (
                  <Link href={topic.href} data-linked="">
                    {topic.label}
                    <span aria-hidden="true">→</span>
                  </Link>
                ) : (
                  <span>{topic.label}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
