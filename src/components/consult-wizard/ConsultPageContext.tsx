"use client";

import { useId } from "react";
import type { ConsultWizardDraft } from "@/lib/consult-wizard/message";
import { mySituationNote } from "@/lib/my-situation/memory";
import { MY_SITUATION_BY_ID, type MySituationId } from "@/lib/my-situation/options";

type ConsultPageContextProps = {
  draft: ConsultWizardDraft;
  /** 이 글에 나온 '내 상황' 항목(이미 고른 것 포함) */
  situationOptions: readonly MySituationId[];
  onChange: (patch: Partial<ConsultWizardDraft>) => void;
};

/** 상담 창 첫 단계 맨 위 — 어느 글을 보고 묻는지. 업무 글이 아닌 화면에서는 나오지 않는다. */
export function ConsultTopic({ draft, onChange }: Pick<ConsultPageContextProps, "draft" | "onChange">) {
  if (!draft.topic) return null;
  return (
    <div className="consult-context consult-context--topic">
      <ContextRow label="보신 글" text={draft.topic} on={Boolean(draft.topicOn)} onToggle={() => onChange({ topicOn: !draft.topicOn })} />
    </div>
  );
}

/**
 * 보시던 글에서 담아 온 내용(핵심 문장·이 글의 상황·서류 체크).
 * 체크된 것만 문의와 함께 전달되고, 누르면 빼거나 다시 담을 수 있다. 담아 온 것이 없으면 나오지 않는다.
 */
export function ConsultPageContext({ draft, situationOptions, onChange }: ConsultPageContextProps) {
  const uid = useId();
  const lines = draft.pageLines ?? [];
  const picked = draft.mySituationIds ?? [];
  if (!lines.length && !situationOptions.length && !draft.checklistNote) return null;

  const toggleSituation = (id: MySituationId) => {
    const next = picked.includes(id) ? picked.filter((item) => item !== id) : [...picked, id];
    onChange({ mySituationIds: next, mySituationNote: mySituationNote(next) });
  };

  return (
    <section className="consult-context" aria-labelledby={`${uid}-title`}>
      <p id={`${uid}-title`} className="consult-context__title">
        보시던 글에서 담아 온 내용
      </p>
      <p className="consult-context__hint">체크된 내용이 문의와 함께 그대로 전달됩니다. 누르면 빼거나 다시 담을 수 있습니다.</p>
      {lines.length ? (
        <ul className="consult-context__list">
          {lines.map((line, index) => (
            <li key={line.text}>
              <ContextRow
                text={line.text}
                on={line.on}
                onToggle={() => onChange({ pageLines: lines.map((item, i) => (i === index ? { ...item, on: !item.on } : item)) })}
              />
            </li>
          ))}
        </ul>
      ) : null}
      {situationOptions.length ? (
        <div className="consult-context__situations" role="group" aria-labelledby={`${uid}-situations`}>
          <p id={`${uid}-situations`} className="consult-context__label">
            이 중 해당하는 것이 있으면 눌러 주세요
          </p>
          <div className="consult-wizard__chips">
            {situationOptions.map((id) => (
              <button
                key={id}
                type="button"
                className={`consult-wizard__chip${picked.includes(id) ? " is-selected" : ""}`}
                aria-pressed={picked.includes(id)}
                onClick={() => toggleSituation(id)}
              >
                {MY_SITUATION_BY_ID[id].label}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      {draft.checklistNote ? (
        <div className="consult-context__checklist">
          <p className="consult-context__label">본문에서 표시한 서류</p>
          <p className="consult-context__text">{draft.checklistNote}</p>
          <button type="button" className="consult-context__edit" onClick={() => onChange({ checklistNote: "" })}>
            빼고 보내기
          </button>
        </div>
      ) : null}
    </section>
  );
}

function ContextRow({ label, text, on, onToggle }: { label?: string; text: string; on: boolean; onToggle: () => void }) {
  return (
    <button type="button" className={`consult-context__row${on ? " is-on" : ""}`} aria-pressed={on} onClick={onToggle}>
      <span className={`consult-wizard__tick${on ? " is-on" : ""}`} aria-hidden />
      <span className="consult-context__text">
        {label ? <span className="consult-context__tag">{label}</span> : null}
        {text}
      </span>
    </button>
  );
}
