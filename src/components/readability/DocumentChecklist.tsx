"use client";

import { useEffect, useId, useState } from "react";
import { useOptionalQuickInquiry } from "@/components/quick-inquiry/QuickInquiryProvider";
import { trackCtaEvent } from "@/lib/admin-ops/track-client";
import { CONTACT_INQUIRY_PATH } from "@/lib/consultation-inquiry";

type DocumentChecklistProps = {
  items: string[];
  note?: string;
  /** 표시 기록을 페이지별로 나눠 저장하는 열쇠(페이지 경로) */
  storageKey: string;
};

const STORAGE_PREFIX = "daom-doc-check:";

function readSaved(key: string, items: string[]): boolean[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFIX + key);
    if (!raw) return items.map(() => false);
    const saved = new Set(JSON.parse(raw) as string[]);
    return items.map((item) => saved.has(item));
  } catch {
    return items.map(() => false);
  }
}

/** 상담 창에 넘길 한 줄 — 서류 이름이 길어 괄호 설명은 줄인다 */
function shortName(item: string): string {
  return item
    .replace(/\s*\([^)]*\)/g, "")
    .replace(/\s+([·,])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * 필요 서류 목록 → '내 서류 체크'. 가진 서류를 누르면 표시되고 준비도 고리가 차오른다.
 * 표시는 이 기기에만 저장되고(다시 와도 남음), "표시한 내용으로 상담 남기기"를 누르면 상담 창에 그대로 실려
 * 법무사가 첫 연락 전에 무엇이 있고 없는지 본다.
 *
 * 서버 HTML에도 서류 이름이 모두 들어간다(검색·화면 낭독기·자바스크립트 전 표시). 표시 칸은 진짜 체크박스다.
 */
export function DocumentChecklist({ items, note, storageKey }: DocumentChecklistProps) {
  const uid = useId();
  const inquiry = useOptionalQuickInquiry();
  const [checked, setChecked] = useState<boolean[]>(() => items.map(() => false));
  const [loaded, setLoaded] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  /** 저장된 표시를 불러온 장 수 — 이 장들은 떨어지는 효과 없이 처음부터 쌓여 있다 */
  const [restored, setRestored] = useState(0);

  // 저장된 표시는 화면이 뜬 뒤에 읽는다(서버 HTML과 첫 렌더가 같아야 한다)
  useEffect(() => {
    const saved = readSaved(storageKey, items);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저 저장소는 마운트 뒤에만 읽을 수 있다
    setRestored(saved.filter(Boolean).length);
    setChecked(saved);
    setLoaded(true);
  }, [storageKey, items]);

  const total = items.length;
  const done = checked.filter(Boolean).length;
  const ratio = total ? done / total : 0;
  const complete = total > 0 && done === total;

  function toggle(index: number) {
    const next = checked.map((value, i) => (i === index ? !value : value));
    setRestored((value) => Math.min(value, next.filter(Boolean).length));
    setChecked(next);
    try {
      const kept = items.filter((_, i) => next[i]);
      if (kept.length) window.localStorage.setItem(STORAGE_PREFIX + storageKey, JSON.stringify(kept));
      else window.localStorage.removeItem(STORAGE_PREFIX + storageKey);
    } catch {
      /* 저장 못 해도 화면 표시는 된다 */
    }
    // 마지막 하나를 채운 순간에만 축하 효과
    setCelebrate(next.every(Boolean) && !checked.every(Boolean));
  }

  function summaryLine(): string {
    const have = items.filter((_, i) => checked[i]).map(shortName);
    const missing = items.filter((_, i) => !checked[i]).map(shortName);
    return [
      `있음 ${have.length}/${total}${have.length ? ` — ${have.join(", ")}` : ""}`,
      missing.length ? `아직 없음 — ${missing.join(", ")}` : "",
    ]
      .filter(Boolean)
      .join(" / ")
      .slice(0, 600);
  }

  return (
    <div
      className={`doc-check ${loaded ? "is-ready" : ""} ${complete ? "is-complete" : ""} ${celebrate ? "is-celebrate" : ""}`.trim()}
      style={{ ["--ratio" as string]: ratio.toFixed(3) }}
    >
      <div className="doc-check__head">
        <span className="doc-check__ring" aria-hidden>
          <svg viewBox="0 0 44 44" focusable="false">
            <circle className="doc-check__ring-track" cx="22" cy="22" r="18" />
            <circle className="doc-check__ring-fill" cx="22" cy="22" r="18" pathLength={1} />
            <path className="doc-check__ring-check" d="M15.5 22.5 20 27l8.5-9.5" pathLength={1} />
          </svg>
          <span className="doc-check__ring-num">{complete ? "" : done}</span>
        </span>
        {/* 서류철 — 표시한 만큼 종이가 툭 떨어져 쌓이고, 다 모으면 "준비 완료" 도장 */}
        <span className="doc-folder" aria-hidden>
          <span className="doc-folder__back" />
          {Array.from({ length: Math.min(done, 8) }, (_, index) => (
            <span
              key={index}
              className={`doc-folder__sheet${index >= restored ? " is-new" : ""}`}
              style={{ ["--n" as string]: index }}
            />
          ))}
          <span className="doc-folder__front" />
          <span className="doc-folder__stamp">준비 완료</span>
        </span>
        <div className="doc-check__head-text">
          <p className="doc-check__title" id={`${uid}-title`}>
            {complete ? "모두 준비됐습니다" : "가지고 있는 서류를 눌러 표시해 보세요"}
          </p>
          <p className="doc-check__status" aria-live="polite">
            {total}개 중 {done}개 준비{complete ? " — 이대로 상담을 남기시면 바로 확인합니다." : done ? " — 없는 서류는 상담에서 받는 곳을 안내합니다." : ""}
          </p>
        </div>
      </div>

      <ul className="doc-check__list" aria-labelledby={`${uid}-title`}>
        {items.map((item, index) => {
          const id = `${uid}-${index}`;
          return (
            <li key={item} className={`doc-check__item ${checked[index] ? "is-on" : ""}`.trim()} style={{ ["--i" as string]: index }}>
              <input
                id={id}
                type="checkbox"
                className="doc-check__input"
                checked={checked[index] ?? false}
                onChange={() => toggle(index)}
              />
              <label htmlFor={id} className="doc-check__label">
                <span className="doc-check__box" aria-hidden>
                  <svg viewBox="0 0 20 20" focusable="false">
                    <path d="m5 10.5 3.2 3.2L15 6.8" pathLength={1} />
                  </svg>
                </span>
                <span className="doc-check__text">{item}</span>
              </label>
            </li>
          );
        })}
      </ul>

      {note ? <p className="readability-checklist__note">{note}</p> : null}

      {done > 0 ? (
        <div className="doc-check__actions">
          <button
            type="button"
            className="doc-check__send"
            data-cta="contact"
            aria-haspopup="dialog"
            onClick={() => {
              trackCtaEvent("doc-check-send");
              if (inquiry) {
                inquiry.openInquiry({ source: "cta", note: "본문 서류 체크", checklist: summaryLine() });
                return;
              }
              window.location.href = CONTACT_INQUIRY_PATH;
            }}
          >
            표시한 내용으로 상담 남기기
          </button>
          <button
            type="button"
            className="doc-check__reset"
            onClick={() => {
              setChecked(items.map(() => false));
              setCelebrate(false);
              setRestored(0);
              try {
                window.localStorage.removeItem(STORAGE_PREFIX + storageKey);
              } catch {
                /* 무시 */
              }
            }}
          >
            표시 지우기
          </button>
          <p className="doc-check__privacy">표시는 이 기기에만 저장됩니다.</p>
        </div>
      ) : null}
    </div>
  );
}
