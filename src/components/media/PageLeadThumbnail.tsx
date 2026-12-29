import Link from "next/link";
import { getPageLeadPhoto } from "@/data/seo/page-lead-photos";
import { getPageHeroThumbnail } from "@/data/seo/page-og-thumbnails";
import { isLocalLeadPath } from "@/data/seo/local-lead-paths";
import { LeadPhoto } from "@/components/media/LeadPhoto";
import { MediaFrame } from "@/components/media/MediaFrame";
import { shouldShowLeadNationwideNote } from "@/lib/nationwide/show-region-chip";
import { PAGE_THUMB_SIZE } from "@/lib/seo/page-thumbnail-size";

/** 본문 시작 사진이 있는 페이지 — 기존 표지 배너·1:1 대표 이미지·히어로 옆 사진을 겹쳐 두지 않는 데 쓴다 */
export function hasPageLeadThumbnail(path: string): boolean {
  return Boolean(getPageLeadPhoto(path) ?? getPageHeroThumbnail(path));
}

type PageLeadThumbnailProps = {
  path: string;
  /** 있으면 그대로 쓰고, 없으면 경로로 전국 가능 업무인지 판정한다 */
  nationwide?: boolean;
  slug?: string;
  serviceSlug?: string;
};

/**
 * 페이지 시작 사진 — 글자 없는 넓은 실제 사진(제목은 바로 아래 H1이 보여 준다).
 * 아직 사진을 고르지 않은 새 페이지(npm run thumbnails:lead 전)는 문구가 든 4:3 썸네일을 그대로 쓴다.
 * 전국·비대면 가능 페이지에만 지역 무관 비용 문의 한 줄을 둔다.
 * 부산 법무사를 찾는 글(local-lead-paths)에는 이 줄을 두지 않는다 — 네이버가 글 소개로 뽑아 가던 문장이다.
 * 서버 컴포넌트 — 1,500여 페이지 맵은 브라우저 번들에 넣지 않는다(next.config.ts alias).
 */
export function PageLeadThumbnail({
  path,
  nationwide,
  slug,
  serviceSlug,
}: PageLeadThumbnailProps) {
  const hero = getPageHeroThumbnail(path);
  const photo = getPageLeadPhoto(path);
  if (!hero && !photo) return null;
  const showNote =
    Boolean(hero) &&
    !isLocalLeadPath(path) &&
    (nationwide ?? shouldShowLeadNationwideNote(path, slug, serviceSlug));
  return (
    <div className="page-lead-thumbnail mb-7 w-full md:mb-9">
      {/* data-vt-lead: 앞 페이지 카드 사진이 이 자리로 이어지는 전환 짝 */}
      <div data-vt-lead>
        {photo ? (
          <LeadPhoto photo={photo} />
        ) : hero ? (
          <MediaFrame
            src={hero.src}
            alt={hero.alt}
            width={PAGE_THUMB_SIZE.width}
            height={PAGE_THUMB_SIZE.height}
            priority
          />
        ) : null}
      </div>
      {showNote ? (
        <p className="mt-4 break-keep text-[0.95rem] leading-relaxed text-navy/80 md:text-base">
          <strong className="font-semibold text-navy">부산이 아니어도 괜찮습니다.</strong>{" "}
          대부분의 업무는 방문 없이 전국 어디서나 진행합니다. 맡길지 정하기 전에{" "}
          <Link
            href="/contact/inquiry"
            prefetch={false}
            data-cta="lead-cost-inquiry"
            className="font-semibold text-navy underline decoration-[#c9a86a] decoration-2 underline-offset-[5px] transition-colors hover:decoration-navy"
          >
            비용만 먼저 편하게 물어보세요
          </Link>
          .
        </p>
      ) : null}
    </div>
  );
}
