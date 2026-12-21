"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { InquiryStartButton } from "@/components/consultation/InquiryStartButton";
import { HERO_SITUATIONS, situationInquiryNote } from "@/lib/home-hero-scene";
import {
  clearSituationMemory,
  daysFromToday,
  getServerSituationMemory,
  readSituationMemory,
  subscribeSituationMemory,
  ymdToDate,
} from "@/lib/situation-memory";

const HIDE_KEY = "daom-situation-hide";
const HIDE_EVENT = "daom:situation-hide";
/** 이 화면들에서는 이미 상담·안내를 보고 있으므로 띄우지 않는다 */
const SKIP_PATH = /^\/(?:$|contact|privacy|terms|admin|search)/;

function readHidden(): string | null {
  try {
    return window.sessionStorage.getItem(HIDE_KEY);
  } catch {
    return null;
  }
}

function subscribeHidden(callback: () => void) {
  window.addEventListener(HIDE_EVENT, callback);
  return () => window.removeEventListener(HIDE_EVENT, callback);
}

function hideFor(id: string) {
  try {
    window.sessionStorage.setItem(HIDE_KEY, id);
  } catch {
    // 저장소를 못 쓰면 이번 화면에서만 닫힌다
  }
  window.dispatchEvent(new Event(HIDE_EVENT));
}

function dotDate(date: Date): string {
  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, "0")}.${String(date.getDate()).padStart(2, "0")}`;
}

function ddayText(days: number): string {
  if (days === 0) return "오늘까지";
  return days > 0 ? `D-${days}` : `${-days}일 지남`;
}

/**
 * "이어 보기" — 홈 첫 장면에서 상황을 고른 방문자가 그 업무 페이지에 오면, 고른 상황과 가장 가까운 기한을
 * 화면 구석에 띄우고 그 상황으로 바로 상담을 남기게 한다.
 * 기록은 이 기기에만 있고(lib/situation-memory), 닫으면 이번 방문 동안 다시 뜨지 않으며, "기록 지우기"로 지운다.
 * 정적 HTML에는 없고 화면 위에 떠서(fixed) 본문을 밀지 않는다.
 */
export function SituationResume() {
  const pathname = usePathname() ?? "/";
  const memory = useSyncExternalStore(subscribeSituationMemory, readSituationMemory, getServerSituationMemory);
  // 서버와 첫 그림에서는 띄우지 않는다("ssr")
  const hiddenId = useSyncExternalStore(subscribeHidden, readHidden, () => "ssr");

  if (!memory || hiddenId === "ssr" || hiddenId === memory.id) return null;
  const situation = HERO_SITUATIONS.find((item) => item.id === memory.id);
  if (!situation) return null;

  let path = pathname;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    // 잘못된 주소는 그대로 검사
  }
  if (SKIP_PATH.test(path) || !situation.resumeOn.test(path)) return null;

  // 아직 남은 기한 가운데 가장 가까운 것, 다 지났으면 가장 최근에 지난 것
  const rows = (memory.rows ?? []).map((row) => {
    const date = ymdToDate(row.date);
    return { ...row, dateValue: date, days: daysFromToday(date) };
  });
  const upcoming = rows.filter((row) => row.days >= 0).sort((a, b) => a.days - b.days);
  const row = upcoming[0] ?? rows.sort((a, b) => b.days - a.days)[0];
  const tone = row ? (row.days < 0 ? "past" : row.days <= 14 ? "soon" : "ok") : undefined;

  return (
    <aside className="situation-resume print:hidden" aria-labelledby="situation-resume-title">
      <div className="situation-resume__main">
        <p className="situation-resume__kicker">
          <span className="situation-resume__mark" aria-hidden="true" />
          홈에서 고르신 상황
        </p>
        <p id="situation-resume-title" className="situation-resume__title">
          {situation.chip}
        </p>
        {row ? (
          <p className="situation-resume__deadline" data-tone={tone}>
            <span className="situation-resume__deadline-label">{row.label}</span>
            <span className="situation-resume__deadline-date">{dotDate(row.dateValue)}</span>
            <strong className="situation-resume__dday">{ddayText(row.days)}</strong>
          </p>
        ) : (
          <p className="situation-resume__deadline situation-resume__deadline--service">{situation.service}</p>
        )}
      </div>
      <div className="situation-resume__actions">
        <InquiryStartButton
          className="situation-resume__cta"
          source="other"
          note={situationInquiryNote(situation, memory.input)}
          presetSituationIds={[situation.preset]}
        >
          {/* 버튼이 flex라 글 조각 끝의 띄어쓰기가 사라지지 않게 한 덩어리로 감싼다 */}
          <span>
            <span className="situation-resume__cta-lead">이 일로 </span>상담 남기기
          </span>
        </InquiryStartButton>
        <button type="button" className="situation-resume__forget" onClick={clearSituationMemory}>
          기록 지우기
        </button>
      </div>
      <button
        type="button"
        className="situation-resume__close"
        aria-label="고르신 상황 안내 닫기"
        onClick={() => hideFor(situation.id)}
      >
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="m6 6 8 8m0-8-8 8" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" />
        </svg>
      </button>
    </aside>
  );
}
