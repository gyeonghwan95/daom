"use client";

import { useEffect } from "react";

const NAME = "page-lead";

/**
 * 카드 사진 → 다음 페이지 시작 대표 사진 이어짐.
 * 사이트 안 링크를 누르는 순간, 그 카드의 사진에만 view-transition-name(page-lead)을 붙인다.
 * 새 페이지의 대표 사진([data-vt-lead])은 CSS로 같은 이름을 갖고 있어, 브라우저가 둘을 한 물체처럼 이어 움직인다.
 * 지금 페이지의 대표 사진은 이름을 빼서(none) 이름이 겹치지 않게 한다. 링크마다 따로 고칠 필요가 없다.
 */
export function PageMorphTracker() {
  useEffect(() => {
    if (typeof document === "undefined" || !("startViewTransition" in document)) return;
    let named: HTMLElement | null = null;
    let timer = 0;

    const clear = () => {
      if (named) named.style.removeProperty("view-transition-name");
      named = null;
      for (const lead of document.querySelectorAll<HTMLElement>("[data-vt-lead]")) {
        lead.style.removeProperty("view-transition-name");
      }
    };

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href]");
      if (!anchor || (anchor.target && anchor.target !== "_self") || anchor.hasAttribute("download")) return;
      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;

      clear();
      // 지금 페이지의 대표 사진은 이번 전환에서 빠진다(새 페이지 사진과 이름이 겹치지 않게)
      for (const lead of document.querySelectorAll<HTMLElement>("[data-vt-lead]")) {
        lead.style.setProperty("view-transition-name", "none");
      }
      const holder = anchor.querySelector("img") ? anchor : anchor.closest("article, li, .card-action");
      const image = holder?.querySelector<HTMLElement>("picture, img");
      if (!image) return;
      const rect = image.getBoundingClientRect();
      const visible = rect.width >= 80 && rect.bottom > 0 && rect.top < window.innerHeight;
      if (!visible) return;
      image.style.setProperty("view-transition-name", NAME);
      named = image;
      window.clearTimeout(timer);
      // 이동이 취소되면(새 창·오류) 이름을 거둔다
      timer = window.setTimeout(clear, 4000);
    };

    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.clearTimeout(timer);
      clear();
    };
  }, []);

  return null;
}
