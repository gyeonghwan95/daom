"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import type { ShowcaseImage } from "@/lib/home-showcase";

type ShowcaseImageCardProps = {
  image: ShowcaseImage;
  category: string;
  title: string;
  subtitle: string;
  meta?: string;
  href?: string;
  variant?: "activity" | "press";
  /** compact: 홈 언론·대외활동 두 줄 흐름용(폭 260px, 설명 한 줄) */
  size?: "default" | "compact";
  /** 같은 화면에 이미 나온 사진이면 설명(alt)을 비운다 — 카드 제목이 링크 이름이 된다 */
  repeated?: boolean;
};

export function ShowcaseImageCard({
  image,
  category,
  title,
  subtitle,
  meta,
  href,
  variant = "activity",
  size = "default",
  repeated = false,
}: ShowcaseImageCardProps) {
  const compact = size === "compact";
  const width = variant === "press" ? 340 : 300;
  const clickable = Boolean(href && href !== "#");

  const inner = (
    <motion.article
      className={`showcase-card group relative shrink-0 overflow-hidden rounded-2xl border ${compact ? "w-[min(240px,calc(100vw-3rem))] sm:w-[260px]" : "w-[min(280px,calc(100vw-2.5rem))] sm:w-[300px] md:w-[320px]"} ${
        clickable
          ? "card-action card-action--media border-beige-dark/80 bg-white"
          : "card-static cursor-default border-beige-dark"
      }`}
      whileHover={
        clickable
          ? { y: -6, transition: { duration: 0.45, ease: [0.2, 0.8, 0.2, 1] } }
          : undefined
      }
    >
      <div className={`relative overflow-hidden bg-beige ${compact ? "aspect-[2/1]" : "aspect-[16/10]"}`}>
        <Image
          src={image.src}
          alt={repeated ? "" : image.alt}
          fill
          className={`object-cover transition-transform duration-[450ms] ease-[cubic-bezier(0.2,0.8,0.2,1)] ${clickable ? "group-hover:scale-105" : ""}`}
          sizes={`${width}px`}
        />
        <div className="showcase-card__shine pointer-events-none absolute inset-0" aria-hidden />
        <span className="absolute bottom-3 left-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-navy backdrop-blur-sm">
          {category}
        </span>
      </div>
      <div className={compact ? "px-4 pb-4 pt-3" : "p-5"}>
        <h3 className={`line-clamp-2 text-base font-semibold leading-snug text-navy ${clickable ? "group-hover:text-navy-light" : ""}`}>
          {title}
        </h3>
        {compact && subtitle === category ? null : (
          <p className={`mt-1.5 text-sm leading-relaxed text-navy/70 ${compact ? "line-clamp-1" : "line-clamp-2"}`}>
            {subtitle}
          </p>
        )}
        {meta && (
          <p className={`text-xs font-medium text-navy/70 ${compact ? "mt-1.5" : "mt-3"}`}>{meta}</p>
        )}
      </div>
    </motion.article>
  );

  if (href && href !== "#") {
    if (href.startsWith("http")) {
      return (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="block cursor-pointer"
        >
          {inner}
        </a>
      );
    }

    return (
      <Link href={href} className="block cursor-pointer">
        {inner}
      </Link>
    );
  }

  return inner;
}
