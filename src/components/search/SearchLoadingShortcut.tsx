"use client";

import Link from "next/link";
import { findSearchChampion } from "@/lib/search/search-site";

type SearchLoadingShortcutProps = {
  query: string;
  onNavigate?: () => void;
};

/** 색인을 받는 동안 빈 화면 대신, 검색어가 업무명과 맞으면 대표 안내를 먼저 건넨다 */
export function SearchLoadingShortcut({ query, onNavigate }: SearchLoadingShortcutProps) {
  const champion = findSearchChampion(query);

  return (
    <div className="space-y-2 py-3" aria-busy="true">
      {champion ? (
        <Link
          href={champion.href}
          onClick={onNavigate}
          className="flex min-h-11 items-center justify-between gap-3 rounded-lg border border-beige-dark bg-white px-4 py-3 text-navy no-underline hover:bg-beige/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy card-action card-action--cued"
        >
          <span className="text-[0.9375rem] font-semibold">{champion.label} 안내</span>
          <span className="shrink-0 text-xs text-navy/70">바로가기</span>
        </Link>
      ) : null}
      <p className="text-sm text-navy/70" aria-live="polite">
        {champion ? "관련 글을 더 찾는 중…" : "검색 준비 중…"}
      </p>
    </div>
  );
}
