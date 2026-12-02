import Image from "next/image";
import Link from "next/link";
import { getPageHeroThumbnail } from "@/data/seo/page-og-thumbnails";
import type { LectureHistoryEntry } from "@/lib/lectures/types";
import {
  getLectureHistoryAudienceLabel,
  getLectureHistoryDisplayDate,
  getLectureHistoryPrimaryImage,
  normalizeInstitutionType,
} from "@/lib/lectures/history-helpers";
import { LECTURE_INSTITUTION_TYPE_LABELS } from "@/lib/lectures/types";

type LectureHistoryCardProps = {
  entry: LectureHistoryEntry;
  compact?: boolean;
};

export function LectureHistoryCard({
  entry,
  compact = false,
}: LectureHistoryCardProps) {
  const photo = getLectureHistoryPrimaryImage(entry);
  // 상세 페이지 시작과 같은 4:3 프리미엄 썸네일이 있으면 목록 카드에도 그대로 쓴다
  const hero = getPageHeroThumbnail(`/강의이력/${entry.slug}`);
  const image = hero ? { src: hero.src, alt: hero.alt } : photo;
  const typeLabel =
    LECTURE_INSTITUTION_TYPE_LABELS[
      normalizeInstitutionType(entry.institutionType)
    ];
  const tags = entry.lectureCategory.slice(0, 3);

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-beige-dark bg-white transition hover:-translate-y-0.5 hover:border-navy/25 hover:shadow-md focus-within:ring-2 focus-within:ring-navy/40">
      {image ? (
        <div className="relative aspect-[4/3] bg-beige">
          <Image
            src={image.src}
            alt={image.alt}
            fill
            className="object-cover"
            sizes="(max-width:768px) 100vw, 33vw"
          />
        </div>
      ) : (
        <div className="flex aspect-[4/3] items-center justify-center bg-cream px-4 text-center text-sm text-navy/60">
          {typeLabel}
        </div>
      )}
      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="text-xs text-navy/55">
          <time
            dateTime={
              entry.date && /^\d{4}-\d{2}-\d{2}$/.test(entry.date)
                ? entry.date
                : entry.year
                  ? String(entry.year)
                  : undefined
            }
          >
            {getLectureHistoryDisplayDate(entry)}
          </time>
          {" · "}
          {entry.city}
        </p>
        <p className="text-xs font-medium text-navy/70">{entry.institution}</p>
        <h3 className="text-base font-semibold text-navy">
          <Link
            href={`/강의이력/${entry.slug}`}
            className="text-navy no-underline after:absolute after:inset-0 after:content-[''] group-hover:underline"
          >
            {entry.shortTitle ?? entry.title}
          </Link>
        </h3>
        {!compact ? (
          <p className="text-sm text-navy/65">
            {getLectureHistoryAudienceLabel(entry)}
            {entry.durationLabel ? ` · ${entry.durationLabel}` : ""}
            {` · ${entry.format}`}
          </p>
        ) : null}
        <ul className="flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <li
              key={tag}
              className="rounded border border-beige-dark bg-cream px-1.5 py-0.5 text-[13px] text-navy/70"
            >
              #{tag.replace(/\s+/g, "")}
            </li>
          ))}
        </ul>
        {entry.blogUrl ? (
          <div className="relative z-10 mt-auto flex flex-wrap gap-2 pt-3">
            <a
              href={entry.blogUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center rounded-lg border border-beige-dark px-3 text-xs font-medium text-navy no-underline hover:bg-beige"
            >
              네이버 블로그 원문
              <span className="sr-only"> (새 창)</span>
            </a>
          </div>
        ) : null}
      </div>
    </article>
  );
}
