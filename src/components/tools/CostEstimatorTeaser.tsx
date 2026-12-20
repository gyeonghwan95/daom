import Link from "next/link";
import { getCostEstimatorTeaser } from "@/lib/tools/cost-estimators";

/**
 * 업무 안내 첫 화면 아래: 세금·수수료를 바로 계산할 수 있는 곳으로 한 번에 보낸다.
 * 갈 곳이 하나뿐이라 상자 전체가 링크다(흰 면이 누르는 면이라는 사이트 규칙과 맞춘다).
 */
export function CostEstimatorTeaser({ path, serviceSlug }: { path: string; serviceSlug?: string }) {
  const teaser = getCostEstimatorTeaser(path, serviceSlug);
  if (!teaser) return null;
  return (
    <Link
      href={teaser.href}
      className="card-action card-action--cued group flex flex-col gap-3 rounded-2xl px-5 py-4 no-underline sm:flex-row sm:items-center sm:justify-between"
    >
      <span className="text-sm leading-relaxed text-navy/80">
        <span className="font-semibold text-navy">비용이 먼저 궁금하시면</span> {teaser.lead}
      </span>
      <span className="inline-flex shrink-0 items-center justify-center gap-1 rounded-lg bg-navy px-4 py-2.5 text-center text-sm font-semibold text-white transition-colors group-hover:bg-navy-dark">
        {teaser.anchor}
        <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
          →
        </span>
      </span>
    </Link>
  );
}
