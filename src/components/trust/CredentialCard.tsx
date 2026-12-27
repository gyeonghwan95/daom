import Link from "next/link";
import { getNapInfo } from "@/lib/business-info";
import { lawyerQualificationItems } from "@/lib/lawyer-activities";

/** 소속 지방법무사회 누리집(부산 안내 화면과 같은 주소) */
const BUSAN_SCRIVENER_ASSOCIATION_URL = "https://bsajar.kabl.kr/index.do";
const HOMETAX_URL = "https://www.hometax.go.kr";

export const CREDENTIAL_CARD_ID = "credential-card";

/**
 * "자격 확인" 카드 — 법무사 자격·소속·사업자 정보를 한 장에 모으고, 방문자가 공식 기관에서 직접 확인하는 길을 알려 준다(2026-12-20).
 *
 * 왜: 처음 보는 사무소를 믿지 못하는 이유는 "진짜 법무사인가"다. 기록에 있는 값만 보여 주고 확인은 공식 기관에 맡긴다.
 * HTML popover라 자바스크립트 없이 열리고 Esc·바깥 누르기로 닫힌다. 여는 단추는 HeroTrustLine에 있고, 카드는 SiteChromeAfterMain이 그린다.
 */
export function CredentialCard() {
  const nap = getNapInfo();
  const license = lawyerQualificationItems.find((item) => item.category === "license" && item.title === "법무사");
  const award = lawyerQualificationItems.find((item) => item.category === "award");

  const facts: { label: string; value: string }[] = [
    ...(license ? [{ label: "자격", value: `법무사${license.detail ? ` (${license.detail})` : ""}` }] : []),
    { label: "소속", value: "대한법무사협회 · 부산지방법무사회" },
    { label: "사업자등록번호", value: nap.businessRegistrationNumber },
    ...(award ? [{ label: "표창", value: `${award.title}${award.detail ? ` (${award.detail})` : ""}` }] : []),
    { label: "사무소", value: nap.address },
  ];

  const checks = [
    {
      href: BUSAN_SCRIVENER_ASSOCIATION_URL,
      name: "부산지방법무사회 누리집",
      how: "소속 법무사 단체입니다. 등록 법무사인지 이곳에서 확인할 수 있습니다.",
    },
    {
      href: HOMETAX_URL,
      name: "국세청 홈택스",
      how: "검색창에 '사업자상태'를 입력하고 위 사업자등록번호로 조회합니다. 로그인 없이 됩니다.",
    },
    ...(nap.naverPlaceUrl
      ? [{ href: nap.naverPlaceUrl, name: "네이버 지도 업체 정보", how: "사무소 위치와 방문자 후기를 확인할 수 있습니다." }]
      : []),
  ];

  return (
    <div
      id={CREDENTIAL_CARD_ID}
      popover="auto"
      role="dialog"
      aria-labelledby={`${CREDENTIAL_CARD_ID}-title`}
      className="credential"
    >
      <div className="credential__card" data-paper="">
        <div className="credential__head">
          <span className="credential__seal" aria-hidden>
            <svg viewBox="0 0 64 64">
              <circle cx="32" cy="32" r="28" className="credential__seal-ring" />
              <circle cx="32" cy="32" r="22" className="credential__seal-inner" />
              <path d="m22 33 7 7 14-15" className="credential__seal-check" pathLength={1} />
            </svg>
          </span>
          <div>
            <p className="credential__kicker">자격·사업자 정보</p>
            <p id={`${CREDENTIAL_CARD_ID}-title`} className="credential__title">
              {nap.representative} · {nap.tradeName}
            </p>
          </div>
        </div>

        <dl className="credential__facts">
          {facts.map((fact, index) => (
            <div key={fact.label} className="credential__fact" style={{ "--i": index } as React.CSSProperties}>
              <dt>{fact.label}</dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
        </dl>

        <p className="credential__how-title">직접 확인하는 방법</p>
        <ol className="credential__how">
          {checks.map((check, index) => (
            <li key={check.name} style={{ "--i": index + facts.length } as React.CSSProperties}>
              <a href={check.href} target="_blank" rel="noopener noreferrer" className="credential__link">
                {check.name}
                <span className="sr-only"> (새 창)</span>
              </a>
              <span className="credential__how-text">{check.how}</span>
            </li>
          ))}
        </ol>

        <div className="credential__actions">
          <Link href="/about" className="credential__about">
            법무사 소개 전체 보기
          </Link>
          <button
            type="button"
            className="credential__close"
            popoverTarget={CREDENTIAL_CARD_ID}
            popoverTargetAction="hide"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}
