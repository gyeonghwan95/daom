import Link from "next/link";
import { PageShareButton } from "@/components/share/PageShareButton";
import { breadcrumbLabel, type BreadcrumbItem } from "@/types/breadcrumb";

type BreadcrumbProps = {
  items: BreadcrumbItem[];
  /** 첫 칸(홈) 이름. 서버 쪽에서 homeBreadcrumbLabel(경로)로 정해 넘긴다 — 없으면 사무소 이름 */
  homeLabel?: string;
};

export function Breadcrumb({ items, homeLabel }: BreadcrumbProps) {
  return (
    <nav aria-label="breadcrumb" className="mb-6 flex items-center justify-between gap-3 md:mb-8">
      <ol className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1 gap-y-0 text-sm text-navy/70 md:text-base">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} className="flex items-center gap-1">
              {item.href && !isLast ? (
                <Link
                  href={item.href}
                  // 첫 화면 맨 위에 있어 페이지를 열자마자 홈·상위 허브 데이터를 미리 받게 된다 — 모바일 첫 로드를 가볍게
                  prefetch={false}
                  className="inline-flex min-h-8 items-center justify-center transition-colors duration-[160ms] hover:text-navy"
                >
                  {breadcrumbLabel(item, homeLabel)}
                </Link>
              ) : (
                <span
                  className="inline-flex min-h-8 items-center font-medium text-navy"
                  aria-current={isLast ? "page" : undefined}
                >
                  {breadcrumbLabel(item, homeLabel)}
                </span>
              )}
              {/* 구분자는 앞 항목 끝에 — 줄이 바뀌어도 "/"가 줄 첫머리에 오지 않는다 */}
              {!isLast && (
                <span className="text-navy/70" aria-hidden="true">
                  /
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <PageShareButton menuAlign="end" className="shrink-0 print:hidden" />
    </nav>
  );
}
