"use client";

import { useEffect, useState } from "react";
import { loadSearchIndex } from "./load-search-index";
import { scoreSearchOffMain } from "./search-worker-client";
import type { SearchCategoryFilter, SearchIndexItem, SearchResult } from "./types";

type UseSiteSearchOptions = {
  query: string;
  filter?: SearchCategoryFilter;
  limit?: number;
  enabled: boolean;
};

export function useSiteSearch({
  query,
  filter = "all",
  limit,
  enabled,
}: UseSiteSearchOptions): {
  results: SearchResult[];
  totalCount: number;
  loading: boolean;
  /** 보이는 결과가 직전 검색어 것일 때 */
  stale: boolean;
} {
  const [index, setIndex] = useState<SearchIndexItem[] | null>(null);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [appliedKey, setAppliedKey] = useState("");

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    void loadSearchIndex().then((items) => {
      if (!cancelled) setIndex(items);
    });
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  const requestKey = `${query}\0${filter}\0${limit ?? ""}`;

  useEffect(() => {
    // 빈 검색어는 아래 반환값에서 바로 빈 결과로 계산한다(이펙트 안 동기 setState 제거)
    if (!enabled || !index || !query) return;

    let cancelled = false;
    void scoreSearchOffMain(index, query, { limit, filter }).then((result) => {
      if (cancelled) return;
      setResults(result.hits);
      setTotalCount(result.total);
      setAppliedKey(requestKey);
    });

    return () => {
      cancelled = true;
    };
  }, [enabled, index, query, filter, limit, requestKey]);

  if (!query) return { results: [], totalCount: 0, loading: enabled && !index, stale: false };
  // 글자를 칠 때마다 목록이 "준비 중"으로 깜박이지 않게, 새 점수가 올 때까지 직전 결과를 둔다.
  // 직전 결과가 없을 때만(첫 검색·직전 0건) 준비 중으로 본다. 0건 화면이 잠깐 비치는 것도 막는다.
  const stale = appliedKey !== requestKey;
  const loading = enabled && (!index || (stale && results.length === 0));
  return { results, totalCount, loading, stale };
}
