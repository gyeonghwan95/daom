"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useState } from "react";
import { trackB2BEvent } from "@/lib/analytics/track-b2b";
import {
  EVENT_PLAN_EVENT,
  EVENT_STAGES,
  buildEventFlow,
  buildEventPlanText,
  getEventStage,
  type EventLength,
  type EventPlanDetail,
  type EventStageId,
} from "@/lib/lectures/event-plan";

/**
 * 행사 기획안 만들기 — 무대·주제·시간을 고르면 결재에 올릴 한 장이 바로 나온다.
 * 처음 화면(서버 HTML)에도 그 페이지에 맞는 기획안 한 장이 완성된 채로 보인다.
 */
export function EventPlanner({ stage: initial }: { stage: EventStageId }) {
  const id = useId();
  const [stageId, setStageId] = useState<EventStageId>(initial);
  const [topicIndex, setTopicIndex] = useState(0);
  const [picked, setPicked] = useState<EventLength>(60);
  const [copied, setCopied] = useState(false);
  const [sent, setSent] = useState(false);

  const stage = getEventStage(stageId);
  const topic = stage.topics[topicIndex] ?? stage.topics[0];
  const length = stage.lengths.includes(picked) ? picked : stage.lengths[0];
  const flow = buildEventFlow(stage, topic, length);
  const text = buildEventPlanText(stage, topic, length);

  function change(update: () => void) {
    setCopied(false);
    setSent(false);
    update();
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  function ask() {
    trackB2BEvent("lecture_inquiry_start", {
      source_page: window.location.pathname,
      category: "LECTURE",
      lectureIntent: stage.label,
      placement: "event_planner",
    });
    window.dispatchEvent(
      new CustomEvent<EventPlanDetail>(EVENT_PLAN_EVENT, { detail: { memo: text } }),
    );
    setSent(true);
    document.getElementById("inquiry")?.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  const chip = (active: boolean) =>
    `event-planner__pick rounded-xl border px-3.5 py-2 text-left text-sm font-semibold transition-colors ${
      active
        ? "border-navy bg-navy text-white"
        : "border-navy/20 bg-white text-navy hover:border-navy/50 hover:bg-beige/40"
    }`;

  return (
    <div className="event-planner">
      <div className="event-planner__choices">
        <fieldset>
          <legend>어떤 자리인가요?</legend>
          <div className="flex flex-wrap gap-2">
            {EVENT_STAGES.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={item.id === stageId}
                onClick={() => change(() => { setStageId(item.id); setTopicIndex(0); })}
                className={chip(item.id === stageId)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>어떤 이야기가 필요한가요?</legend>
          <div className="grid gap-2">
            {stage.topics.map((item, i) => (
              <button
                key={item.title}
                type="button"
                aria-pressed={i === topicIndex}
                onClick={() => change(() => setTopicIndex(i))}
                className={chip(i === topicIndex)}
              >
                {item.title}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>몇 분인가요?</legend>
          <div className="flex flex-wrap gap-2">
            {stage.lengths.map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={item === length}
                onClick={() => change(() => setPicked(item))}
                className={chip(item === length)}
              >
                {item}분
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <article className="event-planner__sheet" aria-labelledby={`${id}-title`} aria-live="polite">
        <div className="event-planner__photo">
          <Image src={stage.proof.photo} alt={stage.proof.alt} fill sizes="(max-width:1024px) 100vw, 560px" className="object-cover" />
          <Link href={stage.proof.href} className="event-planner__proof">
            <span>실제 강의</span>
            {stage.proof.title}
            <small>{stage.proof.detail} →</small>
          </Link>
        </div>
        <div className="event-planner__body">
          <p className="event-planner__kicker">{stage.label} · {length}분 기획안</p>
          <h3 id={`${id}-title`}>{topic.title}</h3>
          <p className="event-planner__meta">{stage.size}</p>
          <ol className="event-planner__flow">
            {flow.map((row) => (
              <li key={row.text}>
                <b>{row.minutes}분</b>
                <span>{row.text}</span>
              </li>
            ))}
          </ol>
          <p className="event-planner__setup"><b>준비해 주실 것</b> {stage.setup}</p>
          {stage.note ? <p className="event-planner__note">{stage.note}</p> : null}
          <div className="event-planner__actions">
            <button type="button" onClick={ask} className="btn-primary">
              이 기획안으로 문의하기
            </button>
            <button type="button" onClick={copy} className="btn-secondary">
              {copied ? "복사했습니다" : "기획안 복사"}
            </button>
          </div>
          <p className="event-planner__after" role="status">
            {sent
              ? "아래 문의 칸에 기획안을 적어 두었습니다. 연락처만 남겨 주세요."
              : "순서와 시간은 행사에 맞춰 다시 짭니다. 결재 문서나 메신저에 그대로 붙여 쓰셔도 됩니다."}
          </p>
        </div>
      </article>
    </div>
  );
}
