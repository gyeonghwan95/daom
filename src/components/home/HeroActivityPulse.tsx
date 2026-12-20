import Link from "next/link";
import { CountUp } from "@/components/motion/CountUp";
import { getActivityPulse } from "@/lib/activity-orbit";
import { getHomeTrustStats } from "@/lib/about-appeal";

/** 숫자 띠에서 활동을 보여 주는 칸만(자격·후기는 두 번째 화면에) */
const PULSE_HREFS = ["/강의이력", "/about#appointments", "/media#press"];

function splitValue(value: string): { num: number | null; unit: string } {
  const match = value.match(/^(\d+)(.*)$/);
  return match ? { num: Number(match[1]), unit: match[2] } : { num: null, unit: value };
}

/**
 * 첫 화면 '활동 기록' 패널 — 데스크톱은 영상 위 오른쪽 유리판, 휴대폰은 영상 바로 아래 띠.
 * 숫자는 /about 연도별 활동·신뢰 숫자 띠와 같은 기록에서 계산하고, 최근 기록 이름이 한 줄씩 바뀐다.
 */
export function HeroActivityPulse() {
  const pulse = getActivityPulse(5);
  const stats = getHomeTrustStats().filter((item) => PULSE_HREFS.includes(item.href));

  return (
    <aside className="hero-pulse" aria-label={`${pulse.year}년 활동 기록 요약`}>
      <Link href="/about#timeline" className="hero-pulse__main">
        <span className="hero-pulse__live">
          <span className="hero-pulse__dot" aria-hidden="true" />
          {pulse.year}년 활동 기록
        </span>
        <span className="hero-pulse__big">
          <CountUp value={pulse.yearCount} />
          <span className="hero-pulse__unit">건</span>
        </span>
        <span className="hero-pulse__go">연도별 기록 보기 →</span>
      </Link>

      <ul className="hero-pulse__stats">
        {stats.map((item) => {
          const { num, unit } = splitValue(item.value);
          return (
            <li key={item.href}>
              <Link href={item.href} className="hero-pulse__stat">
                <span className="hero-pulse__stat-value">
                  {num === null ? unit : <><CountUp value={num} />{unit}</>}
                </span>
                <span className="hero-pulse__stat-label">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="hero-pulse__feed" aria-label="최근 기록">
        <ol className="hero-pulse__feed-track" style={{ ["--feed-count" as string]: pulse.recent.length }}>
          {pulse.recent.map((entry) => (
            <li key={entry.key} className="hero-pulse__feed-item">
              <span className="hero-pulse__feed-date">{entry.date}</span>
              <span className="hero-pulse__feed-kind">{entry.kindLabel}</span>
              <span className="hero-pulse__feed-title">{entry.title}</span>
            </li>
          ))}
        </ol>
      </div>
    </aside>
  );
}
