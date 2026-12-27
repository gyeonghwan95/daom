import { Footer } from "@/components/layout/Footer";
import { PrintFoot } from "@/components/layout/PrintFoot";
import { PublicOnly } from "@/components/layout/PublicOnly";
import { InflowIntentRail } from "@/components/seo/InflowIntentRail";
import { SpeculationRules } from "@/components/seo/SpeculationRules";
import { CredentialCard } from "@/components/trust/CredentialCard";

/**
 * Footer·유입 레일을 layout의 children 형제가 아니라 page 트리(본문 뒤)에 둔다.
 * layout에서 Footer가 children Suspense hole 뒤에 있으면 정적 HTML에
 * Footer NAP이 Main/H1보다 먼저 출력된다.
 */
export function SiteChromeAfterMain() {
  return (
    <PublicOnly>
      <InflowIntentRail />
      <Footer />
      <SpeculationRules />
      {/* '자격 확인' 창(popover) — 눌러야 보이는 공통 글이라 본문 답변보다 앞에 오지 않게 맨 끝에 둔다 */}
      <CredentialCard />
      {/* 인쇄·PDF에만 나오는 마지막 줄: 이 페이지 주소와 연락처 */}
      <PrintFoot />
    </PublicOnly>
  );
}
