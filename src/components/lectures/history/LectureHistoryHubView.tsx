import { LawyerProfileNav } from "@/components/profile/LawyerProfileNav";
import Link from "next/link";
import { LectureHistoryFilter } from "@/components/lazy/landing-islands";
import { LectureTrackRecordSummaryView } from "@/components/lectures/history/LectureTrackRecordSummary";
import { getVerifiedLectureHistory } from "@/data/lectures/history";
import { getPageHeroThumbnail } from "@/data/seo/page-og-thumbnails";
import { buildLectureTrackRecordSummary } from "@/lib/lectures/history-helpers";

const FIELD_SUMMARY = [
  "생활법률 강의",
  "전세사기 예방교육",
  "청년 법률교육",
  "디지털 법률교육",
  "창업·기업 법률교육",
  "학교 생활법률·진로특강",
  "공공기관·복지기관 맞춤형 특강",
];

/** 행사를 준비하는 담당자가 바로 고르는 자리별 안내 */
const STAGE_LINKS = [
  { href: "/세미나강연초청", title: "세미나·강연 초청", note: "협회·기업·포럼 행사" },
  { href: "/교직원공무원특강", title: "교직원·공무원 특강", note: "교육청·관공서 직원 교육" },
  { href: "/시민아카데미강사", title: "시민 아카데미", note: "시민대학·평생학습 강좌" },
  { href: "/고객초청세미나강사", title: "고객 초청 세미나", note: "금융·분양·조합 고객 행사" },
  { href: "/퇴직예정자교육강사", title: "퇴직예정자 교육", note: "공로연수·생애설계 과정" },
  { href: "/온라인특강강사", title: "온라인 특강", note: "여러 지점 동시 강의" },
];

export function LectureHistoryHubView() {
  const items = getVerifiedLectureHistory();
  const summary = buildLectureTrackRecordSummary(items);
  // 썸네일 목록은 서버에만 있다. 브라우저에서 카드가 다시 그려져도 같은 그림이 나오게 값을 넘긴다.
  const thumbs = Object.fromEntries(
    items.flatMap((entry) => {
      const thumb = getPageHeroThumbnail(`/강의이력/${entry.slug}`);
      return thumb ? [[entry.slug, { src: thumb.src, alt: thumb.alt }]] : [];
    }),
  );

  return (
    <div className="space-y-10 md:space-y-12">
      <LawyerProfileNav />
      <section className="rounded-2xl border border-beige-dark bg-white p-5 md:p-8">
        <p className="text-sm font-medium text-navy/70">강의 이력</p>
        <h2 className="mt-2 text-xl font-bold text-navy md:text-2xl">
          현장에서 이어가는 생활법률 교육
        </h2>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-navy/75 md:text-base">
          법률 용어를 나열하기보다, 실제 생활에서 어떤 부분을 확인하고 어떻게
          예방할 수 있는지 사례 중심으로 설명합니다. 아래에는 실제로 다녀온
          기관과 일정, 현장 사진을 모았습니다.
        </p>
        <ul className="mt-5 flex flex-wrap gap-2">
          {FIELD_SUMMARY.map((label) => (
            <li
              key={label}
              className="rounded-lg border border-beige-dark bg-cream px-3 py-1.5 text-xs font-medium text-navy"
            >
              {label}
            </li>
          ))}
        </ul>
      </section>

      <LectureTrackRecordSummaryView summary={summary} />

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-navy md:text-xl">
          연도·주제별 강의 이력
        </h2>
        <LectureHistoryFilter items={items} thumbs={thumbs} />
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-navy md:text-xl">어떤 행사를 준비하시나요?</h2>
        <p className="text-sm text-navy/70">
          자리와 시간을 고르면 결재에 올릴 진행안 한 장을 바로 받아 보실 수 있습니다.
        </p>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {STAGE_LINKS.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="flex h-full min-h-16 items-center justify-between gap-3 rounded-xl border border-beige-dark bg-white px-4 py-3 text-navy no-underline transition-colors hover:border-navy/50"
              >
                <span>
                  <span className="block font-semibold">{item.title}</span>
                  <span className="mt-0.5 block text-sm text-navy/70">{item.note}</span>
                </span>
                <span aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-beige-dark bg-cream/40 p-5 md:p-6">
        <h2 className="text-lg font-semibold text-navy">강사 소개·문의</h2>
        <p className="mt-2 text-sm text-navy/70">
          강사 자격·교육 경력과 기관 맞춤 문의는 아래 페이지에서 확인할 수
          있습니다.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/강사소개"
            className="btn-secondary btn--sm"
          >
            강사 소개
          </Link>
          <Link
            href="/법률강의"
            className="btn-secondary btn--sm"
          >
            주요 강의 주제
          </Link>
          <Link
            href="/강의문의"
            className="inline-flex min-h-11 items-center rounded-lg bg-navy px-4 text-sm font-medium text-white no-underline hover:bg-navy-light"
          >
            강의 문의하기
          </Link>
        </div>
      </section>
    </div>
  );
}
