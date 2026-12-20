import { getServiceConversionConfig } from "@/lib/service-conversion";
import { getCostEstimatorHref } from "@/lib/tools/cost-estimators";
import { CaseExampleCards } from "./CaseExampleCards";
import { ConsultationSituationBox } from "./ConsultationSituationBox";
import { CostGuideBox } from "./CostGuideBox";
import { DocumentPreparationBox } from "./DocumentPreparationBox";
import { RelatedServiceLinks } from "./RelatedServiceLinks";
import { ServiceFAQ } from "./ServiceFAQ";
import { TrustMessageBox } from "./TrustMessageBox";

export type ServiceConversionPlacement =
  | "top"
  | "mid"
  | "detail"
  | "post-faq"
  | "footer";

type ServiceConversionEnhancementsProps = {
  conversionKey: string;
  pageSlug: string;
  serviceSlug?: string;
  placement: ServiceConversionPlacement;
  /**
   * 페이지 본문에 이미 "필요 서류"(내 서류 체크)가 있으면 true — 거의 같은 서류를 "상담 전 준비하면 좋은 것"으로
   * 한 번 더 나열하지 않는다(2026-12-20, 115쪽에서 서류 목록이 두 번 보였다).
   */
  hasDocumentsSection?: boolean;
};

export function ServiceConversionEnhancements({
  conversionKey,
  pageSlug,
  placement,
  hasDocumentsSection = false,
}: ServiceConversionEnhancementsProps) {
  const config = getServiceConversionConfig(conversionKey);
  if (!config) return null;

  switch (placement) {
    case "top":
      return <ConsultationSituationBox painPoints={config.painPoints} />;
    case "mid":
      // 본문 중간 상담·예약 버튼은 광고처럼 보여 비활성. 히어로·하단만 사용.
      return null;
    case "detail":
      return (
        <>
          {hasDocumentsSection ? null : (
            <DocumentPreparationBox
              documents={config.preparationDocuments}
              serviceName={config.serviceName}
            />
          )}
          <CostGuideBox
            guideText={config.costGuideText}
            factors={config.costFactors}
            estimatorHref={getCostEstimatorHref(config.serviceName, pageSlug)}
          />
          <CaseExampleCards examples={config.caseExamples} />
          <TrustMessageBox message={config.trustMessage} />
        </>
      );
    case "post-faq":
      return <ServiceFAQ items={config.additionalFaqs} />;
    case "footer":
      return (
        <RelatedServiceLinks
          links={config.relatedServices}
          serviceName={config.serviceName}
        />
      );
    default:
      return null;
  }
}
