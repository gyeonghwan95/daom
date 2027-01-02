import Link from "next/link";
import { PageSerpCarousel } from "@/components/carousel/PageSerpCarousel";
import { CostInquiryNote } from "@/components/cta/CostInquiryNote";
import { LectureInquiryForm } from "@/components/lazy/landing-islands";
import { SpeakerAudienceFinder } from "@/components/lectures/SpeakerAudienceFinder";
import { SpeakerHistoryList } from "@/components/lectures/SpeakerHistoryList";
import { SpeakerProfile } from "@/components/lectures/SpeakerProfile";
import { SpeakerClassroom } from "@/components/lectures/speaker/SpeakerClassroom";
import { SpeakerRepeatWall } from "@/components/lectures/speaker/SpeakerRepeatWall";
import { SpeakerStage } from "@/components/lectures/speaker/SpeakerStage";
import { LectureHistoryGrid } from "@/components/lectures/history/LectureHistoryGrid";
import { AboutHeroGallery } from "@/components/profile/AboutHeroGallery";
import { AboutJourney } from "@/components/profile/AboutJourney";
import { AboutProofCount } from "@/components/profile/AboutProofCount";
import { LawyerProfileNav } from "@/components/profile/LawyerProfileNav";
import { FAQAccordion } from "@/components/sections/FAQAccordion";
import { RelatedContentGrid } from "@/components/readability";
import { WarningBox } from "@/components/readability";
import { getLectureHistoryByIds } from "@/data/lectures/history";
import type { LecturePageContent } from "@/lib/lectures/types";
import type { LectureTargetSpec } from "@/lib/lectures/target-types";
import {
  getSpeakerHeroSlides,
  getSpeakerProof,
  getSpeakerRepeatInstitutions,
  getSpeakerSchools,
  getSpeakerYearPhotos,
  getSpeakerYearSummary,
  speakerAudiences,
  speakerCredentialRoles,
  speakerFeaturedHistoryIds,
  speakerJumps,
  speakerLessonPlan,
  speakerProcess,
  speakerStrengths,
} from "@/lib/lectures/speaker-appeal";
import "./speaker/speaker-stage.css";

export function SpeakerIntroPageView({
  content,
  spec,
}: {
  content: LecturePageContent;
  spec: LectureTargetSpec;
}) {
  const slides = getSpeakerHeroSlides();
  const proof = getSpeakerProof();
  const year = getSpeakerYearSummary(2026);
  const featured = getLectureHistoryByIds([...speakerFeaturedHistoryIds]);
  const repeat = getSpeakerRepeatInstitutions(2026);
  const schools = getSpeakerSchools(2026);
  const yearPhotos = getSpeakerYearPhotos(2026);
  const topRepeat = repeat[0];

  return (
    <>
      <LawyerProfileNav />

      {/* 첫 화면은 인주 번짐 사진 공개(InkReveal)를 쓰지 않는다 — 흐르는 사진 띠·배경 없는 인물 사진과 맞지 않는다 */}
      <header className="about-hero speaker-hero speaker-hero--stage" data-no-ink="">
        <div className="speaker-hero__layout">
          <SpeakerStage
            credentials={speakerCredentialRoles}
            yearLine={`2026년 ${year.lectureCount}회 출강 · 기관 ${year.institutionCount}곳${topRepeat ? ` · 한 기관 ${topRepeat.count}회 재섭외` : ""}`}
            priority
          />
          <div className="about-hero__copy speaker-hero__copy">
            <p className="about-kicker">법률·진로 특강 강사</p>
            <h1 className="about-hero__title">{content.h1}</h1>
            <p className="about-hero__lead">현직 법무사이자 교사 자격을 갖춘 강사, 안윤정입니다.</p>
            {/* 네 자격이 더해져 한 강의가 된다 — 자격마다 취득 연월을 함께 적는다 */}
            <ol className="speaker-equation" aria-label="강사 자격">
              {speakerCredentialRoles.map((item, index) => (
                <li key={item.key} data-k={item.key} style={{ "--i": index } as React.CSSProperties}>
                  <strong>{item.name}</strong>
                  <span>{item.since}</span>
                  <small>{item.issuer}</small>
                </li>
              ))}
            </ol>
            <p className="speaker-equation__sum">
              실제 서류로 설명하고, 차시에 맞춰 운영하고, 대상에 맞춰 설계하고, 진로 질문까지 답합니다.
            </p>
            <p className="about-hero__intro speaker-hero__year">
              <strong>2026년 한 해 {year.lectureCount}회 출강</strong>, 이름이 남은 기관 {year.institutionCount}곳
              {topRepeat ? (
                <>
                  {" "}
                  · {topRepeat.label.replace(/^부산광역시\s*/, "")}은 한 해에 <strong>{topRepeat.count}번</strong> 다시
                  불렀습니다
                </>
              ) : null}
              . 고등학교 {schools.length}곳({schools.join("·")})과 도서관·청년·자립지원·창업 과정을 다녀왔습니다.
            </p>
            <div className="about-hero__actions speaker-hero__actions">
              <a href="#lecture-request" className="btn-primary">
                {spec.ctaLabel}
              </a>
              <Link href="/강의이력" className="btn-secondary">
                출강 기록 보기
              </Link>
            </div>
            <p className="about-hero__hint">
              연락처만 남겨 주셔도 강사 프로필과 강의 개요를 보내 드립니다.
            </p>
            <nav className="about-hero__jumps" aria-label="강사소개 바로가기">
              {speakerJumps.map((item) => (
                <a key={item.href} href={item.href}>
                  {item.label}
                </a>
              ))}
            </nav>
          </div>
        </div>
        <ul className="about-proof" aria-label="강사 이력 요약">
          {proof.map((item) => (
            <li key={item.label} className="about-proof__item">
              <a href={item.href} className="about-proof__link">
                <strong>{item.value}</strong>
                <span>{item.label}</span>
                <small>{item.hint}</small>
                <i className="about-proof__chevron" aria-hidden="true">
                  ›
                </i>
              </a>
            </li>
          ))}
        </ul>
        <AboutProofCount />
        {/* 현장 사진 띠 — 첫 화면은 사람·자격·숫자에 두고, 실제 강의실은 그 아래에서 흐른다 */}
        <AboutHeroGallery
          representative={slides.representative}
          appeal={slides.appeal}
        />
      </header>

      <CostInquiryNote variant="intro" />

      <section
        id="audience"
        className="speaker-section section-anchor scroll-mt-[calc(var(--header-height)+1rem)]"
        aria-labelledby="audience-heading"
      >
        <p className="about-kicker">찾는 분에 맞춰</p>
        <h2 id="audience-heading" className="section-heading">
          어떤 강의를 준비하고 계신가요?
        </h2>
        <p className="speaker-section__lead">
          강사를 찾는 이유는 기관마다 다릅니다. 해당하는 대상을 고르면 그 담당자가 먼저 확인하는
          출강 기록과 안내로 바로 이어집니다.
        </p>
        <SpeakerAudienceFinder audiences={speakerAudiences} />
      </section>

      <section
        id="classroom"
        className="speaker-section section-anchor scroll-mt-[calc(var(--header-height)+1rem)]"
        aria-labelledby="classroom-heading"
      >
        <p className="about-kicker">네 자격의 수업</p>
        <h2 id="classroom-heading" className="section-heading">
          강사 한 사람의 네 자격이 한 시간 수업에 모두 담깁니다
        </h2>
        <p className="speaker-section__lead">
          안윤정 강사는 법무사, 중등학교 정교사, 교육학 석사, 직업상담사 자격을 혼자 모두 갖췄습니다.
          그래서 한 수업 안에서 법률 내용은 법무사 실무로, 수업 운영은 교사 자격으로, 대상별 설계는 교육학
          공부로, 진로 질문은 직업상담사 자격으로 채웁니다.
        </p>
        <SpeakerClassroom
          credentials={speakerCredentialRoles}
          steps={speakerLessonPlan}
          sourceHref="/강의이력/namsan-high-school-life-law-2026-12-22"
        />
      </section>

      {yearPhotos.length >= 4 ? (
        <AboutJourney
          id="year-2026"
          photos={yearPhotos}
          total={year.lectureCount}
          kicker={`2026년 출강 ${yearPhotos[0].year}–${yearPhotos[yearPhotos.length - 1].year}`}
          title="2026년, 강의실에서 보낸 한 해"
          lead="1월 청년 전세 교육부터 12월 부산광역시교육청 직원 특강까지, 실제 강의 현장 사진입니다. 넘겨 보시고 가운데 사진을 누르면 그날의 기록으로 이어집니다."
          endHref="/강의이력"
          endLabel="회 확인된 2026년 출강 전체 보기"
          tickLabel="달별로 넘기기"
        />
      ) : null}

      <section
        id="repeat"
        className="speaker-section section-anchor scroll-mt-[calc(var(--header-height)+1rem)]"
        aria-labelledby="repeat-heading"
      >
        <p className="about-kicker">다시 부른 기관</p>
        <h2 id="repeat-heading" className="section-heading">
          한 번 부른 기관이 같은 해에 다시 불렀습니다
        </h2>
        <p className="speaker-section__lead">
          섭외 담당자가 가장 먼저 묻는 것은 &ldquo;다른 기관은 어땠나요&rdquo;입니다. 2026년에 두 번 이상 다시 섭외한
          기관과, 이어서 맡은 주제입니다.
        </p>
        <SpeakerRepeatWall items={repeat} schools={schools} />
      </section>

      <section
        id="credentials"
        className="speaker-section section-anchor scroll-mt-[calc(var(--header-height)+1rem)]"
        aria-labelledby="credentials-heading"
      >
        <span id="speaker-card" className="section-anchor scroll-mt-[calc(var(--header-height)+1rem)]" aria-hidden="true" />
        <p className="about-kicker">강사 카드·범위</p>
        <h2 id="credentials-heading" className="section-heading">
          강사 카드와 강의 범위
        </h2>
        <SpeakerProfile
          showPrint
          showPortrait
          focusNote={`2026년 확인 출강 ${year.lectureCount}회 · 기관 ${year.institutionCount}곳. 학교 진로특강과 고3 생활법률·부동산 교육, 도서관·청년·자립지원·창업 과정 기록을 함께 확인하실 수 있습니다.`}
        />
        <div className="speaker-scope">
          <h3>다루지 않는 범위</h3>
          <ul>
            {spec.scopeExclusions.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </section>


      <section
        id="history"
        className="speaker-section section-anchor scroll-mt-[calc(var(--header-height)+1rem)]"
        aria-labelledby="history-heading"
      >
        <div className="speaker-section__head">
          <div>
            <p className="about-kicker">실제 현장</p>
            <h2 id="history-heading" className="section-heading">
              2026년 확인된 출강 기록
            </h2>
          </div>
          <Link href="/강의이력" className="speaker-section__more">
            전체 이력 보기
          </Link>
        </div>
        <p className="speaker-section__lead">
          2026년 한 해 동안 확인된 출강은 {year.lectureCount}회, 이름이 남은 기관은{" "}
          {year.institutionCount}곳입니다. {year.cities.join("·")}에서 학교·도서관·청년·자립지원·창업
          기관에 다녀왔습니다. {spec.evidenceIntro}
        </p>
        <LectureHistoryGrid items={featured} />
        <div className="mt-5">
          <SpeakerHistoryList title="최근 출강 목록" limit={10} />
        </div>
      </section>

      <section
        id="strengths"
        className="speaker-section section-anchor scroll-mt-[calc(var(--header-height)+1rem)]"
        aria-labelledby="strengths-heading"
      >
        <p className="about-kicker">강사로서의 차이</p>
        <h2 id="strengths-heading" className="section-heading">
          섭외 담당자가 확인하는 강점
        </h2>
        <ul className="speaker-strengths">
          {speakerStrengths.map((item, index) => (
            <li key={item.title}>
              <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
              <small>{item.proof}</small>
            </li>
          ))}
        </ul>
      </section>

      <section
        id="process"
        className="about-how section-anchor scroll-mt-[calc(var(--header-height)+1rem)]"
        aria-labelledby="process-heading"
      >
        <p className="about-kicker">섭외하실 때</p>
        <h2 id="process-heading" className="section-heading">
          강의를 맡기시면 이렇게 진행합니다
        </h2>
        <ol className="about-how__steps">
          {speakerProcess.map((item) => (
            <li key={item.step} className="about-how__step">
              <span className="about-how__num" aria-hidden>
                {item.step}
              </span>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section
        id="curricula"
        className="speaker-section section-anchor scroll-mt-[calc(var(--header-height)+1rem)]"
        aria-labelledby="curricula-heading"
      >
        <p className="about-kicker">시간별 구성</p>
        <h2 id="curricula-heading" className="section-heading">
          바로 검토할 수 있는 강의 예시
        </h2>
        <p className="speaker-section__lead">{spec.curriculumIntro}</p>
        <div className="speaker-curricula">
          {spec.curricula.map((item) => (
            <article key={item.length}>
              <p>{item.length}</p>
              <h3>{item.title}</h3>
              <span>{item.fit}</span>
              <ol>
                {item.outline.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ol>
            </article>
          ))}
        </div>
      </section>

      <section
        id="region"
        className="speaker-section section-anchor scroll-mt-[calc(var(--header-height)+1rem)]"
        aria-labelledby="region-heading"
      >
        <p className="about-kicker">진행 방식</p>
        <h2 id="region-heading" className="section-heading">
          지역에 따른 출강 기준
        </h2>
        <p className="speaker-section__lead">{spec.selectorIntro}</p>
        <ul className="speaker-regions">
          {spec.selectors?.map((item) => (
            <li key={item.title}>
              {item.href ? (
                <Link href={item.href}>
                  <strong>{item.title}</strong>
                  <span>{item.description}</span>
                </Link>
              ) : (
                <div>
                  <strong>{item.title}</strong>
                  <span>{item.description}</span>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>


      <section
        id="profile"
        className="speaker-section section-anchor scroll-mt-[calc(var(--header-height)+1rem)]"
        aria-labelledby="profile-heading"
      >
        <p className="about-kicker">결재 서류</p>
        <h2 id="profile-heading" className="section-heading">
          강사 프로필·강의계획서
        </h2>
        <ul className="speaker-docs">
          {spec.profileGuide.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>

      <section
        id="lecture-request"
        className="speaker-section section-anchor scroll-mt-[calc(var(--header-height)+1rem)]"
        aria-labelledby="request-heading"
      >
        <p className="about-kicker">문의</p>
        <h2 id="request-heading" className="section-heading">
          {spec.ctaLabel}
        </h2>
        <p className="speaker-section__lead">{spec.ctaNote}</p>
        <LectureInquiryForm
          variant="target"
          heading={spec.ctaLabel}
          defaultTopic={spec.inquiryTopic}
          defaultAudience={spec.inquiryAudience}
        />
      </section>

      <section
        id="faq"
        className="speaker-section section-anchor scroll-mt-[calc(var(--header-height)+1rem)]"
        aria-labelledby="faq-heading"
      >
        <h2 id="faq-heading" className="section-heading">
          자주 묻는 질문
        </h2>
        <FAQAccordion items={content.faqs} />
      </section>

      <PageSerpCarousel path={spec.path} />

      <section className="speaker-section" aria-labelledby="related-heading">
        <h2 id="related-heading" className="section-heading">
          함께 보는 강의 안내
        </h2>
        <RelatedContentGrid links={spec.related} variant="cards" />
      </section>

      {content.disclaimer ? (
        <WarningBox title="안내 범위">
          <p>{content.disclaimer}</p>
        </WarningBox>
      ) : null}
    </>
  );
}
