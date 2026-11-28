"use client";

import { useCallback, useEffect, useState } from "react";
import { adminFetchJson } from "@/lib/admin-ops/admin-fetch";

export function useAdminResource<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [manualLoading, setLoading] = useState(false);
  // 경로별로 응답을 받았는지로 첫 로딩을 판단한다(이펙트 안에서 setLoading(true)를 부르지 않기 위해)
  const [loadedPath, setLoadedPath] = useState<string | null>(null);
  const loading = manualLoading || loadedPath !== path;
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void adminFetchJson<T>(path).then((result) => {
      if (cancelled) return;
      setLoadedPath(path);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setError(null);
      setData(result.data);
    });
    return () => {
      cancelled = true;
    };
  }, [path]);

  const request = useCallback(
    async (mode: "init" | "refresh") => {
      if (mode === "refresh") setRefreshing(true);
      else setLoading(true);
      const result = await adminFetchJson<T>(path);
      setLoadedPath(path);
      setLoading(false);
      setRefreshing(false);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setError(null);
      setData(result.data);
    },
    [path],
  );

  return {
    data,
    error,
    loading,
    refreshing,
    reload: () => void request("refresh"),
    retry: () => void request("init"),
  };
}
