import Link from "next/link";
import { ChecklistBox, ContentSection } from "@/components/readability";

type CostGuideBoxProps = {
  guideText: string;
  factors: string[];
  title?: string;
  /** 세금·수수료를 직접 계산해 볼 수 있는 곳 */
  estimatorHref?: string | null;
};

export function CostGuideBox({
  guideText,
  factors,
  title = "이런 경우 비용이 달라집니다",
  estimatorHref,
}: CostGuideBoxProps) {
  return (
    <ContentSection id="conversion-cost" title={title}>
      <p className="body-text max-w-3xl font-medium text-navy/90">
        {/* 상담 상자에 이미 나온 '맡길지 정하는' 문장·보수 구분 문장과 겹치지 않는 안내 */}
        부동산 주소나 업무 내용만 남겨 주셔도 항목을 나눠 안내합니다. 평일 2시간 안에 회신합니다.
      </p>
      <p className="body-text mt-3 max-w-3xl text-navy/80">{guideText}</p>
      <div className="mt-4">
        <ChecklistBox items={factors} />
      </div>
      {estimatorHref ? (
        <p className="mt-4">
          <Link
            href={estimatorHref}
            className="interactive-surface inline-flex items-center gap-1 rounded-lg border border-navy/15 bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-beige/50"
          >
            세금·수수료 직접 계산해 보기 →
          </Link>
        </p>
      ) : null}
    </ContentSection>
  );
}
