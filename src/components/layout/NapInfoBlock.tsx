import { getMailtoHref, getNapInfo } from "@/lib/business-info";
import { OfficeHoursDetail } from "@/components/contact/OfficeHoursDetail";
import { getPhoneHref } from "@/lib/contact";

type NapInfoBlockProps = {
  variant?: "footer" | "contact";
  showOpeningHours?: boolean;
  showBusinessRegistration?: boolean;
};

export function NapInfoBlock({
  variant = "contact",
  showOpeningHours = true,
  showBusinessRegistration = false,
}: NapInfoBlockProps) {
  const nap = getNapInfo();
  const isFooter = variant === "footer";

  const labelClass = isFooter ? "text-white/60" : "font-semibold text-navy";
  const valueClass = isFooter
    ? "mt-1 font-medium text-white/90"
    : "mt-1 text-navy/80";
  // 전화·이메일·홈페이지 링크는 휴대폰에서 손가락으로 누르기 쉽게 높이 44px을 확보한다(글자 모양은 그대로).
  // 예전에는 높이 20px이라 전화번호를 누르기 어려웠다(2026-11-15 화면 점검).
  // 늘어난 높이는 음수 여백으로 되돌려, 옆 칸(링크 아닌 값)과 이름·값 간격이 같게 한다.
  const tapClass = `inline-flex min-h-11 items-center max-w-full ${isFooter ? "-my-3" : "-my-2"}`;
  const linkClass = isFooter
    ? `${tapClass} font-medium text-white/90 transition-colors duration-[160ms] hover:text-white`
    : `${tapClass} font-medium text-navy-light underline-offset-2 transition-colors duration-[160ms] hover:text-navy hover:underline`;

  return (
    <dl
      className={
        isFooter
          ? "mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm lg:grid-cols-3"
          : "grid grid-cols-2 gap-x-4 gap-y-5"
      }
    >
      <div>
        <dt className={labelClass}>상호명</dt>
        <dd className={valueClass}>{nap.tradeName}</dd>
      </div>
      <div>
        <dt className={labelClass}>대표자</dt>
        <dd className={valueClass}>{nap.representative}</dd>
      </div>
      <div className={isFooter ? "col-span-2 lg:col-span-1" : "col-span-2"}>
        <dt className={labelClass}>주소</dt>
        <dd className={`${valueClass} leading-relaxed`}>{nap.address}</dd>
      </div>
      <div>
        <dt className={labelClass}>전화번호</dt>
        <dd className={isFooter ? "mt-1" : valueClass}>
          {nap.phone ? (
            <a href={getPhoneHref(nap.phone)} className={linkClass}>
              {nap.phone}
            </a>
          ) : (
            "문의 시 안내"
          )}
        </dd>
      </div>
      <div>
        <dt className={labelClass}>팩스</dt>
        <dd className={valueClass}>{nap.fax}</dd>
      </div>
      <div className={isFooter ? undefined : "col-span-2 sm:col-span-1"}>
        <dt className={labelClass}>이메일</dt>
        <dd className={isFooter ? "mt-1" : valueClass}>
          <a
            href={getMailtoHref(nap.email)}
            className={`${linkClass} break-all ${isFooter ? "text-[0.8125rem] sm:text-sm" : ""}`}
          >
            {nap.email}
          </a>
        </dd>
      </div>
      <div className={isFooter ? undefined : "col-span-2 sm:col-span-1"}>
        <dt className={labelClass}>홈페이지</dt>
        <dd className={isFooter ? "mt-1" : valueClass}>
          <a
            href={nap.websiteUrl}
            className={`${linkClass} break-all`}
          >
            {nap.websiteUrl.replace(/^https?:\/\//, "")}
          </a>
        </dd>
      </div>
      {showOpeningHours ? (
        <div
          className={
            isFooter
              ? "col-span-2 lg:order-last lg:col-span-3"
              : "col-span-2 border-t border-beige-dark pt-5"
          }
        >
          <dt className={labelClass}>운영시간</dt>
          <dd className={isFooter ? "mt-3" : "mt-3"}>
            <OfficeHoursDetail variant={isFooter ? "footer" : "default"} />
            <span
              className={
                isFooter ? "mt-3 block text-white/60" : "mt-3 block text-navy/70"
              }
            >
              {nap.openingHoursNote}
            </span>
          </dd>
        </div>
      ) : null}
      {showBusinessRegistration ? (
        <div className={isFooter ? undefined : "col-span-2"}>
          <dt className={labelClass}>사업자등록번호</dt>
          <dd className={valueClass}>{nap.businessRegistrationNumber}</dd>
        </div>
      ) : null}
      {showBusinessRegistration ? (
        // 법무사는 사무소가 있는 지역의 지방법무사회에 가입해야 한다 — JSON-LD memberOf 와 같은 내용을 화면에도 보인다.
        <div className={isFooter ? undefined : "col-span-2"}>
          <dt className={labelClass}>소속</dt>
          <dd className={valueClass}>대한법무사협회 · 부산지방법무사회</dd>
        </div>
      ) : null}
    </dl>
  );
}
