"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";

export type TabItem = {
  id: string;
  label: ReactNode;
  content: ReactNode;
};

type TabsProps = {
  tabs: TabItem[];
  /** 탭 묶음 이름(낭독기용) */
  label: string;
  className?: string;
  /** 탭 전환 때 패널에 붙는 view-transition-name — 한 페이지에 같은 이름이 두 번 있으면 안 된다 */
  transitionName?: string;
};

type DocumentWithViewTransition = Document & {
  startViewTransition?: (callback: () => void) => unknown;
};

/**
 * 접근성 탭(WAI-ARIA 탭 패턴: 화살표·Home·End). 모든 패널을 HTML에 그려 두고 고르지 않은 패널만 hidden으로 숨긴다 —
 * 검색엔진·테스트는 숨은 패널 글도 읽는다. 지원 브라우저에서는 View Transitions API로 패널을 부드럽게 바꾼다.
 */
export function Tabs({ tabs, label, className = "", transitionName }: TabsProps) {
  const baseId = useId();
  const [active, setActive] = useState(tabs[0]?.id ?? "");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const select = (id: string, focusIndex?: number) => {
    const doc = document as DocumentWithViewTransition;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const apply = () => flushSync(() => setActive(id));
    if (doc.startViewTransition && !reduce && transitionName) doc.startViewTransition(apply);
    else setActive(id);
    if (typeof focusIndex === "number") tabRefs.current[focusIndex]?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = tabs.length - 1;
    let next: number | null = null;
    if (event.key === "ArrowRight") next = index === last ? 0 : index + 1;
    else if (event.key === "ArrowLeft") next = index === 0 ? last : index - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    if (next === null) return;
    event.preventDefault();
    select(tabs[next].id, next);
  };

  return (
    <div className={`ui-tabs ${className}`.trim()}>
      <div role="tablist" aria-label={label} className="ui-tabs__list">
        {tabs.map((tab, index) => {
          const selected = tab.id === active;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              className="ui-tabs__tab"
              onClick={() => select(tab.id)}
              onKeyDown={(event) => onKeyDown(event, index)}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      <div
        className="ui-tabs__panels"
        style={transitionName ? { viewTransitionName: transitionName } : undefined}
      >
        {tabs.map((tab) => (
          <div
            key={tab.id}
            role="tabpanel"
            id={`${baseId}-panel-${tab.id}`}
            aria-labelledby={`${baseId}-tab-${tab.id}`}
            hidden={tab.id !== active}
            tabIndex={0}
            className="ui-tabs__panel"
          >
            {tab.content}
          </div>
        ))}
      </div>
    </div>
  );
}
