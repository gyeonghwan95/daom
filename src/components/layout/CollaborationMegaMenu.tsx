"use client";

import { useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { DesktopNavFlyout } from "@/components/layout/DesktopNavFlyout";
import { desktopLinkClass, NavArrow, NavChevron } from "@/components/layout/nav-trigger";
import { useDesktopNavFlyout } from "@/components/layout/useDesktopNavFlyout";
import {
  linksForMegaArea,
  megaMenuAreas,
} from "@/lib/b2b/collaboration-registry";
import { isExactNavHref, isNavItemActive, isNavLinkActive } from "@/lib/navigation";
import { trackB2BEvent } from "@/lib/analytics/track-b2b";

type CollaborationMegaMenuProps = {
  label: string;
  href: string;
};

export function CollaborationMegaMenu({
  label,
  href,
}: CollaborationMegaMenuProps) {
  const pathname = usePathname();
  const active = isNavItemActive(pathname, href);
  const ariaCurrent = active
    ? isExactNavHref(pathname, href)
      ? "page"
      : "true"
    : undefined;

  const onOpen = useCallback(() => {
    trackB2BEvent("collaboration_menu_open", { source_page: pathname });
  }, [pathname]);

  const { open, openMenu, closeMenu, rootRef, triggerRef, panelId } =
    useDesktopNavFlyout({ onOpen });

  return (
    <div ref={rootRef} className="relative" onMouseEnter={openMenu}>
      <Link
        ref={triggerRef}
        href={href}
        aria-current={ariaCurrent}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-haspopup="true"
        className={desktopLinkClass(active, open)}
        onFocus={openMenu}
      >
        {label}
        <NavChevron open={open} />
      </Link>

      <DesktopNavFlyout
        open={open}
        panelId={panelId}
        ariaLabel="협업문의 하위 메뉴"
        triggerRef={triggerRef}
        wide
        onMouseEnter={openMenu}
      >
        <div className="nav-panel nav-panel--hub-end">
          <div className="nav-cols" data-count={megaMenuAreas.length}>
            {megaMenuAreas.map((area, areaIndex) => {
              const links = linksForMegaArea(area.id).slice(0, 7);
              if (!links.length) return null;
              return (
                <div key={area.id} className="nav-col" style={{ "--i": areaIndex } as React.CSSProperties}>
                  <p className="nav-col__title">
                    <span className="nav-col__no" aria-hidden>
                      {String(areaIndex + 1).padStart(2, "0")}
                    </span>
                    {area.title}
                  </p>
                  <ul className="nav-col__list">
                    {links.map((link) => {
                      const linkActive = isNavLinkActive(pathname, link.href, href);
                      return (
                        <li key={`${area.id}-${link.href}-${link.label}`}>
                          <Link
                            href={link.href}
                            aria-current={linkActive ? "page" : undefined}
                            className="nav-link"
                            onClick={closeMenu}
                          >
                            <span className="nav-link__label">{link.label}</span>
                            {linkActive ? <span className="nav-link__here">현재</span> : <NavArrow />}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>

          <div className="nav-hub" style={{ "--i": megaMenuAreas.length } as React.CSSProperties}>
            <div>
              <p className="nav-hub__title">어떤 페이지를 봐야 할지 모르시나요?</p>
              <p className="nav-hub__desc">
                업무 종류, 소재지, 예상 건수와 희망 일정만 알려주시면 먼저 확인할 항목부터 안내합니다.
              </p>
            </div>
            <div className="nav-hub__actions">
              <Link href="/협업문의" className="nav-hub__cta" onClick={closeMenu}>
                협업 문의서 작성
                <NavArrow />
              </Link>
              <Link href="/partners#all-services" className="nav-hub__link" onClick={closeMenu}>
                전체 협업업무 보기
                <NavArrow />
              </Link>
            </div>
          </div>
        </div>
      </DesktopNavFlyout>
    </div>
  );
}
