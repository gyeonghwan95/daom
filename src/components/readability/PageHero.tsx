import { ServiceAnswerCard } from "@/components/seo/ServiceAnswerCard";
import { OfficeProfileCard } from "@/components/seo/OfficeProfileCard";
import { PageHeroBase, type PageHeroProps } from "./PageHeroBase";

/**
 * 서버용 히어로 — 업무 페이지면 H1 아래 핵심 답변(ServiceAnswerCard), 도입 뒤 사무소 정보(OfficeProfileCard)를 붙인다.
 * 브라우저 컴포넌트에서는 이 파일 대신 PageHeroBase를 import한다(답변 데이터 번들 방지).
 */
export function PageHero(props: Omit<PageHeroProps, "answerSlot" | "profileSlot">) {
  return (
    <PageHeroBase
      {...props}
      answerSlot={<ServiceAnswerCard path={props.path} />}
      profileSlot={<OfficeProfileCard path={props.path} />}
    />
  );
}
