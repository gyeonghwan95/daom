import Link from "next/link";
import { getNapInfo } from "@/lib/business-info";
import { LEGAL_PATHS } from "@/lib/legal";

/**
 * 데스크톱 홈(한 화면씩 넘기는 화면)의 마지막 화면 아래쪽 사업자 정보.
 * 풀페이지에서는 사이트 푸터가 보이지 않아 홈 어디에도 사업자 정보·개인정보처리방침 링크가 없었다(2026-12-12 점검).
 * 휴대폰·태블릿은 일반 스크롤이라 원래 푸터가 그대로 보이므로 이 블록은 풀페이지일 때만 붙는다.
 */
export function HomeSlideFooter() {
  const nap = getNapInfo();

  return (
    <div role="contentinfo" aria-label="사업자 정보" className="bg-navy text-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-6 pt-6 pb-24 text-sm lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <p className="leading-relaxed text-white/75">
          <span className="font-semibold text-white">{nap.tradeName}</span>
          <span aria-hidden> · </span>대표 {nap.representative}
          <span aria-hidden> · </span>
          {nap.address}
          <span aria-hidden> · </span>
          {nap.phone}
          <span aria-hidden> · </span>사업자등록번호 {nap.businessRegistrationNumber}
        </p>
        <ul className="flex shrink-0 flex-wrap gap-x-4 text-white/75">
          <li>
            <Link
              href={LEGAL_PATHS.privacy}
              className="inline-flex min-h-10 items-center font-semibold text-white transition-colors duration-[160ms] hover:underline"
            >
              개인정보처리방침
            </Link>
          </li>
          <li>
            <Link
              href={LEGAL_PATHS.terms}
              className="inline-flex min-h-10 items-center transition-colors duration-[160ms] hover:text-white hover:underline"
            >
              이용약관
            </Link>
          </li>
        </ul>
      </div>
    </div>
  );
}
