import type { ComponentProps } from "react";

function withControl(className?: string) {
  return className ? `form-control ${className}` : "form-control";
}

/** 글자 입력란 — 사이트 공통 모양(16px, 같은 테두리·포커스·오류 표시) */
export function TextInput({ className, ...props }: ComponentProps<"input">) {
  return <input {...props} className={withControl(className)} />;
}

/** 고르기 칸 — 운영체제마다 다른 기본 화살표 대신 같은 화살표를 쓴다 */
export function SelectInput({ className, ...props }: ComponentProps<"select">) {
  return <select {...props} className={withControl(className)} />;
}

/** 여러 줄 입력란 */
export function TextArea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea {...props} className={withControl(className)} />;
}
