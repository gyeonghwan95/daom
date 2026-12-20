import { BUSAN_REGISTRY_OFFICES, type BusanRegistryOfficeId } from "@/lib/geo/busan-registry";
import { GU_OFFICE_PHOTOS, REGISTRY_PHOTOS } from "@/lib/geo/busan-office-photos";
import { optimizedImageSrc, optimizedSrcSet } from "@/lib/image-variants";
import { encodePublicSrc } from "@/lib/encode-public-src";
import { RegistryMapClient, type MapPhoto } from "@/components/trust/RegistryMapClient";

function toPhoto(src: string, label: string): MapPhoto {
  const encoded = encodePublicSrc(src);
  return { src: optimizedImageSrc(encoded, 640), srcSet: optimizedSrcSet(encoded), label };
}

/**
 * 부산 관할 지도(서버 감싸개) — 사진 파생본 주소를 서버에서 골라 넘긴다(파생본 목록 JSON을 브라우저 번들에 싣지 않기 위해).
 * 화면과 동작은 RegistryMapClient.
 */
export function RegistryMap({ initialDistrict }: { initialDistrict?: string }) {
  const registryPhotos = Object.fromEntries(
    (Object.keys(BUSAN_REGISTRY_OFFICES) as BusanRegistryOfficeId[]).map((id) => [
      id,
      toPhoto(REGISTRY_PHOTOS[id].src, REGISTRY_PHOTOS[id].label),
    ]),
  ) as Record<BusanRegistryOfficeId, MapPhoto>;
  const guPhotos = Object.fromEntries(
    Object.values(GU_OFFICE_PHOTOS).map((photo) => [photo.district, toPhoto(photo.src, photo.label)]),
  );
  return <RegistryMapClient initialDistrict={initialDistrict} registryPhotos={registryPhotos} guPhotos={guPhotos} />;
}
