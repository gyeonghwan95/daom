/** 브라우저 번들용 빈 모듈 — next.config.ts가 page-lead-photos.ts(1,800여 경로 대응표) 대신 이 파일을 쓴다. */
export function getPageLeadPhoto(path: string): { src: string; desc: string; y: number } | undefined {
  void path;
  return undefined;
}
