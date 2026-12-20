"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type PrepResourceLinkProps = {
  /** 업무 글 경로 → 준비자료 { href, title } */
  byPath: Record<string, { href: string; title: string }>;
};

function normalize(pathname: string): string {
  try {
    return decodeURIComponent(pathname).replace(/\/$/, "") || "/";
  } catch {
    return pathname;
  }
}

/** 관련 업무 글 끝 신뢰 블록에 붙는 '의뢰 전 준비자료' 한 줄(해당 글에만 표시) */
export function PrepResourceLink({ byPath }: PrepResourceLinkProps) {
  const item = byPath[normalize(usePathname() ?? "/")];
  if (!item) return null;
  return (
    <Link
      href={item.href}
      className="card-action mt-4 block rounded-xl px-4 py-3 text-[0.95rem] leading-relaxed text-navy no-underline"
      data-cta="prep-resource"
    >
      <span className="font-semibold text-navy-light">의뢰 전 준비자료 · </span>
      <span className="font-semibold text-navy">{item.title}</span>
      <span className="text-navy/70"> — 가족·담당자와 공유할 PNG·PDF</span>
    </Link>
  );
}
