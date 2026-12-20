import { NaverIcon } from "@/components/consultation/ConsultationIcons";
import { ReviewRing } from "@/components/reviews/ReviewRing";
import type { NaverPlaceReviewsPreviewFeed } from "@/lib/naver-place-reviews/types";

type NaverPlaceReviewsLinkHubProps = {
  feed: NaverPlaceReviewsPreviewFeed;
};

export function NaverPlaceReviewsLinkHub({ feed }: NaverPlaceReviewsLinkHubProps) {
  return (
    <section id="naver-place-reviews" aria-labelledby="naver-place-reviews-heading">
      <p className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--naver-green-strong)]">
        <NaverIcon className="h-4 w-4" />
        네이버 플레이스 방문자 후기
      </p>
      <h2 id="naver-place-reviews-heading" className="section-heading mt-2">
        맡겨 본 분들이 남긴 말
      </h2>
      <p className="body-text mt-3 max-w-3xl text-navy/75">
        맡겨 본 분들이 남긴 후기 앞부분을 미리 보여 드립니다. 전체 글과 사진·답글은
        네이버 플레이스에서 이어서 보세요.
      </p>

      {feed.items.length > 0 ? (
        <div className="mt-6">
          <ReviewRing items={feed.items} reviewUrl={feed.reviewUrl} />
        </div>
      ) : null}

      <a
        href={feed.reviewUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-xl bg-[var(--naver-green-strong)] px-5 text-[0.95rem] font-bold text-white no-underline shadow-sm transition hover:bg-[#026a30]"
      >
        <NaverIcon className="h-5 w-5" />
        네이버 플레이스에서 후기 원문 보기
        <span className="sr-only"> (새 창)</span>
      </a>
    </section>
  );
}
