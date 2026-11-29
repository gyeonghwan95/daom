"use client";

import Link from "next/link";
import { trackSearchUsed } from "@/lib/admin-ops/track-client";
import type { SearchResult } from "@/lib/search/types";
import { SearchEmptyState } from "./SearchEmptyState";
import { SearchLoadingShortcut } from "./SearchLoadingShortcut";
import { SearchPopularLinks } from "./SearchPopularLinks";
import { SearchResultItem } from "./SearchResultItem";

type SiteSearchResultsProps = {
  query: string;
  results: SearchResult[];
  totalCount: number;
  activeIndex: number;
  loading?: boolean;
  listboxId: string;
  onSelect: () => void;
  onActiveIndexChange: (index: number) => void;
  showAllResultsLink?: boolean;
};

export function SiteSearchResults({
  query,
  results,
  totalCount,
  activeIndex,
  loading = false,
  listboxId,
  onSelect,
  onActiveIndexChange,
  showAllResultsLink = true,
}: SiteSearchResultsProps) {
  const trimmed = query.trim();

  if (!trimmed) {
    return <SearchPopularLinks onNavigate={onSelect} />;
  }

  if (loading) {
    return <SearchLoadingShortcut query={trimmed} onNavigate={onSelect} />;
  }

  if (results.length === 0) {
    return <SearchEmptyState query={trimmed} onNavigate={onSelect} />;
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-navy/60" aria-live="polite">
        검색 결과 {totalCount}개
        {totalCount > results.length
          ? ` (상위 ${results.length}개 표시)`
          : null}
      </p>
      <ul
        id={listboxId}
        role="listbox"
        aria-label="검색 결과"
        className="space-y-1"
      >
        {results.map((item, index) => (
          <SearchResultItem
            key={item.id}
            id={`${listboxId}-option-${index}`}
            item={item}
            query={trimmed}
            active={index === activeIndex}
            onSelect={() => {
              trackSearchUsed({
                query: trimmed,
                hits: totalCount,
                dest: item.href,
                kind: "result",
              });
              onSelect();
            }}
            onMouseEnter={() => onActiveIndexChange(index)}
          />
        ))}
      </ul>
      {showAllResultsLink && totalCount > results.length ? (
        <div className="pt-1">
          <Link
            href={`/search?q=${encodeURIComponent(trimmed)}`}
            onClick={() => {
              trackSearchUsed({
                query: trimmed,
                hits: totalCount,
                dest: `/search?q=${encodeURIComponent(trimmed)}`,
                kind: "all",
              });
              onSelect();
            }}
            className="inline-flex text-sm font-medium text-navy underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
          >
            전체 결과 보기 ({totalCount}개)
          </Link>
        </div>
      ) : null}
    </div>
  );
}
