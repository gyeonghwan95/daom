import Link from "next/link";
import { CountUp } from "@/components/motion/CountUp";
import { getActivityPulse } from "@/lib/activity-orbit";
import { getHomeTrustStats } from "@/lib/about-appeal";

/** 숫자 띠에서 활동을 보여 주는 칸만(자격·후기는 두 번째 화면에) */
const PULSE_HREFS = ["/강의이력", "/about#appointments", "/media#press"];

/**
 * 첫 장면 '올해 활동 기록' — 데스크톱은 영상 위 오른쪽 위 유리판, 휴대폰은 사진 띠 위 한 줄.
 * 숫자는 /about 연도별 활동·신뢰 숫자 띠와 같은 기록에서 계산한다. 칸마다 근거 링크는 두 번째 화면 숫자 띠가 맡고,
 * 여기는 링크 하나(연도별 기록)만 둔다. 아래 줄은 최근 기록 이름이 한 줄씩 바뀐다.
 */
export function HeroActivityPulse() {
  const pulse = getActivityPulse(5);
  const stats = getHomeTrustStats().filter((item) => PULSE_HREFS.includes(item.href));

  return (
    <Link href="/about#timeline" className="scene-pulse" aria-label={`${pulse.year}년 활동 기록 ${pulse.yearCount}건 — 연도별 기록 보기`}>
      <span className="scene-pulse__head" aria-hidden="true">
        <span className="scene-pulse__live">
          <span className="scene-pulse__dot" />
          {pulse.year}년 활동 기록
        </span>
        <span className="scene-pulse__big">
          <CountUp value={pulse.yearCount} />
          <span className="scene-pulse__unit">건</span>
        </span>
      </span>
      <span className="scene-pulse__stats" aria-hidden="true">
        {stats.map((item) => (
          <span key={item.href} className="scene-pulse__stat">
            <span className="scene-pulse__stat-label">{item.label}</span>
            <span className="scene-pulse__stat-value">{item.value}</span>
          </span>
        ))}
      </span>
      <span className="scene-pulse__feed" aria-hidden="true">
        <span className="scene-pulse__feed-track" style={{ ["--feed-count" as string]: pulse.recent.length }}>
          {pulse.recent.map((entry) => (
            <span key={entry.key} className="scene-pulse__feed-item">
              <span className="scene-pulse__feed-date">{entry.date}</span>
              <span className="scene-pulse__feed-kind">{entry.kindLabel}</span>
              <span className="scene-pulse__feed-title">{entry.title}</span>
            </span>
          ))}
        </span>
      </span>
      <span className="scene-pulse__go" aria-hidden="true">
        연도별 기록 보기 →
      </span>
    </Link>
  );
}
