type ConsultationFeeNoticeProps = {
  className?: string;
  theme?: "light" | "dark" | "muted";
};

export function ConsultationFeeNotice({
  className = "",
  theme = "muted",
}: ConsultationFeeNoticeProps) {
  const themeClass = {
    light: "text-navy/50",
    dark: "text-white/45",
    muted: "text-navy/45",
  }[theme];

  return (
    <p className={`text-xs leading-relaxed ${themeClass} ${className}`}>
      {/* 맡길지 정하는 안내 문장은 본문 상담 상자에 이미 있어 여기서는 비용 구분만 적는다(같은 문장 반복 방지) */}
      ※ 법무사 보수와 세금·수수료는 나눠 알려 드리고, 확정 금액은 서류를 확인한 뒤
      말씀드립니다.
    </p>
  );
}
