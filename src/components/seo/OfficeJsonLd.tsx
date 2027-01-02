import { JsonLd } from "@/components/seo/JsonLd";
import { buildOfficeSchemas } from "@/lib/seo/json-ld";

/** 사무소 주소 구조화 데이터 — 사무소를 안내하는 쪽과 순위가 확인된 쪽에서만 나온다(그 밖에는 아무것도 내지 않는다). */
export function OfficeJsonLd({ path }: { path: string }) {
  const schemas = buildOfficeSchemas(path);
  return schemas.length > 0 ? <JsonLd data={schemas} /> : null;
}
