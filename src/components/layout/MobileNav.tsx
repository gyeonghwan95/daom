"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import {
  isExactNavHref,
  isNavItemActive,
  isNavLinkActive,
  mainNavigation,
  quickNavLinks,
  type NavItem,
} from "@/lib/navigation";
import { getContactInfo } from "@/lib/contact";
import { siteFavicon } from "@/lib/site-images-core";
import { siteConfig } from "@/lib/site";

const listItems = mainNavigation.filter((item) => !item.cta);
const ctaItem = mainNavigation.find((item) => item.cta);

type MobileNavProps = {
  open: boolean;
  onClose: () => void;
};

/**
 * 모바일 메뉴 서랍(globals.css .mnav) — 오른쪽에서 미끄러져 들어오고, 닫을 때는 빠져나간 뒤에 사라진다.
 * 첫 화면: 로고 · 번호 매긴 주 메뉴(차례로 등장) · 자주 찾는 업무 · 상담 단추.
 * 하위 메뉴: 남색 안내 카드 + 흰 링크 카드(흰 면·화살표 = 누름), 지금 페이지는 금빛 "현재".
 */
export function MobileNav({ open, onClose }: MobileNavProps) {
  const pathname = usePathname();
  const reducedMotion = useReducedMotion();
  const [present, setPresent] = useState(open);
  const [submenu, setSubmenu] = useState<NavItem | null>(null);
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null);
  const rootScrollRef = useRef<HTMLDivElement>(null);
  const subScrollRef = useRef<HTMLDivElement>(null);
  const [canScrollUp, setCanScrollUp] = useState(false);
  const [canScrollDown, setCanScrollDown] = useState(false);
  const titleId = useId();

  // 열리면 바로 그리고, 닫히면 나가는 움직임이 끝난 뒤에 지운다(움직임 줄이기면 바로)
  if (open && !present) setPresent(true);
  if (!open && present && reducedMotion) {
    setPresent(false);
    setSubmenu(null);
    setExpandedGroup(null);
  }

  const finishClose = useCallback(() => {
    setPresent(false);
    setSubmenu(null);
    setExpandedGroup(null);
  }, []);

  const openSubmenu = useCallback((item: NavItem) => {
    setExpandedGroup(null);
    setSubmenu(item);
  }, []);

  const backToRoot = useCallback(() => {
    setSubmenu(null);
    setExpandedGroup(null);
  }, []);

  const updateScrollHints = useCallback((el: HTMLDivElement | null) => {
    if (!el) {
      setCanScrollUp(false);
      setCanScrollDown(false);
      return;
    }
    const maxScroll = el.scrollHeight - el.clientHeight;
    const hasOverflow = maxScroll > 8;
    setCanScrollUp(hasOverflow && el.scrollTop > 6);
    setCanScrollDown(hasOverflow && el.scrollTop < maxScroll - 6);
  }, []);

  useEffect(() => {
    if (!open) return;

    const el = submenu ? subScrollRef.current : rootScrollRef.current;
    if (!el) return;

    el.scrollTop = 0;
    updateScrollHints(el);

    const onScroll = () => updateScrollHints(el);
    el.addEventListener("scroll", onScroll, { passive: true });
    const resizeObserver = new ResizeObserver(() => updateScrollHints(el));
    resizeObserver.observe(el);

    return () => {
      el.removeEventListener("scroll", onScroll);
      resizeObserver.disconnect();
    };
  }, [open, submenu, updateScrollHints]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (submenu) backToRoot();
        else onClose();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, submenu, onClose, backToRoot]);

  if (!present) return null;

  const inSubmenu = Boolean(submenu);

  return (
    <div
      className="mnav lg:hidden"
      data-state={open ? "open" : "closing"}
      id="mobile-menu"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <button type="button" className="mnav__scrim" aria-label="메뉴 닫기" tabIndex={-1} onClick={onClose} />

      <nav
        className="mnav__panel"
        aria-label="모바일 메뉴"
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget && event.animationName === "mnav-out") finishClose();
        }}
      >
        <div className="mnav__top">
          {inSubmenu ? (
            <>
              <button type="button" className="mnav__back" onClick={backToRoot} aria-label="상위 메뉴로 돌아가기">
                <ChevronLeftIcon />
                <span>뒤로</span>
              </button>
              <p id={titleId} className="mnav__title">
                {submenu!.label}
              </p>
            </>
          ) : (
            <Link href="/" prefetch={false} className="mnav__brand" onClick={onClose}>
              <span className="mnav__brand-mark" aria-hidden>
                <Image src={siteFavicon} alt="" width={40} height={40} />
              </span>
              <span className="mnav__brand-text">
                <span id={titleId} className="mnav__brand-name">
                  {siteConfig.name}
                </span>
                <span className="mnav__brand-rep">{siteConfig.representative}</span>
              </span>
            </Link>
          )}

          <button type="button" className="mnav__close" aria-label="메뉴 닫기" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>

        <div className="mnav__body">
          {canScrollUp ? <div className="mnav__fade mnav__fade--top" aria-hidden /> : null}

          <div className={`mnav__layer${inSubmenu ? " is-left" : ""}`} aria-hidden={inSubmenu} inert={inSubmenu}>
            <div ref={rootScrollRef} className="mnav__scroll">
              <p className="mnav__eyebrow">메뉴</p>
              <ul className="mnav__list">
                {listItems.map((item, index) => {
                  const active = isNavItemActive(pathname, item.href);
                  const current = active ? (isExactNavHref(pathname, item.href) ? "page" : "true") : undefined;
                  const inner = (
                    <>
                      <span className="mnav-item__no" aria-hidden>
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="mnav-item__body">
                        <span className="mnav-item__label">{item.label}</span>
                        {item.description ? <span className="mnav-item__desc">{item.description}</span> : null}
                      </span>
                      <span className="mnav-item__go" aria-hidden>
                        <ChevronRightIcon />
                      </span>
                    </>
                  );
                  return (
                    <li key={item.href} style={{ "--i": index } as React.CSSProperties}>
                      {item.groups?.length ? (
                        <button
                          type="button"
                          className="mnav-item"
                          data-active={active ? "1" : undefined}
                          aria-haspopup="true"
                          aria-current={current}
                          onClick={() => openSubmenu(item)}
                        >
                          {inner}
                        </button>
                      ) : (
                        <Link
                          href={item.href}
                          className="mnav-item"
                          data-active={active ? "1" : undefined}
                          aria-current={current}
                          onClick={onClose}
                        >
                          {inner}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>

              <section aria-labelledby="mobile-nav-quick" className="mnav__quick" style={{ "--i": listItems.length } as React.CSSProperties}>
                <h2 id="mobile-nav-quick" className="mnav__eyebrow">
                  자주 찾는 업무
                </h2>
                <ul className="mnav__chips">
                  {quickNavLinks.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        onClick={onClose}
                        aria-current={isExactNavHref(pathname, link.href) ? "page" : undefined}
                        className="mnav-chip"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </div>

          <div className={`mnav__layer${inSubmenu ? "" : " is-right"}`} aria-hidden={!inSubmenu} inert={!inSubmenu}>
            <div ref={subScrollRef} className="mnav__scroll">
              {submenu ? (
                <MobileNavSubmenu
                  key={submenu.href}
                  item={submenu}
                  pathname={pathname}
                  expandedGroup={expandedGroup}
                  onToggleGroup={(title) => setExpandedGroup((prev) => (prev === title ? null : title))}
                  onClose={onClose}
                />
              ) : null}
            </div>
          </div>

          {canScrollDown ? (
            <div className="mnav__fade mnav__fade--bottom" aria-hidden>
              <span>아래로 더 보기</span>
            </div>
          ) : null}
        </div>

        <div className="mnav__foot">
          {submenu?.megaMenu ? (
            <div className="mnav__foot-grid">
              <Link href="/협업문의" className="btn-primary w-full" onClick={onClose}>
                협업 문의서 작성
              </Link>
              <Link href="/partners" className="btn-secondary w-full" onClick={onClose}>
                협업문의 종합안내
              </Link>
            </div>
          ) : submenu ? (
            <Link href={submenu.href} className="btn-secondary w-full" onClick={onClose}>
              {submenu.label} 전체 보기
            </Link>
          ) : (
            <div className="mnav__foot-grid">
              <Link href={ctaItem?.href ?? "/contact"} className="btn-primary w-full" onClick={onClose}>
                {ctaItem?.label ?? "상담 문의"}
              </Link>
              <a
                href={getContactInfo().kakao}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="카카오톡 상담 (새 창)"
                className="btn-secondary w-full"
                onClick={onClose}
              >
                카카오톡 상담
              </a>
            </div>
          )}
        </div>
      </nav>
    </div>
  );
}

function MobileNavSubmenu({
  item,
  pathname,
  expandedGroup,
  onToggleGroup,
  onClose,
}: {
  item: NavItem;
  pathname: string;
  expandedGroup: string | null;
  onToggleGroup: (title: string) => void;
  onClose: () => void;
}) {
  const isCollab = Boolean(item.megaMenu);
  const hubLabel = isCollab ? "협업문의 종합안내" : `${item.label} 홈`;
  const hubHint = isCollab ? "전문직·기업·기관 협업 분야 전체 보기" : (item.description ?? "관련 안내 페이지로 이동");
  const hubCurrent = isExactNavHref(pathname, item.href);

  return (
    <div className="mnav-sub">
      <Link
        href={item.href}
        onClick={onClose}
        aria-current={hubCurrent ? "page" : undefined}
        className="mnav-hub"
        style={{ "--i": 0 } as React.CSSProperties}
      >
        <span className="mnav-hub__mark" aria-hidden>
          <MenuMarkIcon />
        </span>
        <span className="mnav-hub__body">
          <span className="mnav-hub__label">{hubLabel}</span>
          <span className="mnav-hub__hint">{hubHint}</span>
        </span>
        <span className="mnav-hub__go" aria-hidden>
          <ChevronRightIcon />
        </span>
      </Link>

      <div className="mnav-sub__groups">
        {item.groups!.map((group, groupIndex) => {
          // 위 홈 카드와 같은 링크는 반복하지 않는다.
          const links = group.links
            .filter((link) => !(isCollab && link.href === "/partners"))
            .filter((link) => link.href !== item.href)
            .slice(0, isCollab ? 6 : undefined);
          if (!links.length) return null;
          // 협업 메뉴만 분야가 많아 접어 두고, 나머지는 한 번에 펼쳐 보여 준다.
          const useAccordion = isCollab;
          const expanded = !useAccordion || expandedGroup === group.title;
          const no = String(groupIndex + 1).padStart(2, "0");

          return (
            <section
              key={group.title}
              aria-labelledby={`mobile-nav-group-${groupIndex}`}
              className="mnav-group"
              style={{ "--i": groupIndex + 1 } as React.CSSProperties}
            >
              {useAccordion ? (
                <button
                  type="button"
                  id={`mobile-nav-group-${groupIndex}`}
                  aria-expanded={expanded}
                  onClick={() => onToggleGroup(group.title)}
                  className="mnav-group__toggle"
                >
                  <span className="mnav-group__no" aria-hidden>
                    {no}
                  </span>
                  <span className="mnav-group__title">{group.title}</span>
                  <span className="mnav-group__count">{links.length}</span>
                  <span className={`mnav-group__chev${expanded ? " is-open" : ""}`} aria-hidden>
                    <ChevronRightIcon size={16} />
                  </span>
                </button>
              ) : (
                <h2 id={`mobile-nav-group-${groupIndex}`} className="mnav-group__head">
                  <span className="mnav-group__no" aria-hidden>
                    {no}
                  </span>
                  {group.title}
                </h2>
              )}

              {expanded ? (
                <ul className="mnav-group__list">
                  {links.map((link) => {
                    const linkActive = isNavLinkActive(pathname, link.href, item.href);
                    return (
                      <li key={`${group.title}-${link.href}-${link.label}`}>
                        <Link
                          href={link.href}
                          onClick={onClose}
                          aria-current={linkActive ? "page" : undefined}
                          className="mnav-link"
                        >
                          <span className="mnav-link__label">{link.label}</span>
                          {linkActive ? (
                            <span className="mnav-link__here">현재</span>
                          ) : (
                            <span className="mnav-link__go" aria-hidden>
                              <ChevronRightIcon size={16} />
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                  {isCollab ? (
                    <li>
                      <Link href="/partners#all-services" onClick={onClose} className="mnav-link mnav-link--more">
                        <span className="mnav-link__label">{group.title} 전체 보기</span>
                        <span className="mnav-link__go" aria-hidden>
                          <ChevronRightIcon size={16} />
                        </span>
                      </Link>
                    </li>
                  ) : null}
                </ul>
              ) : null}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function ChevronRightIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ChevronLeftIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function MenuMarkIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 19.5V6.8c0-.7.4-1.3 1-1.6L12 2l7 3.2c.6.3 1 .9 1 1.6v12.7"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 12v9.5M4 19.5c2.2-1.2 5-1.2 8 0s5.8 1.2 8 0"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
