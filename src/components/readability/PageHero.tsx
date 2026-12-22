import { ServiceAnswerCard } from "@/components/seo/ServiceAnswerCard";
import { OfficeProfileCard } from "@/components/seo/OfficeProfileCard";
import { CaseFileHero } from "@/components/case-file/CaseFileHero";
import { PageHeroBase, type PageHeroProps } from "./PageHeroBase";

/**
 * 서버용 히어로 — 업무 페이지면 H1 아래 핵심 답변(ServiceAnswerCard)과 내 사건 정리표(CaseFileHero), 도입 뒤 사무소 정보(OfficeProfileCard)를 붙인다.
 * 브라우저 컴포넌트에서는 이 파일 대신 PageHeroBase를 import한다(답변 데이터 번들 방지).
 */
export function PageHero(props: Omit<PageHeroProps, "answerSlot" | "profileSlot" | "caseSlot">) {
  return (
    <PageHeroBase
      {...props}
      answerSlot={<ServiceAnswerCard path={props.path} />}
      caseSlot={<CaseFileHero path={props.path} title={props.h1} />}
      profileSlot={<OfficeProfileCard path={props.path} />}
    />
  );
}
