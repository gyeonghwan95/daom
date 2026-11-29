import Link from "next/link";
import { getCostEstimatorTeaser } from "@/lib/tools/cost-estimators";

/** 업무 안내 첫 화면 아래: 세금·수수료를 바로 계산할 수 있는 곳으로 한 번에 보낸다 */
export function CostEstimatorTeaser({ path, serviceSlug }: { path: string; serviceSlug?: string }) {
  const teaser = getCostEstimatorTeaser(path, serviceSlug);
  if (!teaser) return null;
  return (
    <aside className="flex flex-col gap-3 rounded-2xl border border-navy/10 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm leading-relaxed text-navy/80">
        <span className="font-semibold text-navy">비용이 먼저 궁금하시면</span> {teaser.lead}
      </p>
      <Link
        href={teaser.href}
        className="interactive-surface shrink-0 rounded-lg bg-navy px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-navy-dark"
      >
        {teaser.anchor} →
      </Link>
    </aside>
  );
}
