"use client";

import { useMemo, useState } from "react";
import type { LectureHistoryEntry } from "@/lib/lectures/types";
import { LECTURE_CATEGORY_FILTERS } from "@/lib/lectures/types";
import {
  filterLectureHistory,
  getLectureHistoryFilterOptions,
} from "@/lib/lectures/history-helpers";
import type { LectureHistoryThumbs } from "./LectureHistoryCard";
import { LectureHistoryTimeline } from "./LectureHistoryTimeline";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";

type LectureHistoryFilterProps = {
  items: LectureHistoryEntry[];
  thumbs?: LectureHistoryThumbs;
};

export function LectureHistoryFilter({ items, thumbs }: LectureHistoryFilterProps) {
  const options = useMemo(() => getLectureHistoryFilterOptions(items), [items]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [year, setYear] = useState("all");
  const [institutionType, setInstitutionType] = useState("all");
  const [audience, setAudience] = useState("all");

  const filtered = useMemo(
    () =>
      filterLectureHistory(
        { query, category, year, institutionType, audience },
        items,
      ),
    [audience, category, institutionType, items, query, year],
  );

  return (
    <div className="space-y-6">
      <div className="space-y-4 rounded-2xl border border-beige-dark bg-cream/30 p-4 md:p-5">
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-navy/70">
            검색
          </span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="기관명, 주제, 대상, 지역"
            className="form-control"
            aria-label="강의 이력 검색"
          />
        </label>

        <div>
          <p className="mb-2 text-xs font-semibold text-navy/70">주제</p>
          <div className="scroll-rail scroll-fade-x flex gap-2 overflow-x-auto pb-1">
            {LECTURE_CATEGORY_FILTERS.map((item) => {
              const active = category === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCategory(item.id)}
                  className={`inline-flex min-h-10 shrink-0 items-center rounded-lg border px-3.5 py-1.5 text-[0.8125rem] font-medium transition-colors ${
                    active
                      ? "border-navy bg-navy text-white"
                      : "border-beige-dark bg-white text-navy hover:bg-beige"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <FilterSelect
            label="연도"
            value={year}
            onChange={setYear}
            options={[
              { id: "all", label: "전체 연도" },
              ...options.years.map((value) => ({ id: value, label: value })),
            ]}
          />
          <FilterSelect
            label="기관 유형"
            value={institutionType}
            onChange={setInstitutionType}
            options={[
              { id: "all", label: "전체 기관" },
              ...options.institutionTypes,
            ]}
          />
          <FilterSelect
            label="대상"
            value={audience}
            onChange={setAudience}
            options={[
              { id: "all", label: "전체 대상" },
              ...options.audiences.map((value) => ({
                id: value,
                label: value,
              })),
            ]}
          />
        </div>
      </div>

      <p className="text-sm text-navy/70" aria-live="polite">
        강의 이력 {filtered.length}건
      </p>

      {filtered.length === 0 ? (
        <EmptyState
          title="조건에 맞는 강의 이력이 없습니다"
          description="검색어를 줄이거나 연도·기관·대상 조건을 바꿔 보세요."
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setQuery("");
                setCategory("all");
                setYear("all");
                setInstitutionType("all");
                setAudience("all");
              }}
            >
              조건 초기화
            </Button>
          }
        />
      ) : (
        <LectureHistoryTimeline items={filtered} thumbs={thumbs} />
      )}
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ id: string; label: string }>;
}) {
  return (
    <label className="block text-xs">
      <span className="mb-1.5 block font-semibold text-navy/70">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="form-control"
      >
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
