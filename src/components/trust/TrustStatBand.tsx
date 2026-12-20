import Link from "next/link";
import { CountUp } from "@/components/motion/CountUp";
import { animateOrder } from "@/lib/animate-style";

export type TrustStat = {
  value: string;
  label: string;
  hint?: string;
  href: string;
};

type TrustStatBandProps = {
  items: TrustStat[];
  /** 띠 위 작은 제목. 비우면 그리지 않는다 */
  title?: string;
  /** 띠 아래 한 줄(확인 날짜 등) */
  note?: string;
  className?: string;
  labelledBy?: string;
};

/** "27회" → 숫자와 단위를 나눠 숫자를 크게 보여 준다 */
function splitValue(value: string): { number: string; unit: string } {
  const match = value.match(/^([\d.,]+)(.*)$/);
  if (!match) return { number: value, unit: "" };
  return { number: match[1], unit: match[2].trim() };
}

/**
 * 신뢰 근거 숫자 띠. 자격·표창·강의·위촉·언론·후기 숫자를 크게 보여 주고, 숫자마다 근거 기록으로 이어진다.
 * 숫자는 lawyer-profile·강의 기록·언론 기사·네이버 후기에서 계산한 값만 넣는다(직접 적은 숫자 금지).
 */
export function TrustStatBand({ items, title, note, className = "", labelledBy }: TrustStatBandProps) {
  if (items.length === 0) return null;

  return (
    <div className={`trust-band ${className}`.trim()}>
      {title ? (
        <p className="trust-band__title" id={labelledBy}>
          {title}
        </p>
      ) : null}
      <ul className="trust-band__list" aria-labelledby={title ? labelledBy : undefined}>
        {items.map((item, index) => {
          const { number, unit } = splitValue(item.value);
          return (
            <li key={item.label} className="trust-band__cell" data-animate style={animateOrder(index)}>
              <Link href={item.href} className="trust-band__item spotlight">
                <span className="trust-band__value">
                  {/^\d+$/.test(number) ? (
                    <CountUp value={Number(number)} className="trust-band__number" />
                  ) : (
                    <span className="trust-band__number">{number}</span>
                  )}
                  {unit ? <span className="trust-band__unit">{unit}</span> : null}
                </span>
                <span className="trust-band__label">{item.label}</span>
                {item.hint ? <span className="trust-band__hint">{item.hint}</span> : null}
                <span className="trust-band__chevron" aria-hidden="true">
                  ›
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {note ? <p className="trust-band__note">{note}</p> : null}
    </div>
  );
}
