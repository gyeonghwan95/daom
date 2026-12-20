"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import Image from "next/image";
import { HeaderConsultationStatus } from "@/components/consultation/HeaderConsultationStatus";
import { Container } from "@/components/layout/Container";
import { MobileNav } from "@/components/layout/MobileNav";
import { NavMenuLink } from "@/components/layout/NavMenuLink";
import { useHeaderSearch } from "@/components/search/SiteSearchControls";
import { mainNavigation } from "@/lib/navigation";
import { siteFavicon } from "@/lib/site-images-core";
import { siteConfig } from "@/lib/site";

const navItems = mainNavigation.filter((item) => !item.cta);
const ctaItem = mainNavigation.find((item) => item.cta);

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const headerBarRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const wasMenuOpen = useRef(false);
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  const openSearch = useCallback(() => {
    setMenuOpen(false);
    setSearchOpen(true);
  }, []);

  const { button: searchButton, drawer: searchDrawer } = useHeaderSearch({
    searchOpen,
    onSearchOpenChange: setSearchOpen,
    onOpenSearch: openSearch,
  });

  useEffect(() => {
    if (menuOpen) {
      document.body.classList.add("mobile-menu-open");
      document.body.style.overflow = "hidden";
    } else {
      document.body.classList.remove("mobile-menu-open");
      document.body.style.overflow = "";
    }
    return () => {
      document.body.classList.remove("mobile-menu-open");
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  useEffect(() => {
    const el = headerBarRef.current;
    if (!el) return;

    const syncHeaderHeight = () => {
      const height = Math.ceil(el.getBoundingClientRect().height);
      if (height > 0) {
        document.documentElement.style.setProperty(
          "--header-height",
          `${height}px`,
        );
      }
    };

    syncHeaderHeight();
    const observer = new ResizeObserver(syncHeaderHeight);
    observer.observe(el);
    window.addEventListener("resize", syncHeaderHeight);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", syncHeaderHeight);
    };
  }, []);

  const closeMenu = useCallback(() => setMenuOpen(false), []);

  const openMenu = useCallback(() => {
    setSearchOpen(false);
    setMenuOpen((prev) => !prev);
  }, []);

  useEffect(() => {
    if (wasMenuOpen.current && !menuOpen) {
      menuButtonRef.current?.focus();
    }
    wasMenuOpen.current = menuOpen;
  }, [menuOpen]);

  return (
    <>
      <header
        // 배경 흐림(backdrop-blur)은 스크롤할 때마다 헤더 아래 내용을 다시 흐리게 그려 저사양 휴대폰 스크롤을 무겁게 한다.
        // 배경이 95% 흰색이라 흐림은 거의 보이지 않으므로 단색 흰 배경으로 같은 모양을 낸다.
        className={`site-header sticky top-0 w-full overflow-visible border-b border-beige-dark bg-white ${
          menuOpen || searchOpen ? "z-[100]" : "z-40"
        }`}
      >
        <div ref={headerBarRef}>
          <Container
            fullWidth
            className="header-bar flex items-center justify-between gap-3 py-2.5 sm:gap-4 md:py-3 lg:gap-6"
          >
            <Link
              href="/"
              // 첫 화면에 늘 보이는 로고 — 홈 데이터(약 240KB)를 매 페이지 첫 로드 때 미리 받지 않는다
              prefetch={false}
              aria-label="다옴법무사사무소 홈"
              className="site-header__brand header-bar__brand flex min-h-11 min-w-0 shrink-0 items-center gap-2.5 sm:gap-3 lg:flex-none"
              onClick={() => {
                closeMenu();
                setSearchOpen(false);
              }}
            >
              <span className="site-header__brand-mark" aria-hidden>
                <Image
                  src={siteFavicon}
                  // aria-hidden 안이라 화면낭독기는 읽지 않는다. 검색엔진(Bing) 이미지 alt 누락 경고만 없앤다
                  alt="다옴법무사사무소 로고"
                  width={56}
                  height={56}
                  priority
                  className="site-header__brand-logo"
                />
              </span>
              <div className="site-header__brand-text min-w-0">
                <p className="site-header__brand-name">{siteConfig.name}</p>
                <p className="site-header__brand-rep">
                  {siteConfig.representative}
                </p>
              </div>
            </Link>

            <nav
              className="hidden min-w-0 flex-1 lg:flex lg:justify-end"
              aria-label="주 메뉴"
            >
              <ul className="flex flex-wrap items-center justify-end gap-x-0 gap-y-0.5">
                {navItems.map((item) => (
                  <li key={item.href} className="shrink-0">
                    <NavMenuLink item={item} variant="desktop" />
                  </li>
                ))}
              </ul>
            </nav>

            <div className="header-bar__status min-w-0 flex-1 lg:hidden">
              <HeaderConsultationStatus />
            </div>

            <div className="header-bar__actions flex shrink-0 items-center gap-1.5 sm:gap-2">
              <div className="header-bar__status-desktop hidden min-w-0 xl:flex">
                <HeaderConsultationStatus variant="compact" />
              </div>
              {searchButton}
              {ctaItem ? (
                <Link
                  href={ctaItem.href}
                  className="btn-primary hidden min-h-10 shrink-0 items-center whitespace-nowrap px-3.5 text-sm lg:inline-flex xl:min-h-11 xl:px-4"
                >
                  {ctaItem.label}
                </Link>
              ) : null}

              <button
                ref={menuButtonRef}
                type="button"
                className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg border border-beige-dark bg-beige text-navy lg:hidden"
                aria-expanded={menuOpen}
                aria-controls={menuOpen ? "mobile-menu" : undefined}
                aria-label={menuOpen ? "메뉴 닫기" : "메뉴 열기"}
                onClick={openMenu}
              >
                {menuOpen ? (
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M6 6l12 12M18 6L6 18"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                ) : (
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M4 7h16M4 12h16M4 17h16"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                )}
              </button>
            </div>
          </Container>
        </div>

        {searchDrawer}
      </header>

      {mounted &&
        createPortal(
          <MobileNav open={menuOpen} onClose={closeMenu} />,
          document.body,
        )}
    </>
  );
}
