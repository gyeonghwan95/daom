/** 데스크톱 주 메뉴 트리거 공통 스타일(일반 드롭다운·협업 메가메뉴·단일 링크). 모양은 globals.css .nav-trigger */
export function NavChevron({ open }: { open: boolean }) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      className={`nav-trigger__chevron${open ? " is-open" : ""}`}
    >
      <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** active: 지금 페이지가 이 메뉴 아래, open: 드롭다운이 열림 */
export function desktopLinkClass(active: boolean, open = false) {
  return `nav-trigger${active ? " is-active" : ""}${open ? " is-open" : ""}`;
}

/** 드롭다운 링크 끝 화살표(올리면 오른쪽으로 살짝 나온다) */
export function NavArrow() {
  return (
    <svg className="nav-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M5 12h13M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
