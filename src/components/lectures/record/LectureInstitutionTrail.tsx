import Link from "next/link";
import type { CSSProperties } from "react";
import type { LectureInstitutionTrail as Trail } from "@/lib/lectures/speaker-appeal";

/**
 * 강의 이력 상세 '이 기관과 이어진 강의'(2026-12-26) — 강사소개 '다시 부른 기관'의 상세판.
 * 같은 기관에서 다녀온 강의를 날짜 도장이 찍힌 길로 잇고, 지금 보는 기록은 남색으로 채워 '여기'를 표시한다.
 * 다른 회차는 그 기록으로 가는 링크. 데스크톱은 가로 길, 휴대폰은 세로 길.
 */
export function LectureInstitutionTrail({ trail }: { trail: Trail }) {
  return (
    <ol className="lecture-trail" style={{ "--n": trail.items.length } as CSSProperties}>
      {trail.items.map((item, index) => {
        const body = (
          <>
            <span className="lecture-trail__stamp" aria-hidden="true">
              {item.month}
            </span>
            <span className="lecture-trail__text">
              <span className="lecture-trail__nth">{index + 1}번째</span>
              <strong>{item.title}</strong>
              {item.current ? <em>지금 보는 기록</em> : <span className="lecture-trail__go">기록 보기 →</span>}
            </span>
          </>
        );
        return (
          <li key={item.slug} data-current={item.current || undefined} style={{ "--i": index } as CSSProperties}>
            {item.current ? (
              <div className="lecture-trail__node" aria-current="page">
                {body}
              </div>
            ) : (
              <Link href={`/강의이력/${item.slug}`} className="lecture-trail__node">
                {body}
              </Link>
            )}
          </li>
        );
      })}
    </ol>
  );
}
