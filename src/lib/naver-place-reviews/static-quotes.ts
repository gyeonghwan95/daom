/**
 * 클라이언트 컴포넌트에서도 쓰는 네이버 플레이스 후기 요약(빌드 시점 JSON — prebuild의 fetch-naver-place-reviews가 갱신).
 * 서두 결정 카드·히어로 신뢰 띠에서 "후기 n건"과 페이지 주제에 맞는 짧은 인용 한 줄을 보여 준다.
 * 후기 본문은 고치지 않고 앞부분만 자른다.
 */
import feedJson from "../../../public/data/naver-place-reviews.json";
import {
  excerptReview,
  pathTopic,
  pickReviewQuote,
  type ReviewQuote,
} from "@/lib/naver-place-reviews/topic-quote";
import type { NaverPlaceReviewsFeed } from "@/lib/naver-place-reviews/types";

const feed = feedJson as NaverPlaceReviewsFeed;

export const REVIEW_TOTAL: number = feed.stats?.totalCount || feed.items?.length || 0;

export const REVIEW_PAGE_URL: string = feed.reviewUrl;

/** 네이버 플레이스 평균 평점(빌드 시점 값, 후기가 없으면 0) */
export const REVIEW_AVG_RATING: number = feed.stats?.avgRating || 0;

function topicOf(body: string): ReviewQuote["topic"] {
  if (/상속/.test(body)) return "inheritance";
  if (/전세|임대차|보증금/.test(body)) return "lease";
  if (/매매|부동산|소유권|증여/.test(body)) return "realEstate";
  return "general";
}

/** 짧은 인용(한두 줄) — 길 찾기·주차로 시작하는 후기는 뺀다 */
// 길찾기·주차 이야기로 끝나는 인용은 결정 카드에 맞지 않는다("…처음에 장소를…"처럼 잘리는 경우 포함)
const SHORT_QUOTES: ReviewQuote[] = (feed.items ?? [])
  .filter((r) => r.body && r.body.replace(/\s+/g, "").length >= 30)
  .map((r) => ({ id: r.id, topic: topicOf(r.body), excerpt: excerptReview(r.body, 110) }))
  .filter((q) => !/못\s?찾|헤[매메]|주차|장소/.test(q.excerpt))
  // 문장 중간에서 잘린 인용("…")은 다듬어지지 않은 느낌을 줘 결정 카드에서는 쓰지 않는다
  .filter((q) => !q.excerpt.endsWith("…"));

/**
 * 경로 업무와 같은 주제의 후기 한 줄(경로마다 고정).
 * 후기가 13건뿐이라 주제와 무관한 페이지까지 돌려 쓰면 같은 문장이 사이트 전체에서 반복되므로,
 * 상속·전세·부동산처럼 주제가 맞는 페이지에서만 인용하고 그 밖에는 인용하지 않는다.
 */
const RELIEF = /마음|편하|부담|설명|가벼|속시원|기다릴 수|쉽게|친절/;

export function pickShortReviewQuote(pathname: string): ReviewQuote | null {
  const topic = pathTopic(pathname);
  if (topic === "general") return null;
  const pool = SHORT_QUOTES.filter((q) => q.topic === topic);
  const relief = pool.filter((q) => RELIEF.test(q.excerpt));
  if (relief.length === 0) return null;
  return pickReviewQuote(relief, pathname);
}

/**
 * 비용 계산 결과 옆에 두는 후기 한 줄 — 비용을 어떻게 설명받았는지 말한 후기만 쓴다.
 * 계산 결과가 나온 뒤 화면에만 그려져 페이지 본문(HTML)에 같은 문장이 반복되지 않는다.
 */
export function pickCostReviewQuote(): string | null {
  const hit = (feed.items ?? []).find((r) => /비용[^.!?]{0,40}설명|설명[^.!?]{0,20}비용/.test(r.body ?? ""));
  if (!hit) return null;
  const excerpt = excerptReview(hit.body, 130);
  return excerpt.endsWith("…") ? null : excerpt;
}
