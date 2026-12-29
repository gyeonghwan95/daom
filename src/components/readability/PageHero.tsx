import { ServiceAnswerCard } from "@/components/seo/ServiceAnswerCard";
import { OfficeProfileCard } from "@/components/seo/OfficeProfileCard";
import { CaseFileHero } from "@/components/case-file/CaseFileHero";
import { getServiceAnswer } from "@/data/seo/service-answers";
import { isAnswerFirstPath } from "@/data/seo/answer-first-paths";
import { isLocalLeadPath } from "@/data/seo/local-lead-paths";
import { isRankFrozen } from "@/data/seo/rank-frozen-paths";
import { resolveCaseFileKind } from "@/lib/case-file/resolve";
import { getPeerPagePath } from "@/lib/internal-links/peer-context";
import { PageHeroBase, type PageHeroProps } from "./PageHeroBase";

/**
 * 서버용 히어로 — 업무 페이지면 H1 아래 핵심 답변(ServiceAnswerCard)과 내 사건 정리표(CaseFileHero), 도입 뒤 사무소 정보(OfficeProfileCard)를 붙인다.
 * 정리표는 있는데 핵심 답변이 없는 페이지는 도입 문단을 H1 바로 뒤로 올린다 — H1 다음 문장이 항상 답이 되게(2026-12-25).
 * 핵심 답변 없이 '함께 보는 업무' 링크 줄만 있는 페이지는 그 줄을 도입 문단 뒤로 내린다 — H1 다음이 링크 나열이 되지 않게(2026-12-27).
 * 이미 순위가 있는 페이지(rank-frozen-paths)는 예전 순서를 유지한다.
 * 답변 우선 페이지(answer-first-paths)는 정리표·사무소 정보·상담 카드를 여기서 그리지 않고 화면 템플릿이 본문 앞부분 뒤에 둔다(2026-12-29).
 * 브라우저 컴포넌트에서는 이 파일 대신 PageHeroBase를 import한다(답변 데이터 번들 방지).
 */
export function PageHero(props: Omit<PageHeroProps, "answerSlot" | "relatedSlot" | "profileSlot" | "caseSlot" | "leadFirst">) {
  const hasAnswer = Boolean(props.path && getServiceAnswer(props.path));
  const hasCaseFile = resolveCaseFileKind(props.path || getPeerPagePath(), props.h1) !== null;
  const answerFirst = hasAnswer || isRankFrozen(props.path);
  const toolsAfterBody = isAnswerFirstPath(props.path);
  const answerCard = <ServiceAnswerCard path={props.path} />;
  return (
    <PageHeroBase
      {...props}
      leadFirst={hasCaseFile && !hasAnswer}
      answerSlot={answerFirst ? answerCard : null}
      relatedSlot={answerFirst ? null : answerCard}
      caseSlot={toolsAfterBody ? null : <CaseFileHero path={props.path} title={props.h1} />}
      profileSlot={toolsAfterBody ? null : <OfficeProfileCard path={props.path} />}
      showConsultCtas={toolsAfterBody ? false : props.showConsultCtas}
      showNationwideChip={props.showNationwideChip && !isLocalLeadPath(props.path)}
    />
  );
}
