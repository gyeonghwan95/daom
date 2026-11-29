import { ContentSection } from "@/components/readability/ContentSection";
import { SectionTable } from "@/components/readability/SectionTable";
import { getCostExampleBlock } from "@/lib/tools/cost-examples";

/** 비용 안내의 금액별 예시 표 — 서버에서 그려 검색엔진·AI 답변이 숫자를 읽을 수 있다 */
export function CostExampleSection({ path }: { path: string }) {
  const block = getCostExampleBlock(path);
  if (!block) return null;
  return (
    <ContentSection id={block.id} title={block.title}>
      <p className="body-text max-w-3xl text-navy/85">{block.lead}</p>
      {block.tables.map((table) => (
        <SectionTable key={table.caption} table={table} />
      ))}
    </ContentSection>
  );
}
