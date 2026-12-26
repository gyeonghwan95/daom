"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { getContactInfo } from "@/lib/contact";
import { seoBrand } from "@/lib/seo/brand";
import { DEFAULT_SITE_URL } from "@/lib/site-url";

/**
 * 인쇄·PDF 마지막 한 줄 — 이 페이지 주소(한글 도메인)와 사무소 연락처(화면에서는 보이지 않는다).
 * 글 뒤에 다른 칸이 더 있어도 늘 맨 끝에 오도록 문서 끝에 붙인다. 화면이 준비된 뒤에만 넣어 서버 HTML에 같은 줄이 쪽마다 늘지 않게 한다.
 */
export function PrintFoot() {
  const pathname = usePathname();
  const [address, setAddress] = useState("");

  useEffect(() => {
    let path = pathname;
    try {
      path = decodeURIComponent(pathname);
    } catch {
      // 잘못된 주소 글자는 그대로 둔다
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 서버 HTML에는 넣지 않고 화면이 준비된 뒤에만 그린다
    setAddress(`${DEFAULT_SITE_URL}${path === "/" ? "" : path}`);
  }, [pathname]);

  if (!address) return null;
  return createPortal(
    <p className="print-foot" aria-hidden="true">
      {address} · {seoBrand.siteName} {seoBrand.representative} · {getContactInfo().phone} · {seoBrand.address.addressRegion} {seoBrand.address.addressLocality} {seoBrand.address.streetAddress}
    </p>,
    document.body,
  );
}
