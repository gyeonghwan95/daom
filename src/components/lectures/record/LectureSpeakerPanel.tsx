import Link from "next/link";
import type { CSSProperties } from "react";
import { SpeakerIdCard } from "@/components/lectures/speaker/SpeakerIdCard";
import {
  getSpeakerYearSummary,
  speakerCredentialRoles,
} from "@/lib/lectures/speaker-appeal";

/**
 * 강의 이력 상세 '이 강의를 한 강사'(2026-12-26) — 강사소개의 강사 카드·네 자격 더하기를 그대로 다시 쓴다.
 * 한 사람이 네 자격을 모두 갖췄다는 점을 '쓰인다'로 말한다(여러 강사가 나눠 맡는 느낌을 주지 않게).
 */
export function LectureSpeakerPanel() {
  const year = getSpeakerYearSummary(2026);
  return (
    <section id="speaker" className="lecture-speaker" aria-labelledby="lecture-speaker-heading">
      <SpeakerIdCard credentials={speakerCredentialRoles} year={year} />
      <div className="lecture-speaker__copy">
        <p className="lecture-speaker__kicker">이 강의를 한 강사</p>
        <h2 id="lecture-speaker-heading" className="section-heading">
          안윤정 법무사 · 교사 자격을 갖춘 강사
        </h2>
        <p className="lecture-speaker__lead">
          한 강사가 네 자격을 모두 갖췄습니다. 법률 내용은 법무사 실무로, 수업 운영은 교사 자격으로,
          대상별 설계는 교육학 공부로, 진로 질문은 직업상담사 자격으로 채웁니다.
        </p>
        <ol className="speaker-equation" aria-label="강사 자격">
          {speakerCredentialRoles.map((item, index) => (
            <li key={item.key} data-k={item.key} style={{ "--i": index } as CSSProperties}>
              <strong>{item.name}</strong>
              <span>{item.since}</span>
              <small>{item.issuer}</small>
            </li>
          ))}
        </ol>
        <p className="lecture-speaker__year">
          <strong>{year.year}년 출강 {year.lectureCount}회</strong> · 기관 {year.institutionCount}곳 ·{" "}
          {year.cities.join("·")}
        </p>
        <div className="lecture-speaker__links">
          <Link href="/강사소개" className="btn-secondary btn--sm">
            강사 소개 자세히 보기
          </Link>
          <Link href="/강사소개#speaker-card" className="text-link inline-flex min-h-11 items-center text-sm">
            강사 프로필 1쪽 받기
          </Link>
        </div>
      </div>
    </section>
  );
}
