import type { Metadata } from "next";

/**
 * Google Search Console, Naver Search Advisor, Bing Webmaster Tools — .env.local(또는 배포 환경변수)에 코드 설정.
 * Bing은 ChatGPT·Copilot 검색이 쓰는 색인이라 웹마스터 도구 등록을 권한다(2026-12-06). 값이 없으면 태그를 내지 않는다.
 */
export function getSiteVerificationMetadata(): Metadata["verification"] {
  const google = process.env.GOOGLE_SITE_VERIFICATION?.trim();
  const naver = process.env.NAVER_SITE_VERIFICATION?.trim();
  const bing = process.env.BING_SITE_VERIFICATION?.trim();

  if (!google && !naver && !bing) return undefined;

  const other: Record<string, string> = {};
  if (naver) other["naver-site-verification"] = naver;
  if (bing) other["msvalidate.01"] = bing;

  return {
    ...(google ? { google } : {}),
    ...(Object.keys(other).length ? { other } : {}),
  };
}
