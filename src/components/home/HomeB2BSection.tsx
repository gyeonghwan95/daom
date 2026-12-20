import Link from "next/link";
import { BusinessCredentialSlot } from "@/components/credentials/BusinessCredentialSlot";

const B2B_LINKS = [
  { href: "/부산법무사복대리", title: "법무사·전문직 협업" },
  { href: "/부산부동산협력법무사", title: "부동산·건축 협업" },
  { href: "/부산집단등기", title: "시행사·집단등기" },
  { href: "/공공기관등기업무", title: "기업·기관 등기" },
] as const;

/**
 * 전문직·기업·기관 협업 — 예전엔 홈 마지막 화면 하나를 따로 썼다(대부분 빈 공간). 2026-12-20부터 상담 카드 안(넓은 화면은 왼쪽 아래 빈칸)에 띠로 넣는다.
 */
export function HomeB2BSection() {
  return (
    <section className="home-b2b" aria-labelledby="home-b2b-heading">
      <BusinessCredentialSlot
        fixed="home"
        linkHref="/about"
        linkLabel="사무소 소개"
        className="mb-4 rounded-2xl border border-beige-dark"
      />
      <div className="home-b2b__strip">
        <div className="home-b2b__copy">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-navy/70">
            Business & Professional Collaboration
          </p>
          <h3 id="home-b2b-heading" className="mt-1 text-lg font-bold text-navy">
            전문직·기업·기관 협업이 필요하신가요?
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-navy/75">
            부산 현지 등기, 법무사 복대리, 부동산·건축 협업, 신축건물 보존등기와 여러 건의 프로젝트는 일반 상담과 구분해 업무
            범위부터 확인합니다.
          </p>
        </div>
        <ul className="home-b2b__links">
          {B2B_LINKS.map((card) => (
            <li key={card.href}>
              <Link
                href={card.href}
                className="spotlight card-action flex min-h-12 items-center px-4 py-2.5 text-sm font-semibold text-navy no-underline"
              >
                {card.title}
              </Link>
            </li>
          ))}
        </ul>
        <div className="home-b2b__actions">
          <Link href="/partners" className="btn-primary btn--sm">
            협업문의 전체 보기
          </Link>
          <Link href="/협업문의" className="btn-secondary btn--sm">
            협업 문의서 작성
          </Link>
        </div>
      </div>
    </section>
  );
}
