import { getStepOutcomeRecord, WORK_RECORDS, workRecordSrc } from "@/data/seo/work-records";
import { getPeerPagePath } from "@/lib/internal-links/peer-context";
import { encodePublicSrc } from "@/lib/encode-public-src";
import { RecordZoom } from "@/components/trust/RecordZoom";
import { OutcomeUnfold } from "@/components/readability/OutcomeUnfold";
import { RegistryChange, type RegistryChangeKind } from "@/components/trust/RegistryChange";
import { HeirTreeSlot } from "@/components/case-file/HeirTreeSlot";

type StepTimelineProps = {
  steps: string[];
  /**
   * 마지막 단계에 '끝나면 받는 서류'(실제 사건의 결과 서류 사진)를 붙일지 — 업무 절차 목록에서만 켠다.
   * 페이지 주제와 결과 서류가 정확히 맞고, 마지막 단계가 완료·결정을 말할 때만 실제로 붙는다.
   */
  showOutcome?: boolean;
};

/** "제목 — 설명" 형식이면 제목만 굵게. 글자는 그대로 두어 본문 텍스트가 바뀌지 않는다 */
function StepText({ text }: { text: string }) {
  const at = text.indexOf(" — ");
  if (at <= 0) return <>{text}</>;
  return (
    <>
      <strong className="readability-timeline__title">{text.slice(0, at)}</strong>
      {text.slice(at)}
    </>
  );
}

/**
 * 절차 레일 — 읽어 내려가면 번호가 금빛 도장처럼 차례로 눌리고 선이 금색으로 차오르며, 넓은 화면에서는 '절차 n / N' 계기가 따라온다
 * (CSS 스크롤 연동, 자바스크립트 없음).
 * 스크롤 연동을 못 하는 브라우저·움직임 줄이기에서는 지금처럼 모두 켜진 목록이다.
 */
export function StepTimeline({ steps, showOutcome = false }: StepTimelineProps) {
  if (steps.length === 0) return null;
  const outcome = showOutcome ? getStepOutcomeRecord(getPeerPagePath(), steps) : null;
  // 상속·매매 등기의 결과 서류가 붙으면 그 아래에 등기부에서 바뀌는 칸(예시 화면)을 이어서 보여 준다
  const change: RegistryChangeKind | null =
    outcome === WORK_RECORDS.inheritanceDone ? "inheritance" : outcome === WORK_RECORDS.saleDone ? "sale" : null;

  return (
    <>
    {/* 상속 페이지면 첫 절차 레일 앞에 가계도(페이지에 한 번) */}
    <HeirTreeSlot />
    <div
      className={steps.length >= 4 ? "readability-rail readability-rail--meter" : "readability-rail"}
      style={{ ["--steps" as string]: steps.length }}
    >
    {/* 넓은 화면·스크롤 연동 브라우저에서만 보이는 '절차 n / N' 계기(CSS가 숫자를 센다, 글자 아님) */}
    {steps.length >= 4 ? (
      <p className="readability-rail__meter" aria-hidden="true">
        <span className="readability-rail__pill">
          <span className="readability-rail__word">절차</span>
          <span className="readability-rail__count" />
          <span className="readability-rail__total">/ {steps.length}</span>
          <span className="readability-rail__track">
            <span className="readability-rail__fill" />
          </span>
        </span>
      </p>
    ) : null}
    <ol className="readability-timeline">
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1;
        return (
          <li key={step} className="readability-timeline__step">
            <span className="readability-timeline__number" aria-hidden>
              {index + 1}
            </span>
            <div className="readability-timeline__body">
              <p className="readability-timeline__text">
                <StepText text={step} />
              </p>
              {isLast && outcome ? (
                <figure className="readability-timeline__outcome">
                  <OutcomeUnfold src={encodePublicSrc(workRecordSrc(outcome.file))}>
                    <RecordZoom
                      variant="thumb"
                      src={encodePublicSrc(workRecordSrc(outcome.file))}
                      alt={`${outcome.caption}(다옴법무사사무소 실제 업무, 개인정보 가림)`}
                      label={outcome.caption}
                      className="readability-timeline__outcome-photo"
                      imgClassName="readability-timeline__outcome-img"
                    />
                  </OutcomeUnfold>
                  <figcaption className="readability-timeline__outcome-text">
                    <span className="readability-timeline__outcome-kicker">끝나면 받는 서류</span>
                    <span className="readability-timeline__outcome-caption">{outcome.caption}</span>
                    <span className="readability-timeline__outcome-note">이 사무소가 진행한 실제 사건 서류입니다. 개인정보는 가렸습니다.</span>
                  </figcaption>
                </figure>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
    </div>
    {change ? <RegistryChange kind={change} /> : null}
    </>
  );
}
