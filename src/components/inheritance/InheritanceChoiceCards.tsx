import Link from "next/link";
import { FIRST_SCREEN_CHOICES } from "@/lib/inheritance/first-screen";

const NATIONAL_CHOICES = [
  {
    href: "/전국상속등기",
    title: "부동산이 부산이 아님",
    hint: "전국 상속등기·관할 특례",
  },
  {
    href: "/상속등기비용",
    title: "비용·수수료·수임료가 궁금함",
    hint: "보수와 세금·수수료를 구분",
  },
  {
    href: "/상속상담전준비서류와비용",
    title: "상담 전에 무엇을 준비할지",
    hint: "사망일·가족관계부터",
  },
] as const;

const CHOICES = [
  {
    href: "/부산상속등기",
    title: "부동산을 상속받아야 함",
    hint: "명의이전·서류·등기소 안내",
  },
  {
    href: "/부산상속포기",
    title: "빚이 많아 상속을 받지 않으려 함",
    hint: "3개월 기한·후순위 효과",
  },
  {
    href: "/부산한정승인",
    title: "재산은 남기고 채무만 제한하고 싶음",
    hint: "한정승인 절차 안내",
  },
  {
    href: "/사망자재산채무조회",
    title: "재산과 채무를 아직 모름",
    hint: "조회부터 확인",
  },
  {
    href: "/사망후3개월지난상속",
    title: "사망 후 3개월이 지남",
    hint: "특별한정승인 검토",
  },
  {
    href: "/부산재상속등기",
    title: "등기 전에 상속인도 돌아가심",
    hint: "재상속 등기 순서",
  },
  {
    href: "/부산상속전문법무사",
    title: "맡길 법무사를 고르는 중",
    hint: "업무범위·경험 선택 기준",
  },
  {
    href: "/부산상속법무사추천",
    title: "상담·비용·맡길 범위를 비교하는 중",
    hint: "견적·수임 범위 비교 기준",
  },
] as const;

const FIRST_SCREEN_HREFS = new Set<string>(FIRST_SCREEN_CHOICES.map((choice) => choice.href));

/**
 * 상황별 안내 목록 — 상황 분기만. 관련 캐러셀은 본문 하단에서만.
 * 부산 상속 법무사 쪽은 네 가지를 첫 화면(InheritanceSituationChoices)에서 이미 보여 주므로 나머지만 둔다(2026-12-31).
 */
export function InheritanceChoiceCards({
  variant = "busan",
}: {
  variant?: "busan" | "national";
}) {
  const items = variant === "national"
      ? [...NATIONAL_CHOICES, ...CHOICES]
      : CHOICES.filter((choice) => !FIRST_SCREEN_HREFS.has(choice.href));
  return (
    <nav
      aria-label="상속 절차 선택"
      className="rounded-xl border border-beige-dark bg-[var(--surface-muted)] p-4 sm:p-5"
    >
      <p className="text-xs font-semibold tracking-wide text-navy/70">
        지금 상황에 가까운 안내
      </p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="block rounded-lg border border-beige-dark bg-white px-3 py-3 text-navy no-underline transition-colors hover:border-navy/30 card-action"
            >
              <span className="block text-sm font-semibold">{item.title}</span>
              <span className="mt-1 block text-xs text-navy/70">{item.hint}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
