import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { LectureInstitutionTrail, SpeakerYearSummary } from "@/lib/lectures/speaker-appeal";

type Fact = { key: string; label: string; value: string; icon: ReactNode };

const ICON = {
  date: <path d="M4 6.5h16M7.5 3.5v4M16.5 3.5v4M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />,
  people: <path d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6 9a6 6 0 0 1 12 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5a6 6 0 0 1 3 5.5" />,
  format: <path d="M3.5 5h17v11h-17zM8 20h8M12 16v4M7 9.5h6M7 12.5h9" />,
  time: <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13.5V12l3 2" />,
};

function Icon({ d }: { d: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {d}
    </svg>
  );
}

/**
 * 강의 이력 상세 첫 화면(2026-12-26).
 * 인주 도장 '확인된 출강 기록'이 찍히고, 사실 칸이 차례로 올라오며, 이 기관 몇 번째 강의인지·그해 출강 몇 회 중인지를 배지로 보여 준다.
 * 섭외 담당자가 이 한 장만 보고도 '실제로 다녀온 기록'·'다시 부른 기관'·'자격'을 확인하게 하는 것이 목적이다.
 */
export function LectureRecordHead({
  kicker,
  institution,
  title,
  facts,
  trail,
  year,
  children,
}: {
  kicker: string;
  institution: string;
  title: string;
  facts: { label: string; value: string | null | undefined; kind: keyof typeof ICON }[];
  trail: LectureInstitutionTrail | null;
  year: SpeakerYearSummary | null;
  children?: ReactNode;
}) {
  const shown: Fact[] = facts
    .filter((fact): fact is { label: string; value: string; kind: keyof typeof ICON } => Boolean(fact.value))
    .map((fact) => ({ key: fact.label, label: fact.label, value: fact.value, icon: ICON[fact.kind] }));

  return (
    <header className="lecture-record__head">
      <div className="lecture-record__eyebrow">
        <span className="lecture-record__seal" aria-hidden="true">
          확인된
          <br />
          출강
        </span>
        <span className="lecture-record__kicker">
          <strong>확인된 출강 기록</strong>
          <span>{kicker}</span>
        </span>
      </div>
      <p className="lecture-record__inst">{institution}</p>
      <h1 className="page-title lecture-record__title">{title}</h1>

      <dl className="lecture-record__facts">
        {shown.map((fact, index) => (
          <div key={fact.key} style={{ "--i": index } as CSSProperties}>
            <dt>
              <Icon d={fact.icon} />
              {fact.label}
            </dt>
            <dd>{fact.value}</dd>
          </div>
        ))}
      </dl>

      <ul className="lecture-record__badges" aria-label="이 기록의 의미">
        {trail ? (
          <li data-tone="repeat">
            <a href="#trail">
              이 기관 <strong>{trail.items.length}회</strong> 중 <strong>{trail.position}번째</strong> 강의
            </a>
          </li>
        ) : null}
        {year && year.lectureCount > 1 ? (
          <li data-tone="year">
            <Link href="/강사소개#year-2026">
              {year.year}년 확인 출강 <strong>{year.lectureCount}회</strong> · 기관 {year.institutionCount}곳 가운데 한 기록
            </Link>
          </li>
        ) : null}
        <li data-tone="cred">
          <a href="#speaker">법무사 · 교사 자격 · 교육학 석사 · 직업상담사</a>
        </li>
      </ul>
      {children}
    </header>
  );
}
