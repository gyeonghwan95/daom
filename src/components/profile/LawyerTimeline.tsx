import Link from "next/link";
import { Disclosure } from "@/components/ui/Disclosure";
import {
  TIMELINE_KIND_LABEL,
  TIMELINE_KIND_ORDER,
  countKinds,
  getLawyerTimeline,
  groupLawyerTimeline,
  type TimelineEntry,
} from "@/lib/lawyer-timeline";

/** 한 해에 처음부터 보여 줄 줄 수. 나머지는 "더 보기"에 접어 두되 HTML에는 남긴다 */
const VISIBLE_PER_GROUP = 6;

/** 소개 페이지 안의 근거는 같은 페이지 위치로 잇는다(페이지를 다시 불러오지 않게) */
function localizeHref(href: string, currentPath: string): string {
  const prefix = `${currentPath}#`;
  return href.startsWith(prefix) ? href.slice(currentPath.length) : href;
}

function TimelineItem({ entry, currentPath }: { entry: TimelineEntry; currentPath: string }) {
  const body = (
    <>
      <span className="tl-item__meta">
        <span className="tl-item__date">{entry.dateLabel}</span>
        <span className="tl-item__kind">{TIMELINE_KIND_LABEL[entry.kind]}</span>
      </span>
      <span className="tl-item__title">{entry.title}</span>
      {entry.detail ? <span className="tl-item__detail">{entry.detail}</span> : null}
    </>
  );

  return (
    <li className={`tl-item tl-item--${entry.kind}`}>
      {entry.href ? (
        <Link href={localizeHref(entry.href, currentPath)} className="tl-item__card tl-item__card--link">
          {body}
          <span className="tl-item__chevron" aria-hidden="true">
            ›
          </span>
        </Link>
      ) : (
        <div className="tl-item__card">{body}</div>
      )}
    </li>
  );
}

/**
 * 연도별 활동 기록 — 자격·수상·공공 위촉·강의·언론·지역 활동을 한 줄씩 날짜순으로 보여 준다.
 * 한 해 첫 6줄만 펼쳐 두고 나머지는 접는다. 각 줄은 근거 기록(기사·강의 기록·위촉 안내)으로 이어진다.
 */
export function LawyerTimeline({ currentPath = "/about" }: { currentPath?: string }) {
  const entries = getLawyerTimeline();
  const groups = groupLawyerTimeline(entries);
  const totals = countKinds(entries);

  return (
    <section
      id="timeline"
      aria-labelledby="timeline-heading"
      className="about-timeline section-anchor scroll-mt-[calc(var(--header-height)+1rem)]"
    >
      <p className="about-kicker">활동 연혁</p>
      <h2 id="timeline-heading" className="section-heading">
        연도별 활동 기록 {entries.length}건
      </h2>
      <p className="about-timeline__lead">
        자격 취득부터 공공 위원 위촉, 학교·기관 강의, 언론 보도까지 날짜순으로 모았습니다. 줄을 누르면 위촉 안내·강의
        기록·기사 원문으로 이어집니다.
      </p>

      <ul className="about-timeline__legend" aria-label="분야별 색 구분">
        {TIMELINE_KIND_ORDER.filter((kind) => totals[kind]).map((kind) => (
          <li key={kind} className={`tl-legend tl-legend--${kind}`}>
            <span className="tl-legend__dot" aria-hidden="true" />
            {TIMELINE_KIND_LABEL[kind]}
          </li>
        ))}
      </ul>

      <ol className="tl">
        {groups.map((group) => {
          const visible = group.entries.slice(0, VISIBLE_PER_GROUP);
          const rest = group.entries.slice(VISIBLE_PER_GROUP);
          return (
            <li key={group.label} className="tl-group">
              <div className="tl-group__head">
                <h3 className={group.label.includes("–") ? "tl-group__year tl-group__year--range" : "tl-group__year"}>
                  {group.label}
                </h3>
                <p className="tl-group__count">{group.entries.length}건</p>
              </div>
              <div className="tl-group__body">
                <ol className="tl-list">
                  {visible.map((entry) => (
                    <TimelineItem key={entry.key} entry={entry} currentPath={currentPath} />
                  ))}
                </ol>
                {rest.length > 0 ? (
                  <Disclosure
                    summary={`${group.label}년 기록 더 보기`}
                    count={rest.length}
                    className="tl-more"
                  >
                    <ol className="tl-list">
                      {rest.map((entry) => (
                        <TimelineItem key={entry.key} entry={entry} currentPath={currentPath} />
                      ))}
                    </ol>
                  </Disclosure>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
