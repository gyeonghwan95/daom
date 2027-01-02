import { PageSectionNavLayout } from "@/components/layout/PageSectionNavLayout";
import { SiteChromeAfterMain } from "@/components/layout/SiteChromeAfterMain";
import { MainContactPhone } from "@/components/layout/MainContactPhone";
import { PageTransition } from "@/components/motion/PageTransition";
import { LawRefEnhancer } from "@/components/trust/LawRefEnhancer";
import { MyCaseReading } from "@/components/case-file/MyCaseReading";
import { RailDocument } from "@/components/readability/RailDocument";
import { TermPeek } from "@/components/trust/TermPeek";
import { InkReveal } from "@/components/motion/InkReveal";
import { MarginNotes } from "@/components/readability/MarginNotes";
import { KeyLines } from "@/components/readability/KeyLines";
import { LAWYER_MARGIN_NOTES } from "@/data/lawyer-margin-notes";
import { getPeerPagePath } from "@/lib/internal-links/peer-context";
import { isLecturePagePath } from "@/data/seoExperiments/lecture-targets";
import { MySituationFocus } from "@/components/readability/MySituationFocus";

export function PageContainer({
  children,
  articleFirst = false,
}: {
  children: React.ReactNode;
  articleFirst?: boolean;
}) {
  const path = getPeerPagePath();
  const marginNotes = LAWYER_MARGIN_NOTES[path];
  return (
    <>
      <PageTransition>
        <main id="main-content" className="main-clip-x flex-1 py-7 md:py-12 lg:py-14">
          <div className="mx-auto w-full max-w-[var(--shell-width)] px-4 md:px-6 xl:px-8">
            {/* 말미 비용 문의·상담 전화는 본문 열 안에 둔다(좌측 패널 열과 겹치지 않게) */}
            <PageSectionNavLayout articleFirst={articleFirst}>
              {children}
              {/* 읽는 만큼 그어지는 핵심 밑줄 + 요약 ↔ 본문 연결 + 글 끝 '이 글의 핵심 n가지' 카드(화면 준비 뒤에만) */}
              <KeyLines />
              <MainContactPhone />
            </PageSectionNavLayout>
          </div>
          {/* 내 상황을 고르면 그 상황을 말하는 조건 문장·표 줄만 진해진다(해당 문장이 있는 글에만 나온다) */}
          {/* 강의 담당자가 보는 글에는 개인 사건용 칸을 넣지 않는다 */}
          {isLecturePagePath(path) ? null : <MySituationFocus />}
          {/* 본문 기한 문장 끝 "근거" 표시와 조문 원문 대조 렌즈(화면 준비 뒤에만 붙는다) */}
          <LawRefEnhancer />
          {/* 내 사건 정리표에 남긴 답 기준으로 본문 기한·접수처를 칠하고 "내 기준" 날짜 칩을 붙인다 */}
          <MyCaseReading />
          {/* 절차 레일 선 위로 서류 한 장이 걸어 내려가며 상담 메모 → 서류 묶음 → 접수증 → 완료 통지서로 바뀐다 */}
          <RailDocument />
          {/* 본문에 처음 나온 법률 용어에 금빛 점선 — 올리거나 누르면 한 줄 뜻 카드 */}
          <TermPeek />
          {/* 아래쪽 본문 사진이 화면에 들어올 때 인주가 번지듯 드러난다 */}
          <InkReveal />
          {/* 여백 메모 — 확인된 '자주 막히는 지점'이 있는 페이지에만(src/data/lawyer-margin-notes.ts) */}
          {marginNotes ? <MarginNotes notes={marginNotes} /> : null}
        </main>
      </PageTransition>
      <SiteChromeAfterMain />
    </>
  );
}
