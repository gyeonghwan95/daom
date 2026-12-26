import Link from "next/link";
import type { CSSProperties } from "react";
import type { SpeakerRepeatInstitution } from "@/lib/lectures/speaker-appeal";

/**
 * '다시 부른 기관'(2026-12-26) — 같은 해에 두 번 이상 다시 섭외한 기관.
 * 큰 횟수 숫자 아래에 다녀온 달이 출석 도장처럼 찍히고(화면에 들어올 때 하나씩), 누르면 그 기관 최근 기록으로 간다.
 * 막대 그래프는 쓰지 않는다 — 숫자와 도장, 무엇을 이어서 했는지 한 줄이면 충분하다.
 */
export function SpeakerRepeatWall({
  items,
  schools,
}: {
  items: SpeakerRepeatInstitution[];
  schools: string[];
}) {
  if (!items.length) return null;
  return (
    <div className="speaker-repeat">
      <ul className="speaker-repeat__list">
        {items.map((item, index) => (
          <li key={item.institution} style={{ "--i": index } as CSSProperties}>
            <Link href={item.href} className="speaker-repeat__card">
              <span className="speaker-repeat__count">
                <strong>{item.count}</strong>
                <span>회</span>
              </span>
              <span className="speaker-repeat__name">{item.label}</span>
              <span className="speaker-repeat__stamps" aria-label={`다녀온 달: ${item.months.join(", ")}`}>
                {item.months.map((month, m) => (
                  <i key={month} style={{ "--m": m } as CSSProperties} aria-hidden="true">
                    {month}
                  </i>
                ))}
              </span>
              <span className="speaker-repeat__note">{item.note}</span>
              <span className="speaker-repeat__more">
                기록 보기 <span aria-hidden="true">→</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {schools.length ? (
        <p className="speaker-repeat__schools">
          <strong>2026년 고등학교 {schools.length}곳</strong>
          <span>{schools.join(" · ")}</span>
        </p>
      ) : null}
    </div>
  );
}
