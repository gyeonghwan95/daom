import type { ReactNode } from "react";
import { ChecklistBox, InfoCard, ProseParagraphs, StepTimeline, WarningBox } from "@/components/readability";
import { RecordZoom } from "@/components/trust/RecordZoom";
import { RegistryChange } from "@/components/trust/RegistryChange";
import { CASE_RESULT_NOTICE } from "@/lib/service-conversion/copy";
import { WORK_RECORDS, workRecordSrc, type WorkRecord } from "@/data/seo/work-records";
import { GU_OFFICE_PHOTOS, REGISTRY_PHOTOS } from "@/lib/geo/busan-office-photos";
import { resolvePlace, type CaseFilePlaceMode } from "@/lib/case-file/kinds";
import { optimizedImageSrc, optimizedSrcSet } from "@/lib/image-variants";
import { encodePublicSrc } from "@/lib/encode-public-src";
import type { CaseRecord } from "@/lib/cases/types";
import { CaseStoryStage } from "./CaseStoryStage";

type Photo = { src: string; srcSet?: string; alt: string; caption: string };

function sitePhoto(src: string, alt: string, caption: string): Photo {
  const encoded = encodePublicSrc(src);
  return { src: optimizedImageSrc(encoded, 960), srcSet: optimizedSrcSet(encoded), alt, caption };
}

function cardPhoto(record: WorkRecord): Photo {
  return {
    src: encodePublicSrc(workRecordSrc(record.file)),
    alt: `${record.caption}(다옴법무사사무소 실제 업무, 개인정보 가림)`,
    caption: record.caption,
  };
}

function PhotoScene({ photo, kicker, big }: { photo: Photo; kicker: string; big?: string }) {
  return (
    <figure className="case-scene case-scene--photo">
      {/* eslint-disable-next-line @next/next/no-img-element -- 빌드 때 만든 WebP 파생본·1:1 업무 카드를 그대로 쓴다 */}
      <img src={photo.src} srcSet={photo.srcSet} sizes="(min-width: 64rem) 24rem, 92vw" alt={photo.alt} loading="lazy" decoding="async" />
      <figcaption className="case-scene__caption">
        <span className="case-scene__kicker">{kicker}</span>
        {big ? <strong className="case-scene__big">{big}</strong> : null}
        <span className="case-scene__text">{photo.caption}</span>
      </figcaption>
    </figure>
  );
}

function CourtScene({ kicker, name, address, note }: { kicker: string; name: string; address?: string; note: string }) {
  return (
    <div className="case-scene case-scene--court">
      <svg viewBox="0 0 120 96" aria-hidden="true" className="case-scene__court-icon">
        <path d="M60 8 12 30v6h96v-6L60 8Z" />
        <path d="M22 42h9v34h-9zM43 42h9v34h-9zM68 42h9v34h-9zM89 42h9v34h-9z" />
        <path d="M12 80h96v8H12z" />
      </svg>
      <span className="case-scene__kicker">{kicker}</span>
      <strong className="case-scene__big">{name}</strong>
      {address ? <span className="case-scene__text">{address}</span> : null}
      <span className="case-scene__text case-scene__text--muted">{note}</span>
    </div>
  );
}

/** 쟁점 장면 — 검토 메모 종이에 쟁점 수만큼 줄이 긋고 형광펜이 지나간다(글은 오른쪽 본문에 있다) */
function MemoScene({ count }: { count: number }) {
  return (
    <div className="case-scene case-scene--memo" data-paper="tilt">
      <span className="case-scene__kicker">검토 메모</span>
      <strong className="case-scene__big">쟁점 {count}가지</strong>
      <ol className="case-scene__memo" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
          <li key={i} style={{ ["--i" as string]: i }}>
            <span className="case-scene__memo-no">{i + 1}</span>
            <span className="case-scene__memo-line" />
          </li>
        ))}
      </ol>
      <span className="case-scene__text case-scene__text--muted">등기부·가족관계 서류로 하나씩 확인했습니다</span>
    </div>
  );
}

/** 준비서류 장면 — 서류 수만큼 종이가 부채꼴로 펼쳐진다 */
function StackScene({ count }: { count: number }) {
  const shown = Math.min(count, 6);
  return (
    <div className="case-scene case-scene--stack">
      <div className="case-scene__sheets" aria-hidden="true" style={{ ["--n" as string]: shown }}>
        {Array.from({ length: shown }, (_, i) => (
          <span key={i} className="case-scene__sheet" style={{ ["--i" as string]: i }}>
            <span />
            <span />
            <span />
          </span>
        ))}
      </div>
      <span className="case-scene__kicker">준비한 서류</span>
      <strong className="case-scene__big">{count}가지</strong>
      <span className="case-scene__text case-scene__text--muted">서류 목록에서 가진 것을 눌러 표시해 보세요</span>
    </div>
  );
}

function ResultScene({ record, stamp, region }: { record: WorkRecord | null; stamp: string; region: string }) {
  return (
    <div className="case-scene case-scene--result">
      {record ? (
        <div className="case-scene__doc" data-paper="tilt">
          <RecordZoom
            variant="thumb"
            src={encodePublicSrc(workRecordSrc(record.file))}
            alt={`${record.caption}(다옴법무사사무소 실제 업무, 개인정보 가림)`}
            label={record.caption}
            className="case-scene__doc-photo"
            imgClassName="case-scene__doc-img"
          />
        </div>
      ) : (
        <div className="case-scene__doc case-scene__doc--blank" data-paper="tilt" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </div>
      )}
      <span className="case-scene__stamp" aria-hidden="true">
        <span>{stamp}</span>
      </span>
      <span className="case-scene__kicker">결과</span>
      <span className="case-scene__text">{record ? record.caption : `${region} 사건 정리`}</span>
    </div>
  );
}

/**
 * 결과 장면에 올릴 실제 서류 — 사례마다 사진 속 서류가 그 사건 결과와 같은 업무일 때만(아니면 빈 종이).
 * 예: 개인회생 사례에 파산·면책 서류, 한정승인 사례에 상속포기 심판문을 붙이지 않는다.
 */
const RESULT_RECORDS: [RegExp, WorkRecord][] = [
  [/inheritance-registration|land-inheritance/, WORK_RECORDS.inheritanceDone],
  [/ownership-transfer/, WORK_RECORDS.saleDone],
  [/inheritance-renunciation/, WORK_RECORDS.renunciation],
  [/company-establishment/, WORK_RECORDS.corpEstablish],
  [/director-change/, WORK_RECORDS.corpOfficer],
  [/mortgage-cancellation/, WORK_RECORDS.mortgageCancel],
  [/lease-registration-order/, WORK_RECORDS.leaseOrder],
];

function placeMode(record: CaseRecord): CaseFilePlaceMode | "rehab" {
  if (record.caseCategory === "회생파산") return "rehab";
  if (record.caseCategory === "법인등기") return "corpRegistry";
  if (record.caseCategory === "전세보증금") return "leaseCourt";
  if (/renunciation|qualified|포기|한정승인/.test(record.slug)) return "familyCourt";
  return "registry";
}

function resultStamp(outcome: string): string {
  if (/수리/.test(outcome)) return "수리";
  if (/인가/.test(outcome)) return "인가";
  if (/완료|기입|돌려주/.test(outcome)) return "완료";
  if (/접수/.test(outcome)) return "접수";
  return "정리";
}

/**
 * 업무사례 이야기(2026-12-22) — 사건 배경부터 결과까지를 장(章)으로 나눠, 데스크톱은 왼쪽 고정 무대의 장면이
 * 읽는 장에 맞춰 바뀐다: 사건 지역 구청 → 사무실 서류 검토 → 검토 메모 → 서류 묶음 → 접수한 등기소·법원 → 결과 서류와 도장.
 * 휴대폰은 장마다 작은 장면이 글 위에 붙는다. 글은 원래 사례 본문 그대로이고(제목·id도 그대로), 장면만 더한다.
 * 사진은 모두 사무소가 직접 찍은 것이고, 서류 사진은 개인정보를 가린 게시용이다.
 */
export function CaseStory({ record }: { record: CaseRecord }) {
  const { sections } = record;
  const region = record.region === "부산 전역" ? "부산" : record.region;
  const district = record.region === "부산 전역" ? "연제구" : record.region;
  const documentRecord = RESULT_RECORDS.find(([re]) => re.test(record.slug))?.[1] ?? null;
  const mode = placeMode(record);
  const gu = Object.values(GU_OFFICE_PHOTOS).find((photo) => photo.district === record.region);

  type Chapter = { id: string; label: string; title: string; body: ReactNode; scene: ReactNode };
  const chapters: Chapter[] = [];

  if (sections.background) {
    chapters.push({
      id: "case-background",
      label: "사건 배경",
      title: "사건 배경",
      body: <ProseParagraphs paragraphs={sections.background.split(/\n\n+/).filter(Boolean)} />,
      scene: gu ? (
        <PhotoScene
          photo={sitePhoto(gu.src, `${gu.label} 청사 — 다옴법무사사무소가 직접 찍은 사진`, `${gu.label} · 사무소가 직접 찍은 사진`)}
          kicker={`${record.caseCategory} · ${record.date.slice(0, 4)}`}
          big={region}
        />
      ) : (
        <PhotoScene
          photo={sitePhoto(REGISTRY_PHOTOS.deunggiguk.src, "부산지방법원 등기국 청사 — 다옴법무사사무소가 직접 찍은 사진", "부산 사건을 맡아 온 등기국 · 사무소가 직접 찍은 사진")}
          kicker={`${record.caseCategory} · ${record.date.slice(0, 4)}`}
          big={region}
        />
      ),
    });
  }

  if (sections.concerns.length > 0) {
    chapters.push({
      id: "case-concerns",
      label: "처음 걱정",
      title: "의뢰인이 처음 걱정한 점",
      body: <ChecklistBox items={sections.concerns} />,
      scene: <PhotoScene photo={cardPhoto(WORK_RECORDS.officeReview)} kicker="첫 상담" big="걱정부터 듣고" />,
    });
  }

  if (sections.issues.length > 0) {
    chapters.push({
      id: "case-issues",
      label: "쟁점",
      title: "쟁점",
      body: <ChecklistBox items={sections.issues} />,
      scene: <MemoScene count={sections.issues.length} />,
    });
  }

  if (sections.documents.length > 0) {
    chapters.push({
      id: "case-documents",
      label: "준비서류",
      title: "준비서류",
      body: <ChecklistBox documents items={sections.documents} />,
      scene: <StackScene count={sections.documents.length} />,
    });
  }

  if (sections.procedures.length > 0) {
    let scene: ReactNode;
    if (mode === "rehab") {
      scene = (
        <CourtScene kicker="신청한 곳" name="부산회생법원" note="개인회생·파산은 회생법원에 신청서와 첨부 서류를 냅니다." />
      );
    } else {
      const place = resolvePlace(mode, district);
      const photo = place.photoKey ? REGISTRY_PHOTOS[place.photoKey] : null;
      scene = photo ? (
        <PhotoScene
          photo={sitePhoto(photo.src, `${photo.label} — 다옴법무사사무소가 직접 찍은 사진`, place.address ?? photo.label)}
          kicker={mode === "leaseCourt" ? "신청한 법원" : "접수한 곳"}
          big={place.name}
        />
      ) : (
        <CourtScene kicker="신고한 곳" name={place.name} address={place.address} note={place.note} />
      );
    }
    chapters.push({
      id: "case-procedures",
      label: "진행",
      title: "진행 절차",
      body: <StepTimeline steps={sections.procedures} />,
      scene,
    });
  }

  if (sections.outcome) {
    const change =
      documentRecord === WORK_RECORDS.inheritanceDone ? "inheritance" : documentRecord === WORK_RECORDS.saleDone ? "sale" : null;
    chapters.push({
      id: "case-outcome",
      label: "결과",
      title: "결과",
      body: (
        <>
          <InfoCard variant="highlight">
            <p className="text-sm leading-relaxed text-navy/85 md:text-base">{sections.outcome}</p>
          </InfoCard>
          {change ? <RegistryChange kind={change} /> : null}
          <WarningBox title="결과 안내">
            <p>{CASE_RESULT_NOTICE}</p>
          </WarningBox>
        </>
      ),
      scene: <ResultScene record={documentRecord} stamp={resultStamp(sections.outcome)} region={region} />,
    });
  }

  if (chapters.length === 0) return null;

  return (
    <CaseStoryStage scenes={chapters.map((c) => c.scene)} labels={chapters.map((c) => c.label)}>
      {chapters.map((chapter, index) => (
        <section
          key={chapter.id}
          id={chapter.id}
          data-chapter={index}
          className="case-story__chapter readability-section section-anchor scroll-mt-[calc(var(--header-height)+1rem)]"
        >
          <p className="case-story__chapter-no" aria-hidden="true">
            {String(index + 1).padStart(2, "0")}
            <span>/ {String(chapters.length).padStart(2, "0")}</span>
          </p>
          <h2 className="section-heading">{chapter.title}</h2>
          <div className="case-story__inline">{chapter.scene}</div>
          <div className="readability-section__body mt-5 md:mt-6">{chapter.body}</div>
        </section>
      ))}
    </CaseStoryStage>
  );
}
