import Link from "next/link";
import { CostInquiryNote } from "@/components/cta/CostInquiryNote";
import { hasPageLeadThumbnail } from "@/components/media/PageLeadThumbnail";
import { FAQAccordion } from "@/components/sections/FAQAccordion";
import { PageCoverBanner } from "@/components/sections/PageCoverBanner";
import { LectureHistoryGrid } from "@/components/lectures/history/LectureHistoryGrid";
import { LectureFieldGallery } from "@/components/lectures/record/LectureFieldGallery";
import { LectureFlowBoard } from "@/components/lectures/record/LectureFlowBoard";
import { LectureInstitutionTrail } from "@/components/lectures/record/LectureInstitutionTrail";
import { LectureRecordHead } from "@/components/lectures/record/LectureRecordHead";
import { LectureSpeakerPanel } from "@/components/lectures/record/LectureSpeakerPanel";
import { LectureTakeaways } from "@/components/lectures/record/LectureTakeaways";
import "@/components/lectures/speaker/speaker-stage.css";
import "@/components/lectures/record/lecture-record.css";
import type { LectureHistoryEntry } from "@/lib/lectures/types";
import {
  LECTURE_FORMAT_KIND_LABELS,
  LECTURE_INSTITUTION_TYPE_LABELS,
} from "@/lib/lectures/types";
import {
  getLectureHistoryAudienceLabel,
  getLectureHistoryDisplayDate,
  getLectureHistoryFaqs,
  getLectureHistoryPrimaryImage,
  getRelatedLectureHistory,
  normalizeInstitutionType,
} from "@/lib/lectures/history-helpers";
import { getLecturePageLabel } from "@/lib/lectures/shared";
import { getLectureInstitutionTrail, getSpeakerYearSummary } from "@/lib/lectures/speaker-appeal";
import { lectureTopicHref } from "@/lib/lectures/topic-links";

type LectureHistoryDetailViewProps = {
  entry: LectureHistoryEntry;
};

/** "2026-12-22" → "2026년 12월 22일", "2026-06" → "2026년 6월" — 그 밖의 표기는 그대로 */
function readableDate(value: string): string {
  const match = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(value);
  if (!match) return value;
  const [, y, m, d] = match;
  return d ? `${y}년 ${Number(m)}월 ${Number(d)}일` : `${y}년 ${Number(m)}월`;
}

/**
 * 강의 이력 상세(/강의이력/[slug]) — 2026-12-26 개편.
 * 확인 도장 첫 화면 → 강의 소개 → 수업 흐름 칠판 → 배운 것·현장 장면 → 현장 사진 → 같은 기관 길 → 질문 → 강사 → 다른 기록 → 문의.
 * 부품은 src/components/lectures/record/, 모양은 lecture-record.css(자격 색·강사 카드는 speaker-stage.css).
 */
export function LectureHistoryDetailView({
  entry,
}: LectureHistoryDetailViewProps) {
  const image = getLectureHistoryPrimaryImage(entry);
  // 시작 썸네일이 이 사진으로 만든 것이면 같은 사진을 바로 아래에 다시 크게 두지 않는다
  const showPrimary = image && !hasPageLeadThumbnail(`/강의이력/${entry.slug}`);
  // 현장 사진 목록에서는 위에서 이미 보인 대표 사진을 뺀다
  const galleryPhotos = (entry.images ?? []).filter((photo) => photo.src !== image?.src);
  const faqs = getLectureHistoryFaqs(entry).items;
  const related = getRelatedLectureHistory(entry, 3);
  const trail = getLectureInstitutionTrail(entry);
  const is2026 = entry.year === 2026 || Boolean(entry.date?.startsWith("2026"));
  const year = is2026 ? getSpeakerYearSummary(2026) : null;
  const typeLabel =
    LECTURE_INSTITUTION_TYPE_LABELS[
      normalizeInstitutionType(entry.institutionType)
    ];
  const place = [entry.city, entry.district].filter(Boolean).join(" ");
  const topics = entry.topics.map((topic) => ({ label: topic, href: lectureTopicHref(topic) }));
  const hasTakeaways = Boolean(entry.objectives?.length || entry.highlights?.length || topics.length);

  return (
    <div className="lecture-record">
      <LectureRecordHead
        kicker={`${typeLabel} · ${place}`}
        institution={entry.institution}
        title={entry.title}
        trail={trail}
        year={year}
        facts={[
          { label: "강의일", value: readableDate(getLectureHistoryDisplayDate(entry)), kind: "date" },
          { label: "교육 대상", value: getLectureHistoryAudienceLabel(entry), kind: "people" },
          {
            label: "진행 형식",
            value: entry.formatKind
              ? `${LECTURE_FORMAT_KIND_LABELS[entry.formatKind]} · ${entry.format}`
              : entry.format,
            kind: "format",
          },
          { label: "강의 시간", value: entry.durationLabel, kind: "time" },
        ]}
      >
        <div className="mt-4">
          <CostInquiryNote variant="intro" />
        </div>
      </LectureRecordHead>

      {showPrimary ? (
        <PageCoverBanner image={{ ...image, width: 0, height: 0 }} priority />
      ) : null}

      <section className="lecture-record__sec" aria-labelledby="lecture-intro-heading">
        <h2 id="lecture-intro-heading" className="section-heading">
          강의 소개
        </h2>
        <p className="lecture-record__lead">{entry.summary}</p>
      </section>

      {entry.curriculum?.length ? (
        <section className="lecture-record__sec" aria-labelledby="lecture-flow-heading">
          <p className="lecture-record__sec-kicker">주요 교육 내용</p>
          <h2 id="lecture-flow-heading" className="section-heading">
            이날 수업은 이렇게 진행했습니다
          </h2>
          <LectureFlowBoard
            steps={entry.curriculum}
            heading={entry.durationLabel ? `이날 수업 흐름 · ${entry.durationLabel}` : "이날 수업 흐름"}
            note="실제 진행한 순서입니다. 기관 일정과 대상에 맞춰 순서와 비중을 다시 짭니다."
          />
        </section>
      ) : null}

      {hasTakeaways ? (
        <section className="lecture-record__sec" aria-labelledby="lecture-take-heading">
          <p className="lecture-record__sec-kicker">강의 목적 · 진행 구성</p>
          <h2 id="lecture-take-heading" className="section-heading">
            참여한 분들이 가져간 것
          </h2>
          <LectureTakeaways
            objectives={entry.objectives ?? []}
            highlights={entry.highlights ?? []}
            topics={topics}
          />
        </section>
      ) : null}

      {galleryPhotos.length > 0 ? (
        <section className="lecture-record__sec" aria-labelledby="lecture-photo-heading">
          <h2 id="lecture-photo-heading" className="section-heading">
            현장 사진
          </h2>
          <LectureFieldGallery photos={galleryPhotos} institution={entry.institution} />
        </section>
      ) : null}

      {trail ? (
        <section id="trail" className="lecture-record__sec" aria-labelledby="lecture-trail-heading">
          <p className="lecture-record__sec-kicker">다시 부른 기관</p>
          <h2 id="lecture-trail-heading" className="section-heading">
            {entry.institution}에서 {trail.items.length}회 강의했습니다
          </h2>
          <p className="body-text">
            같은 기관에서 다시 불러 주신 강의를 날짜 순서로 이었습니다. 지금 보는 기록은 {trail.position}번째입니다.
          </p>
          <LectureInstitutionTrail trail={trail} />
        </section>
      ) : null}

      {faqs.length ? (
        <section className="lecture-record__sec" aria-labelledby="lecture-faq-heading">
          <h2 id="lecture-faq-heading" className="section-heading">
            자주 묻는 질문
          </h2>
          <FAQAccordion items={faqs} />
        </section>
      ) : null}

      <LectureSpeakerPanel />

      {related.length > 0 ? (
        <section className="lecture-record__sec" aria-labelledby="lecture-related-heading">
          <h2 id="lecture-related-heading" className="section-heading">
            비슷한 대상·주제의 다른 강의 기록
          </h2>
          <LectureHistoryGrid items={related} compact />
        </section>
      ) : null}

      {entry.relatedLecturePages?.length ? (
        <section className="lecture-record__sec" aria-labelledby="lecture-topic-heading">
          <h2 id="lecture-topic-heading" className="section-heading">
            관련 강의 주제
          </h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {entry.relatedLecturePages.map((href) => (
              <li key={href}>
                <Link href={href} className="readability-link-card">
                  <span>{getLecturePageLabel(href)}</span>
                  <span className="readability-link-card__arrow" aria-hidden>
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {entry.blogUrl ? (
        <section className="lecture-record__sec" aria-labelledby="lecture-blog-heading">
          <h2 id="lecture-blog-heading" className="section-heading">
            네이버 블로그 원문
          </h2>
          <p className="text-sm text-navy/70">
            강의 현장 사진과 자세한 후기는 네이버 블로그 원문에서 보실 수 있습니다.
          </p>
          <a
            href={entry.blogUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary btn--sm"
          >
            네이버 블로그 원문 보기
            <span className="sr-only"> (새 창)</span>
          </a>
        </section>
      ) : null}

      <section className="rounded-2xl bg-navy p-5 text-white md:p-8">
        <h2 className="text-lg font-semibold md:text-xl">
          비슷한 대상과 주제로 강의를 준비하고 계신가요?
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-white/85 md:text-base">
          연락처와 원하시는 내용만 적어도 실제 진행 이력을 바탕으로 강의 구성을
          협의할 수 있습니다.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link
            href="/강의문의"
            className="inline-flex min-h-11 items-center rounded-lg bg-white px-4 text-sm font-semibold text-navy no-underline hover:bg-beige"
          >
            강의 문의하기
          </Link>
          <Link
            href="/법률강의"
            className="inline-flex min-h-11 items-center rounded-lg border border-white/40 px-4 text-sm font-medium text-white no-underline hover:bg-white/10"
          >
            주요 강의 주제 보기
          </Link>
          <Link
            href="/강사소개"
            className="inline-flex min-h-11 items-center rounded-lg border border-white/40 px-4 text-sm font-medium text-white no-underline hover:bg-white/10"
          >
            강사 소개 보기
          </Link>
        </div>
      </section>
    </div>
  );
}
