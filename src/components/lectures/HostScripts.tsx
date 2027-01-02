"use client";

import { useState } from "react";
import { HOST_SCRIPTS } from "@/lib/lectures/event-plan";

/** 사회자·안내문·모집 담당자가 그대로 복사해 쓰는 소개 문안 */
export function HostScripts() {
  const [copied, setCopied] = useState<string | null>(null);

  async function copy(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      window.setTimeout(() => setCopied((now) => (now === id ? null : now)), 2500);
    } catch {
      setCopied(null);
    }
  }

  return (
    <div className="host-scripts">
      {HOST_SCRIPTS.map((item) => (
        <div key={item.id} className="host-scripts__item">
          <div className="host-scripts__head">
            <h3>{item.label}</h3>
            <span>{item.hint}</span>
            <button type="button" onClick={() => void copy(item.id, item.text)} className="btn-secondary btn--sm" aria-label={`${item.label} 복사`}>
              {copied === item.id ? "복사했습니다" : "복사"}
            </button>
          </div>
          <p>{item.text}</p>
        </div>
      ))}
    </div>
  );
}
