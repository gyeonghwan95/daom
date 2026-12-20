type PreviewRow = { label: string; value: string };

type InquiryPreviewCardProps = {
  rows: PreviewRow[];
  contactReady: boolean;
  agreed: boolean;
};

/** 전화번호·이메일은 미리보기에서 가운데를 가린다(옆 사람이 화면을 봐도 안전하게) */
export function maskContact(raw: string): string {
  const value = raw.trim();
  if (!value) return "";
  if (value.includes("@")) {
    const [id, domain] = value.split("@");
    return `${id.slice(0, 2)}${"*".repeat(Math.max(1, id.length - 2))}@${domain ?? ""}`;
  }
  const digits = value.replace(/\D/g, "");
  if (digits.length < 7) return value;
  return `${digits.slice(0, 3)}-****-${digits.slice(-4)}`;
}

/**
 * 제출 직전 '법무사에게 이렇게 전달됩니다' 미리보기 — 칸을 채울 때마다 한 줄씩 미끄러져 들어온다.
 * 꼭 필요한 두 가지(연락처·동의)가 채워지면 "보낼 준비가 됐습니다"로 바뀐다. 보내는 내용은 바꾸지 않는다.
 */
export function InquiryPreviewCard({ rows, contactReady, agreed }: InquiryPreviewCardProps) {
  const ready = contactReady && agreed;
  return (
    <section className={`inquiry-preview ${ready ? "is-ready" : ""}`} aria-label="보내기 전 미리보기">
      <div className="inquiry-preview__head">
        <p className="inquiry-preview__title">법무사에게 이렇게 전달됩니다</p>
        <ul className="inquiry-preview__checks">
          <li className={contactReady ? "is-on" : ""}>연락처</li>
          <li className={agreed ? "is-on" : ""}>동의</li>
        </ul>
      </div>
      {rows.length > 0 ? (
        <dl className="inquiry-preview__rows">
          {rows.map((row) => (
            <div key={row.label} className="inquiry-preview__row">
              <dt>{row.label}</dt>
              <dd>{row.value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="inquiry-preview__empty">위 칸을 채우시면 여기에 한 줄씩 정리됩니다.</p>
      )}
      <p className="inquiry-preview__status" aria-live="polite">
        {ready ? "보낼 준비가 됐습니다. 아래 버튼을 눌러 주세요." : "연락처와 동의만 있으면 보낼 수 있습니다."}
      </p>
    </section>
  );
}
