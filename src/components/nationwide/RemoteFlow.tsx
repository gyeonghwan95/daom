"use client";

import { useEffect, useRef, useState } from "react";

/**
 * "부산에 오지 않아도" — 서류가 집에서 사무소를 거쳐 등기소·법원으로 가고, 결과가 돌아오는 길을 그림으로 보여 준다.
 * 화면에 들어오면 한 번: 단계가 차례로 켜지고, 단계 사이 선을 따라 서류가 건너간다. 마지막 단계에 완료 표시.
 *
 * 문구는 이 사이트의 비대면 안내에 이미 있는 사실만 쓴다(전화·카카오톡 상담, 사진·우편·전자 방식 전달,
 * 관할·비용·서류 먼저 안내, 법정 관할 법원·등기소에 신청, 완료 안내와 서류 반환). 방문이 필요한 경우의 고지는
 * 패널 아래 문구가 그대로 맡는다. 움직임 줄이기면 처음부터 모두 켜진 그림이다.
 */
const STEPS = [
  { title: "상황 알리기", body: "전화·카카오톡·네이버 톡톡으로 지역·업무·일정을 알려 주세요", icon: "chat" },
  { title: "서류 보내기", body: "사진·전자파일·우편 중 편한 방식으로 보냅니다", icon: "send" },
  { title: "법무사 확인", body: "관할·비용·준비서류를 먼저 안내합니다", icon: "check" },
  { title: "관할에 신청", body: "사건별 법정 관할 법원·등기소에 신청합니다", icon: "court" },
  { title: "완료·반환", body: "완료 결과를 알려 드리고 서류를 돌려드립니다", icon: "done" },
] as const;

function Icon({ name }: { name: (typeof STEPS)[number]["icon"] }) {
  switch (name) {
    case "chat":
      return <path d="M5 6.5h14a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5h-7l-4 3v-3H5A1.5 1.5 0 0 1 3.5 15V8A1.5 1.5 0 0 1 5 6.5ZM8 11.5h.01M12 11.5h.01M16 11.5h.01" />;
    case "send":
      return <path d="M7 3.5h7l4 4v13H7zM14 3.5v4h4M9.5 12h6M9.5 15.5h6" />;
    case "check":
      return <path d="M6 3.5h9l3 3v14H6zM9 12.5l2.2 2.2 4.3-4.4" />;
    case "court":
      return <path d="M4 9.5 12 5l8 4.5M5.5 10v7M9.5 10v7M14.5 10v7M18.5 10v7M3.5 19.5h17" />;
    case "done":
      return <path d="M4 7.5h16v11H4zM4 8l8 6 8-6M15.5 3.5 17 5l3-3" />;
  }
}

export function RemoteFlow({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setPlaying(true);
          io.disconnect();
        }
      },
      { threshold: 0.45 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    // 바깥 div는 폭 기준(container) — 넓은 패널에서는 가로, 좁으면 세로로 그린다
    <div ref={ref} className={`remote-flow ${playing ? "is-playing" : ""} ${className}`.trim()}>
    <ol className="remote-flow__list" aria-label="방문 없이 진행하는 순서">
      {STEPS.map((step, index) => (
        <li key={step.title} className="remote-flow__step" style={{ ["--i" as string]: index }}>
          <span className="remote-flow__node" aria-hidden>
            <svg viewBox="0 0 24 24" focusable="false">
              <Icon name={step.icon} />
            </svg>
          </span>
          {index < STEPS.length - 1 ? (
            <span className="remote-flow__link" aria-hidden>
              <span className="remote-flow__paper" />
            </span>
          ) : null}
          <span className="remote-flow__text">
            <span className="remote-flow__title">
              <span className="remote-flow__no">{index + 1}</span>
              {step.title}
            </span>
            <span className="remote-flow__body">{step.body}</span>
          </span>
        </li>
      ))}
    </ol>
    </div>
  );
}
