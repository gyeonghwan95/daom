"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { findLawRef, LAW_REF_BY_ID, lawUrl, type LawRef } from "@/lib/law-refs";
import { trackCtaEvent } from "@/lib/admin-ops/track-client";

/** 한 페이지에 붙이는 근거 표시 수 — 글을 어지럽히지 않게 */
const MAX_REFS = 4;

/** 근거 표시를 붙이지 않는 곳: 누르는 요소 안, 입력 상자, 머리글·바닥글, 사진 위 글씨, 직접 꾸민 상호작용 부품 */
const SKIP =
  "a, button, label, summary, form, nav, header, footer, dialog, figure, [popover], thead, .pointer-events-none, .doc-check, .inline-deadline, .consult-wizard, .credential, .registry-map, .registry-change, .privacy-path, [data-no-law-ref]";

/**
 * 본문 기한·절차 문장 끝에 "근거 · 민법 제1019조" 표시를 붙이고, 누르면 조문 요약 말풍선을 띄운다.
 *
 * - 서버 HTML의 본문 글자는 그대로 둔다(검색·테스트·AI 요약이 보는 글은 바뀌지 않는다). 화면이 준비된 뒤 문단 끝에 단추만 덧붙인다.
 * - 말풍선은 HTML popover — Esc·바깥 누르기로 닫히고, 지원하는 브라우저에서는 CSS anchor positioning으로 단추 옆에 붙는다.
 */
export function LawRefEnhancer() {
  const pathname = usePathname();
  const popRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<LawRef | null>(null);

  // 페이지가 바뀔 때마다 본문을 다시 훑는다
  useEffect(() => {
    const root = document.getElementById("main-content");
    const pop = popRef.current;
    if (!root || !pop) return;
    let observer: IntersectionObserver | null = null;

    const run = () => {
      root.querySelectorAll(".law-ref").forEach((node) => node.remove());
      const used = new Set<string>();
      const added: HTMLButtonElement[] = [];
      const blocks = root.querySelectorAll<HTMLElement>("p, li, dd, td, .faq-accordion__body");
      for (const el of blocks) {
        if (added.length >= MAX_REFS) break;
        if (el.closest(SKIP)) continue;
        // 안에 문단·목록이 또 있으면 그 안쪽에서 붙인다
        if (el.querySelector("p, li, ul, ol, table")) continue;
        if (el.offsetParent === null && !el.closest("details")) continue;
        const text = el.textContent ?? "";
        // 링크 목록 항목("… 사례 →")처럼 글자 대부분이 링크인 줄은 본문 문장이 아니다
        let linkChars = 0;
        el.querySelectorAll("a").forEach((anchor) => {
          linkChars += anchor.textContent?.length ?? 0;
        });
        if (linkChars > text.length * 0.5) continue;
        const ref = findLawRef(text, used);
        if (!ref) continue;
        used.add(ref.id);
        used.add(`${ref.law}|${ref.jo}`);

        const button = document.createElement("button");
        button.type = "button";
        button.className = "law-ref";
        button.dataset.lawRef = ref.id;
        button.setAttribute("aria-haspopup", "dialog");
        button.setAttribute("aria-label", `법적 근거 보기: ${ref.law} ${ref.article}`);
        button.innerHTML =
          '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.6 2.6 4v3.6c0 3.3 2.3 6 5.4 6.8 3.1-.8 5.4-3.5 5.4-6.8V4L8 1.6Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="m5.6 8 1.7 1.7 3.2-3.3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        const label = document.createElement("span");
        label.textContent = `근거 · ${ref.law} ${ref.jo}`;
        button.append(label);
        button.popoverTargetElement = pop;
        button.popoverTargetAction = "show";
        el.append(button);
        added.push(button);
      }

      if (!added.length || typeof IntersectionObserver === "undefined") {
        added.forEach((button) => button.classList.add("is-in"));
        return;
      }
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add("is-in");
            observer?.unobserve(entry.target);
          }
        },
        { rootMargin: "0px 0px -12% 0px" },
      );
      added.forEach((button) => observer?.observe(button));
    };

    // 화면 준비·페이지 전환 효과가 끝난 뒤에 붙인다
    const timer = window.setTimeout(run, 500);
    return () => {
      window.clearTimeout(timer);
      observer?.disconnect();
    };
  }, [pathname]);

  // 근거 단추를 누르면 말풍선 내용을 바꾸고 그 단추를 기준점으로 삼는다(열기는 popovertarget이 한다)
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const button = (event.target as Element | null)?.closest<HTMLButtonElement>("button.law-ref");
      if (!button) return;
      const ref = LAW_REF_BY_ID[button.dataset.lawRef ?? ""];
      if (!ref) return;
      document.querySelectorAll(".law-ref.is-anchor").forEach((node) => node.classList.remove("is-anchor"));
      button.classList.add("is-anchor");
      flushSync(() => setActive(ref));
      trackCtaEvent("law-ref");
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return (
    <div
      ref={popRef}
      id="law-ref-pop"
      popover="auto"
      role="dialog"
      aria-labelledby="law-ref-pop-title"
      className="law-ref-pop"
    >
      {active ? (
        <>
          <p className="law-ref-pop__kicker">법적 근거</p>
          <p id="law-ref-pop-title" className="law-ref-pop__title">
            {active.law} {active.article}
            <span className="law-ref-pop__heading">({active.heading})</span>
          </p>
          <p className="law-ref-pop__summary">{active.summary}</p>
          <p className="law-ref-pop__note">조문의 뜻을 쉬운 말로 줄였습니다. 정확한 문구는 원문에서 확인해 주세요.</p>
          <div className="law-ref-pop__actions">
            <a
              href={lawUrl(active.law, active.jo)}
              target="_blank"
              rel="noopener noreferrer"
              className="law-ref-pop__link"
            >
              국가법령정보센터에서 원문 보기
              <span className="sr-only"> (새 창)</span>
            </a>
            <button type="button" className="law-ref-pop__close" popoverTarget="law-ref-pop" popoverTargetAction="hide">
              닫기
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}
