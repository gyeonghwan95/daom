"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CollaborationMegaMenu } from "@/components/layout/CollaborationMegaMenu";
import { DesktopNavFlyout } from "@/components/layout/DesktopNavFlyout";
import { desktopLinkClass, NavArrow, NavChevron } from "@/components/layout/nav-trigger";
import { useDesktopNavFlyout } from "@/components/layout/useDesktopNavFlyout";
import {
  isExactNavHref,
  isNavItemActive,
  isNavLinkActive,
  type NavItem,
} from "@/lib/navigation";

type NavMenuLinkProps = {
  item: NavItem;
  variant: "desktop" | "mobile";
  onNavigate?: () => void;
};

export function NavMenuLink({ item, variant, onNavigate }: NavMenuLinkProps) {
  const pathname = usePathname();
  const active = isNavItemActive(pathname, item.href);
  const currentPage = active && isExactNavHref(pathname, item.href);
  const ariaCurrent = active ? (currentPage ? "page" : "true") : undefined;
  const hasGroups = Boolean(item.groups?.length);
  const { open, openMenu, closeMenu, rootRef, triggerRef, panelId } =
    useDesktopNavFlyout();

  if (variant === "mobile") {
    return (
      <Link
        href={item.href}
        aria-current={ariaCurrent}
        onClick={onNavigate}
        className={mobileLinkClass(active)}
      >
        {item.label}
      </Link>
    );
  }

  if (item.megaMenu) {
    return <CollaborationMegaMenu label={item.label} href={item.href} />;
  }

  if (!hasGroups) {
    return (
      <Link
        href={item.href}
        aria-current={ariaCurrent}
        className={desktopLinkClass(active)}
      >
        {item.label}
      </Link>
    );
  }

  const groups = item.groups!;
  // '전체 보기' 묶음은 열 대신 왼쪽 안내 카드 안에 둔다.
  const hubGroup = groups.find((group) => group.title === "전체 보기");
  const columnGroups = groups.filter((group) => group !== hubGroup);
  const hubLinks = hubGroup?.links ?? [{ href: item.href, label: `${item.label} 전체` }];

  return (
    <div ref={rootRef} className="relative" onMouseEnter={openMenu}>
      <Link
        ref={triggerRef}
        href={item.href}
        aria-current={ariaCurrent}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-haspopup="true"
        className={desktopLinkClass(active, open)}
        onFocus={openMenu}
      >
        {item.label}
        <NavChevron open={open} />
      </Link>

      <DesktopNavFlyout
        open={open}
        panelId={panelId}
        ariaLabel={`${item.label} 하위 메뉴`}
        triggerRef={triggerRef}
        onMouseEnter={openMenu}
        maxWidth={columnGroups.length >= 4 ? 1160 : columnGroups.length === 3 ? 1040 : 760}
      >
        <div className="nav-panel">
          <div className="nav-hub" style={{ "--i": 0 } as React.CSSProperties}>
            <div>
              <p className="nav-hub__title">{item.label}</p>
              {item.description ? <p className="nav-hub__desc">{item.description}</p> : null}
              <ul className="nav-hub__links">
                {hubLinks.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      aria-current={isExactNavHref(pathname, link.href) ? "page" : undefined}
                      className="nav-hub__link"
                      onClick={closeMenu}
                    >
                      {link.label}
                      <NavArrow />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <Link href="/contact" className="nav-hub__cta" onClick={closeMenu}>
              상황만 남기고 상담 받기
              <NavArrow />
            </Link>
          </div>

          <div className="nav-cols" data-count={columnGroups.length}>
            {columnGroups.map((group, groupIndex) => (
              <div key={group.title} className="nav-col" style={{ "--i": groupIndex + 1 } as React.CSSProperties}>
                <p className="nav-col__title">
                  <span className="nav-col__no" aria-hidden>
                    {String(groupIndex + 1).padStart(2, "0")}
                  </span>
                  {group.title}
                </p>
                <ul className="nav-col__list">
                  {group.links.map((link) => {
                    const linkActive = isNavLinkActive(pathname, link.href, item.href);
                    return (
                      <li key={link.href}>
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
            ))}
          </div>
        </div>
      </DesktopNavFlyout>
    </div>
  );
}

function mobileLinkClass(active: boolean) {
  return [
    "flex min-h-12 items-center rounded-lg px-4 text-base transition-colors duration-[160ms] no-underline",
    active
      ? "border-l-[3px] border-navy bg-beige pl-[calc(1rem-3px)] font-semibold text-navy"
      : "border-l-[3px] border-transparent font-medium text-navy/80 active:bg-beige/80",
  ].join(" ");
}
