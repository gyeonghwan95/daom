import { ServiceAnswerCard } from "@/components/seo/ServiceAnswerCard";
import { OfficeProfileCard } from "@/components/seo/OfficeProfileCard";
import { CaseFileHero } from "@/components/case-file/CaseFileHero";
import { getServiceAnswer } from "@/data/seo/service-answers";
import { resolveCaseFileKind } from "@/lib/case-file/resolve";
import { getPeerPagePath } from "@/lib/internal-links/peer-context";
import { PageHeroBase, type PageHeroProps } from "./PageHeroBase";

/**
 * 서버용 히어로 — 업무 페이지면 H1 아래 핵심 답변(ServiceAnswerCard)과 내 사건 정리표(CaseFileHero), 도입 뒤 사무소 정보(OfficeProfileCard)를 붙인다.
 * 정리표는 있는데 핵심 답변이 없는 페이지는 도입 문단을 H1 바로 뒤로 올린다 — H1 다음 문장이 항상 답이 되게(2026-12-25).
 * 브라우저 컴포넌트에서는 이 파일 대신 PageHeroBase를 import한다(답변 데이터 번들 방지).
 */
export function PageHero(props: Omit<PageHeroProps, "answerSlot" | "profileSlot" | "caseSlot" | "leadFirst">) {
  const hasAnswer = Boolean(props.path && getServiceAnswer(props.path));
  const hasCaseFile = resolveCaseFileKind(props.path || getPeerPagePath(), props.h1) !== null;
  return (
    <PageHeroBase
      {...props}
      leadFirst={hasCaseFile && !hasAnswer}
      answerSlot={<ServiceAnswerCard path={props.path} />}
      caseSlot={<CaseFileHero path={props.path} title={props.h1} />}
      profileSlot={<OfficeProfileCard path={props.path} />}
    />
  );
}
