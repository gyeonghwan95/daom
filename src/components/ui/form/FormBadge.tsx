/** 칸 이름 옆 "필수"·"선택" 표시 — 모든 폼에서 같은 모양 */
export function FormBadge({ kind }: { kind: "required" | "optional" }) {
  return kind === "required" ? (
    <span className="form-badge form-badge--required">필수</span>
  ) : (
    <span className="form-badge form-badge--optional">선택</span>
  );
}
