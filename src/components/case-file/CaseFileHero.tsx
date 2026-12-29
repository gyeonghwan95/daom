import { BUSAN_REGISTRY_OFFICES, type BusanRegistryOfficeId } from "@/lib/geo/busan-registry";
import { REGISTRY_PHOTOS } from "@/lib/geo/busan-office-photos";
import { optimizedImageSrc, optimizedSrcSet } from "@/lib/image-variants";
import { encodePublicSrc } from "@/lib/encode-public-src";
import { resolveCaseFileKind } from "@/lib/case-file/resolve";
import { getPeerPagePath, markCaseFileShown } from "@/lib/internal-links/peer-context";
import { CaseFileCard, type CaseFilePhoto } from "./CaseFileCard";

/**
 * 정리표를 본문 뒤쪽에 두는 화면(answer-first-paths)은 템플릿이 시작할 때 이 함수를 먼저 부른다.
 * 뒤쪽 정리표보다 본문 끝(MainContactPhone)이 먼저 그려지는 일이 있어, 표시를 정리표에만 맡기면 기한 계산 상자가 한 번 더 나온다(2026-12-29).
 */
export function reserveCaseFile(path: string, title?: string): void {
  if (resolveCaseFileKind(path, title)) markCaseFileShown();
}

/**
 * 업무 페이지 첫 화면의 '내 사건 정리표' 자리(서버) — 이 페이지에 맞는 업무가 없으면 아무것도 그리지 않는다.
 * 등기소 사진 파생본 주소는 여기서 골라 넘긴다(파생본 목록 JSON을 브라우저 번들에 싣지 않기 위해).
 * 그렸으면 표시해 두어, 본문의 기한 계산 상자(ArticleSummary·MainContactPhone)가 같은 계산을 다시 그리지 않게 한다.
 */
export function CaseFileHero({ path, title }: { path?: string; title?: string }) {
  const kind = resolveCaseFileKind(path || getPeerPagePath(), title);
  if (!kind) return null;
  markCaseFileShown();
  const photos = Object.fromEntries(
    (Object.keys(BUSAN_REGISTRY_OFFICES) as BusanRegistryOfficeId[]).map((id) => {
      const encoded = encodePublicSrc(REGISTRY_PHOTOS[id].src);
      const photo: CaseFilePhoto = {
        src: optimizedImageSrc(encoded, 384),
        srcSet: optimizedSrcSet(encoded),
        label: REGISTRY_PHOTOS[id].label,
      };
      return [id, photo];
    }),
  ) as Record<BusanRegistryOfficeId, CaseFilePhoto>;
  return <CaseFileCard kind={kind} photos={photos} />;
}
