"use client";

import { KakaoIcon, NaverIcon } from "@/components/consultation/ConsultationIcons";
import { trackCTA } from "@/lib/analytics/track-cta";
import { trackNaverPlaceClick } from "@/lib/admin-ops/track-client";
import { getContactInfo } from "@/lib/contact";
import { consultPasteText, getConsultEmpathy } from "@/lib/consultation-empathy";
import { consultChatButtonLabel } from "@/lib/open-consult-chat";
import { useConsultChatLaunch } from "@/hooks/useConsultChatLaunch";
import { isNaverSmartPlaceConfigured, resolveNaverSmartPlaceHref } from "@/lib/naver-smartplace/cta";

const PLACEMENT = "homepage_hero" as const;

/**
 * 첫 장면 '다른 연락 방법' 한 줄 — 카카오톡·네이버톡톡·네이버예약.
 * 휴대폰은 하단 고정 상담 막대가 같은 세 가지를 보여 주므로 CSS로 숨긴다.
 * 카카오톡·톡톡은 누르면 상담 첫 문장을 복사해 두고 연다(useConsultChatLaunch).
 */
export function HeroChannelLinks() {
  const { kakao, naverTalk } = getContactInfo();
  const naverOn = isNaverSmartPlaceConfigured();
  const { status, launch } = useConsultChatLaunch();
  const example = consultPasteText(getConsultEmpathy("/"));
  const open = (kind: string, href: string) => {
    trackCTA(`home-hero-${kind}`, "/", href);
    launch(example);
  };
  const reservation = naverOn ? resolveNaverSmartPlaceHref("reservation") : null;

  if (!kakao && !naverTalk && !reservation) return null;

  return (
    <ul className="hero-scene__channels" aria-label="다른 연락 방법">
      {kakao ? (
        <li>
          <a
            href={kakao}
            target="_blank"
            rel="noopener noreferrer"
            data-cta="kakao"
            className="hero-scene__channel"
            onClick={() => open("kakao", kakao)}
          >
            <span className="hero-scene__channel-icon hero-scene__channel-icon--kakao" aria-hidden="true">
              <KakaoIcon className="h-3.5 w-3.5" />
            </span>
            {consultChatButtonLabel(status, "카카오톡")}
            <span className="sr-only"> (새 창)</span>
          </a>
        </li>
      ) : null}
      {naverTalk ? (
        <li>
          <a
            href={naverTalk}
            target="_blank"
            rel="noopener noreferrer"
            data-cta="naver-talk"
            className="hero-scene__channel"
            onClick={() => open("naver-talk", naverTalk)}
          >
            <span className="hero-scene__channel-icon hero-scene__channel-icon--naver" aria-hidden="true">
              <NaverIcon className="h-3 w-3" />
            </span>
            네이버톡톡
            <span className="sr-only"> (새 창)</span>
          </a>
        </li>
      ) : null}
      {reservation ? (
        <li>
          <a
            href={reservation}
            target="_blank"
            rel="noopener noreferrer"
            data-cta="naver-place"
            data-cta-variant="reservation"
            data-cta-placement={PLACEMENT}
            className="hero-scene__channel"
            onClick={() => trackNaverPlaceClick({ variant: "reservation", placement: PLACEMENT, href: reservation })}
          >
            <span className="hero-scene__channel-icon hero-scene__channel-icon--naver" aria-hidden="true">
              <NaverIcon className="h-3 w-3" />
            </span>
            네이버예약
            <span className="sr-only"> (새 창)</span>
          </a>
        </li>
      ) : null}
    </ul>
  );
}
