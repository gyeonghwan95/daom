/**
 * 모든 페이지 공통 클라이언트 컴포넌트(헤더·비용 문의 안내)가 쓰는 이미지 값만 따로 둔다(2026-12-06).
 * site-images.ts 전체(이미지 경로 표 수백 개)를 모든 페이지 JS에 싣지 않기 위해서다.
 * 값은 site-images.ts가 그대로 다시 내보낸다 — 여기서 바꾸면 양쪽이 같이 바뀐다.
 */
import { encodePublicSrc } from "@/lib/encode-public-src";
import type { SiteImageAsset } from "@/lib/site-images";

export const siteFavicon = "/icon.png";

/** 안윤정 법무사 대표 인물 사진(정면) */
export const PORTRAIT_FRONT_PATH = "/image/썸네일-정면.jpg";

export const sitePortrait: SiteImageAsset = {
  src: encodePublicSrc(PORTRAIT_FRONT_PATH),
  alt: "안윤정 법무사",
  width: 720,
  height: 960,
  placeholder: false,
};
