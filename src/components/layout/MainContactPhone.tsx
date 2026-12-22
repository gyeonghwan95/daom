import { getContactInfo, getPhoneHref } from "@/lib/contact";
import { seoBrand } from "@/lib/seo/brand";
import { CostInquiryNote, NaverVisitLinks } from "@/components/cta/CostInquiryNote";
import { PageTrustNote } from "@/components/trust/PageTrustNote";
import { NeighborhoodHubLinks } from "@/components/internal-links/NeighborhoodHubLinks";
import { PeerPageLinks } from "@/components/internal-links/PeerPageLinks";
import { SpecialistGuideLinks } from "@/components/internal-links/SpecialistGuideLinks";
import { getPeerPagePath, wasCaseFileShown, wasToolCalloutShown } from "@/lib/internal-links/peer-context";
import { pageToolCallout } from "@/lib/tools/page-tool-callout";
import { InlineDeadlineTool } from "@/components/tools/InlineDeadlineTool";
import Link from "next/link";

/** 모든 공개 일반 페이지의 본문 끝: 비용 문의 안내(말미) + 공식 상담 번호. 모바일은 하단 고정 바와 겹치는 번호 줄만 PC에서 두고, 네이버 예약·지도 버튼은 모든 화면에 둔다. */
export function MainContactPhone() {
  const { phone } = getContactInfo();
  if (!phone) return null;
  // 핵심 요약 상자가 없는 페이지(사례·용어·일부 업무 페이지)에도 주제 계산기 한 줄을 둔다 — 이미 보였으면 생략
  const found = wasToolCalloutShown() ? null : pageToolCallout(getPeerPagePath());
  // 첫 화면 내 사건 정리표가 같은 기한을 계산하는 페이지는 날짜 계산 상자를 다시 두지 않는다
  const tool = found?.inline && wasCaseFileShown() ? null : found;

  return (
    <>
      <SpecialistGuideLinks path={getPeerPagePath()} />
      <NeighborhoodHubLinks path={getPeerPagePath()} />
      <PeerPageLinks path={getPeerPagePath()} />
      <PageTrustNote />
      <div className="mt-10 border-t border-beige-dark pt-6">
        {tool?.inline ? (
          <InlineDeadlineTool lead={tool.lead} href={tool.href} cta={tool.cta} config={tool.inline} className="mb-6" />
        ) : tool ? (
          <div className="article-summary__tool mb-6 mt-0">
            <p className="article-summary__tool-lead">{tool.lead}</p>
            <Link href={tool.href} className="article-summary__tool-link">
              {tool.cta} →
            </Link>
          </div>
        ) : null}
        {/* 말미 비용 문의 안내 — 모든 본문형 페이지의 본문 끝 */}
        <CostInquiryNote variant="outro" />
        <p className="mt-5 text-sm leading-relaxed text-navy/75 max-lg:hidden sm:text-base">
          <span className="font-medium text-navy">
            {seoBrand.siteName} · {seoBrand.representative} 상담 전화
          </span>{" "}
          <a
            href={getPhoneHref(phone)}
            className="whitespace-nowrap font-semibold text-navy underline decoration-navy/30 underline-offset-4 hover:decoration-navy"
          >
            {phone}
          </a>
        </p>
        <NaverVisitLinks className="mt-4 lg:mt-3" />
        </div>
    </>
  );
}
