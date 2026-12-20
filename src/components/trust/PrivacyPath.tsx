import Link from "next/link";

/**
 * 내 서류·정보가 어떻게 다뤄지는지 — 보내기 전(가리기) → 보낸 뒤(사이트에 쌓지 않음) → 끝난 뒤(파기) 세 장면(2026-12-20).
 *
 * 왜: 비대면 의뢰를 망설이는 가장 큰 이유가 개인정보다. "민감서류 보내지 마세요" 경고만 있고 어떻게 다루는지는 없었다.
 * 문장은 개인정보처리방침(src/lib/legal/privacy-policy.ts 5·7·8항)과 같은 내용만 쓴다 — 방침이 바뀌면 여기도 고친다.
 * 서버에서 그리는 정적 HTML이고, 움직임은 CSS 스크롤 연동(animation-timeline: view())으로만 켠다.
 */
export function PrivacyPath({ className = "" }: { className?: string }) {
  return (
    <section className={`privacy-path ${className}`.trim()} aria-labelledby="privacy-path-title">
      <p id="privacy-path-title" className="privacy-path__title">
        보내 주신 서류와 정보는 이렇게 다룹니다
      </p>
      <ol className="privacy-path__list">
        <li className="privacy-path__step" style={{ "--i": 0 } as React.CSSProperties}>
          <div className="privacy-path__scene privacy-path__scene--mask" aria-hidden>
            <span className="privacy-path__doc">
              <span className="privacy-path__doc-label">예시</span>
              <span className="privacy-path__doc-line">주민등록번호</span>
              <span className="privacy-path__id">
                900101-
                <span className="privacy-path__id-back">
                  <span className="privacy-path__id-digits">1234567</span>
                </span>
              </span>
            </span>
          </div>
          <p className="privacy-path__step-title">보내기 전</p>
          <p className="privacy-path__text">
            상담 단계에서는 주민등록번호 뒷자리를 가리고 보내셔도 됩니다. 등기필정보 비밀번호·인감 관련 정보는 사진으로 보내지 마세요. 필요할
            때 따로 안내합니다.
          </p>
        </li>
        <li className="privacy-path__step" style={{ "--i": 1 } as React.CSSProperties}>
          <div className="privacy-path__scene privacy-path__scene--send" aria-hidden>
            <span className="privacy-path__track" />
            <span className="privacy-path__letter">
              <svg viewBox="0 0 24 24">
                <rect x="3" y="5.5" width="18" height="13" rx="2" />
                <path d="m3.5 7 8.5 6 8.5-6" />
              </svg>
            </span>
            <span className="privacy-path__lock">
              <svg viewBox="0 0 24 24">
                <rect x="5" y="10.5" width="14" height="10" rx="2" />
                <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
              </svg>
            </span>
          </div>
          <p className="privacy-path__step-title">보낸 뒤</p>
          <p className="privacy-path__text">
            사이트 상담 신청 내용은 접수 즉시 사무소 메일·메신저로 전달되고, 사이트 서버에 오래 저장하지 않습니다. 전달이 모두 실패한 경우에만
            암호화해 최대 30일 보관한 뒤 자동 삭제합니다.
          </p>
        </li>
        <li className="privacy-path__step" style={{ "--i": 2 } as React.CSSProperties}>
          <div className="privacy-path__scene privacy-path__scene--erase" aria-hidden>
            <span className="privacy-path__sheet">
              <span />
              <span />
              <span />
            </span>
            <span className="privacy-path__check">
              <svg viewBox="0 0 24 24">
                <path d="m6 12.5 4 4 8-9" pathLength={1} />
              </svg>
            </span>
          </div>
          <p className="privacy-path__step-title">상담이 끝나면</p>
          <p className="privacy-path__text">
            회신·상담 목적이 끝나면 통상 1년 안에 검토해 파기합니다. 삭제를 요청하시면 지체 없이 파기합니다(법령상 보관 의무가 있는 경우는
            제외).
          </p>
        </li>
      </ol>
      <Link href="/privacy" className="privacy-path__link">
        개인정보처리방침 전문 보기
      </Link>
    </section>
  );
}
