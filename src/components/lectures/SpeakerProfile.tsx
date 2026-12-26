import {
  getLawyerAppointments,
  getLawyerQualifications,
  lawyerProfileMeta,
} from "@/lib/lawyer-profile";
import { PrintProfileButton } from "@/components/lectures/PrintProfileButton";
import { SpeakerIdCard } from "@/components/lectures/speaker/SpeakerIdCard";
import { TextLink } from "@/components/ui/TextLink";
import {
  getSpeakerYearSummary,
  speakerCredentialHighlights,
  speakerCredentialRoles,
} from "@/lib/lectures/speaker-appeal";

type SpeakerProfileProps = {
  showPrint?: boolean;
  compact?: boolean;
  /** 페이지별 강조 문구 — 확인된 사실만 */
  focusNote?: string;
  /** 강사소개 패널에 강사 카드(배경 없는 스튜디오 사진·뒤집으면 자격 연월)를 넣습니다. */
  showPortrait?: boolean;
};

/**
 * 기관 담당자용 강사 프로필 요약.
 * 프로젝트에서 확인된 자격·위촉·출강 범위만 표시합니다.
 */
export function SpeakerProfile({
  showPrint = true,
  compact = false,
  focusNote,
  showPortrait = false,
}: SpeakerProfileProps) {
  const qualifications = getLawyerQualifications().slice(0, compact ? 4 : 8);
  const appointments = getLawyerAppointments().slice(0, 3);
  const year = getSpeakerYearSummary(2026);

  return (
    <section
      className={`lecture-speaker-profile space-y-5 rounded-2xl border border-navy/10 bg-cream/40 p-5 md:p-6${
        showPortrait ? " speaker-profile-panel" : ""
      }`}
      aria-labelledby="speaker-profile-heading"
    >
      <div
        className={
          showPortrait
            ? "speaker-profile-panel__identity"
            : "flex flex-wrap items-start justify-between gap-3"
        }
      >
        {showPortrait ? (
          <SpeakerIdCard credentials={speakerCredentialRoles} year={year} />
        ) : null}
        <div className="speaker-profile-panel__copy">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm text-navy/70">{lawyerProfileMeta.organization}</p>
              <h3
                id="speaker-profile-heading"
                className="text-xl font-bold text-navy md:text-2xl"
              >
                {lawyerProfileMeta.fullTitle}
              </h3>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-navy/75 md:text-base">
                {showPortrait
                  ? "현직 법무사이면서 중등학교 정교사 2급, 교육대학원 석사, 직업상담사 2급을 갖추고 법률·진로 특강을 진행합니다. 확인된 기관 출강 이력과 대상별 커리큘럼 구성 경험을 중심으로 안내합니다."
                  : "현직 법무사로서 법률 실무를 바탕으로 교육합니다. 확인된 기관 출강 이력과 대상별 커리큘럼 구성 경험을 중심으로 안내하며, 사건 상담용 경력 전체를 나열하지 않습니다."}
              </p>
              {focusNote ? (
                <p className="mt-2 text-sm leading-relaxed text-navy/70">
                  {focusNote}
                </p>
              ) : null}
            </div>
            {showPrint ? <PrintProfileButton /> : null}
          </div>

          {showPortrait ? (
            <>
              <ul className="speaker-profile-panel__credentials">
                {speakerCredentialHighlights.map((item) => (
                  <li key={item.name}>
                    <strong>{item.name}</strong>
                    <span>{item.detail}</span>
                  </li>
                ))}
              </ul>
              <ul className="speaker-profile-panel__year" aria-label="2026년 출강 요약">
                <li>
                  <strong>{year.lectureCount}회</strong>
                  <span>2026년 확인 출강</span>
                </li>
                <li>
                  <strong>{year.institutionCount}곳</strong>
                  <span>2026년 출강 기관</span>
                </li>
                <li>
                  <strong>{year.cities.join("·")}</strong>
                  <span>2026년 출강 지역</span>
                </li>
              </ul>
            </>
          ) : null}
        </div>
      </div>

      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="card-static px-4 py-3">
          <dt className="text-xs font-semibold tracking-wide text-navy/70">
            출강지역
          </dt>
          <dd className="mt-1 text-sm font-medium text-navy">
            부산 중심 · 인근·온라인 협의
          </dd>
        </div>
        <div className="card-static px-4 py-3">
          <dt className="text-xs font-semibold tracking-wide text-navy/70">
            주요 대상
          </dt>
          <dd className="mt-1 text-sm font-medium text-navy">
            {showPortrait
              ? "학생 · 청년 · 시민 · 창업자 · 종사자 · 임직원"
              : "청년 · 시민 · 창업자 · 종사자 · 임직원"}
          </dd>
        </div>
        <div className="card-static px-4 py-3">
          <dt className="text-xs font-semibold tracking-wide text-navy/70">
            기본 강의시간
          </dt>
          <dd className="mt-1 text-sm font-medium text-navy">
            60분 · 90~120분 · 3~4시간(협의)
          </dd>
        </div>
        <div className="card-static px-4 py-3">
          <dt className="text-xs font-semibold tracking-wide text-navy/70">
            온라인
          </dt>
          <dd className="mt-1 text-sm font-medium text-navy">협의 가능</dd>
        </div>
        <div className="card-static px-4 py-3">
          <dt className="text-xs font-semibold tracking-wide text-navy/70">
            프로필·계획서
          </dt>
          <dd className="mt-1 text-sm font-medium text-navy">요청 시 제공</dd>
        </div>
        <div className="card-static px-4 py-3">
          <dt className="text-xs font-semibold tracking-wide text-navy/70">
            일정 문의
          </dt>
          <dd className="mt-1 text-sm font-medium text-navy">
            <TextLink href="/강의문의">
              강의문의로 희망일 확인
            </TextLink>
          </dd>
        </div>
      </dl>

      {!compact ? (
        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <p className="text-sm font-semibold text-navy">주요 자격</p>
            <ul className="mt-2 space-y-1.5 text-sm text-navy/75">
              {qualifications.map((item) => (
                <li key={item.name}>· {item.name}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold text-navy">확인된 위촉·자문(일부)</p>
            <ul className="mt-2 space-y-1.5 text-sm text-navy/75">
              {appointments.map((item) => (
                <li key={item.title}>
                  · {item.title}
                  {item.organization ? ` · ${item.organization}` : ""}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-navy/70">
              상세 이력은{" "}
              <TextLink href="/강의이력">
                강의 이력
              </TextLink>
              ·{" "}
              <TextLink href="/강사소개">
                강사 소개
              </TextLink>
              에서 확인하세요.
            </p>
          </div>
        </div>
      ) : null}
    </section>
  );
}
