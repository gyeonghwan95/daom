import { PageSectionNavLayout } from "@/components/layout/PageSectionNavLayout";
import { SiteChromeAfterMain } from "@/components/layout/SiteChromeAfterMain";
import { MainContactPhone } from "@/components/layout/MainContactPhone";
import { PageTransition } from "@/components/motion/PageTransition";
import { LawRefEnhancer } from "@/components/trust/LawRefEnhancer";

export function PageContainer({
  children,
  articleFirst = false,
}: {
  children: React.ReactNode;
  articleFirst?: boolean;
}) {
  return (
    <>
      <PageTransition>
        <main id="main-content" className="main-clip-x flex-1 py-7 md:py-12 lg:py-14">
          <div className="mx-auto w-full max-w-[var(--shell-width)] px-4 md:px-6 xl:px-8">
            {/* 말미 비용 문의·상담 전화는 본문 열 안에 둔다(좌측 패널 열과 겹치지 않게) */}
            <PageSectionNavLayout articleFirst={articleFirst}>
              {children}
              <MainContactPhone />
            </PageSectionNavLayout>
          </div>
          {/* 본문 기한 문장 끝 "근거" 표시와 조문 말풍선(화면 준비 뒤에만 붙는다) */}
          <LawRefEnhancer />
        </main>
      </PageTransition>
      <SiteChromeAfterMain />
    </>
  );
}
