"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { Reveal } from "@/components/motion/Reveal";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { easeOutSoft } from "@/lib/motion";

type HomeSectionHeaderProps = {
  label: string;
  title: string;
  description?: string;
  dark?: boolean;
  centered?: boolean;
  action?: ReactNode;
};

export function HomeSectionHeader({
  label,
  title,
  description,
  dark = false,
  centered = false,
  action,
}: HomeSectionHeaderProps) {
  const reduced = useReducedMotion();
  const textAlign = centered ? "text-center lg:text-left" : "";

  return (
    <Reveal>
      <div className={textAlign}>
        <motion.p
          className={`home-section-label ${dark ? "text-white/70" : "text-[var(--text-muted)]"}`}
          initial={reduced ? false : { opacity: 0, letterSpacing: "0.3em" }}
          whileInView={{ opacity: 1, letterSpacing: "0.22em" }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, ease: easeOutSoft }}
        >
          {label}
        </motion.p>
        <h2
          className={`mt-3 text-2xl font-bold tracking-tight md:text-3xl lg:text-4xl ${
            dark ? "text-white" : "text-[var(--text-primary)]"
          }`}
        >
          {title}
        </h2>
        {description && (
          <p
            className={`mt-4 text-base leading-relaxed md:text-lg ${
              dark ? "text-white/85" : "text-[var(--text-secondary)]"
            }`}
          >
            {description}
          </p>
        )}
        {action ? <div className="mt-4 flex flex-wrap items-center gap-3">{action}</div> : null}
      </div>
    </Reveal>
  );
}
