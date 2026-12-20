import Image from "next/image";
import { CostInquiryNote } from "@/components/cta/CostInquiryNote";
import { hasPageLeadThumbnail } from "@/components/media/PageLeadThumbnail";
import { PageCoverBanner } from "@/components/sections/PageCoverBanner";
import Link from "next/link";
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
import {
  getLawyerAwards,
  getLawyerQualifications,
  lawyerProfileMeta,
} from "@/lib/lawyer-profile";
import { getLecturePageLabel } from "@/lib/lectures/shared";
import { lectureTopicHref } from "@/lib/lectures/topic-links";

type LectureHistoryDetailViewProps = {
  entry: LectureHistoryEntry;
};

export function LectureHistoryDetailView({
  entry,
}: LectureHistoryDetailViewProps) {
  const image = getLectureHistoryPrimaryImage(entry);
  // 시작 썸네일이 이 사진으로 만든 것이면 같은 사진을 바로 아래에 다시 크게 두지 않는다
  const showPrimary = image && !hasPageLeadThumbnail(`/강의이력/${entry.slug}`);
  // 현장 사진 목록에서는 위에서 이미 보인 대표 사진을 뺀다
  const galleryPhotos = (entry.images ?? []).filter((photo) => photo.src !== image?.src);
  const qualifications = getLawyerQualifications().slice(0, 5);
  const awards = getLawyerAwards().slice(0, 2);
  const faqs = getLectureHistoryFaqs(entry).items;
  const related = getRelatedLectureHistory(entry);
  const typeLabel =
    LECTURE_INSTITUTION_TYPE_LABELS[
      normalizeInstitutionType(entry.institutionType)
    ];

  return (
    <div className="space-y-10 md:space-y-12">
      <header className="space-y-3">
        <p className="text-sm text-navy/70">
          {typeLabel} · {entry.city}
          {entry.district ? ` · ${entry.district}` : ""}
        </p>
        <p className="text-base font-medium text-navy/80">{entry.institution}</p>
        <h1 className="page-title">{entry.title}</h1>
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <DetailItem
            label="강의일"
            value={getLectureHistoryDisplayDate(entry)}
          />
          <DetailItem
            label="교육 대상"
            value={getLectureHistoryAudienceLabel(entry)}
          />
          <DetailItem
            label="진행 형식"
            value={
              entry.formatKind
                ? `${LECTURE_FORMAT_KIND_LABELS[entry.formatKind]} · ${entry.format}`
                : entry.format
            }
          />
          <DetailItem
            label="강의 시간"
            value={entry.durationLabel ?? "시간 협의"}
          />
        </dl>
        <CostInquiryNote variant="intro" />
      </header>

      {showPrimary ? (
        <PageCoverBanner image={{ ...image, width: 0, height: 0 }} priority />
      ) : null}

      <section className="space-y-3">
        <h2 className="section-heading">강의 소개</h2>
        <p className="body-text">{entry.summary}</p>
      </section>

      {entry.objectives?.length ? (
        <section className="space-y-3">
          <h2 className="section-heading">강의 목적</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm text-navy/75 md:text-base">
            {entry.objectives.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {entry.curriculum?.length ? (
        <section className="space-y-3">
          <h2 className="section-heading">주요 교육 내용</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm text-navy/75 md:text-base">
            {entry.curriculum.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {entry.highlights?.length ? (
        <section className="space-y-3">
          <h2 className="section-heading">진행 구성 하이라이트</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm text-navy/75 md:text-base">
            {entry.highlights.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="space-y-3">
        <h2 className="section-heading">주요 주제</h2>
        <ul className="flex flex-wrap gap-2">
          {entry.topics.map((topic) => {
            const href = lectureTopicHref(topic);
            return (
              <li key={topic}>
                {href ? (
                  <Link
                    href={href}
                    className="card-action inline-flex rounded-lg px-3 py-1.5 text-sm text-navy no-underline"
                  >
                    {topic}
                  </Link>
                ) : (
                  <span className="inline-flex rounded-lg border border-beige-dark bg-cream px-3 py-1.5 text-sm text-navy">
                    {topic}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {galleryPhotos.length > 0 ? (
        <section className="space-y-3">
          <h2 className="section-heading">현장 사진</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {galleryPhotos.map((photo) => (
              <li
                key={photo.src}
                className="relative aspect-[4/3] overflow-hidden rounded-xl border border-beige-dark bg-beige"
              >
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  className="object-cover"
                  sizes="(max-width:768px) 100vw, 40vw"
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="space-y-3">
        <h2 className="section-heading">자주 묻는 질문</h2>
        <div className="space-y-3">
          {faqs.map((faq) => (
            <div
              key={faq.question}
              className="card-static p-4"
            >
              <h3 className="text-base font-semibold text-navy">{faq.question}</h3>
              <p className="mt-2 text-sm leading-relaxed text-navy/75 md:text-base">
                {faq.answer}
              </p>
            </div>
          ))}
        </div>
      </section>

      {related.length > 0 ? (
        <section className="space-y-3">
          <h2 className="section-heading">비슷한 대상·주제의 다른 강의 기록</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {related.map((item) => (
              <li key={item.id}>
                <Link href={`/강의이력/${item.slug}`} className="readability-link-card">
                  <span>
                    {item.institution} · {item.shortTitle ?? item.title}
                    <span className="block text-xs text-navy/70">
                      {getLectureHistoryDisplayDate(item)}
                    </span>
                  </span>
                  <span className="readability-link-card__arrow" aria-hidden>
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {entry.relatedLecturePages?.length ? (
        <section className="space-y-3">
          <h2 className="section-heading">관련 강의 주제</h2>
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

      <section className="space-y-3 rounded-2xl border border-beige-dark bg-cream/40 p-5">
        <h2 className="text-lg font-semibold text-navy">강사 소개</h2>
        <p className="text-sm text-navy/70">
          {lawyerProfileMeta.fullTitle} · {lawyerProfileMeta.officeArea}
        </p>
        <p className="text-sm text-navy/75">
          법률 용어를 나열하기보다, 실제 생활에서 어떤 부분을 확인하고 어떻게
          예방할 수 있는지 사례 중심으로 설명합니다.
        </p>
        <ul className="list-disc pl-5 text-sm text-navy/75">
          {qualifications.map((item) => (
            <li key={item.name}>{item.name}</li>
          ))}
          {awards.map((item) => (
            <li key={item.name}>{item.name}</li>
          ))}
        </ul>
        <Link
          href="/강사소개"
          className="text-link inline-flex min-h-11 items-center text-sm"
        >
          강사 소개 자세히 보기
        </Link>
      </section>

      {entry.blogUrl ? (
        <section className="space-y-2">
          <h2 className="section-heading">네이버 블로그 원문</h2>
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

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-beige-dark bg-cream/40 px-3 py-3">
      <dt className="text-xs text-navy/70">{label}</dt>
      <dd className="mt-1 text-sm font-medium text-navy">{value}</dd>
    </div>
  );
}
