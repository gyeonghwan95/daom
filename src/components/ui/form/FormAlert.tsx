import type { ReactNode } from "react";
import { ErrorIcon } from "./icons";

/**
 * 폼 위쪽 알림 — 전송 실패나 확인할 항목을 한 줄로 알린다.
 * 첫 오류 칸이 없을 때 useFocusFirstInvalid가 이 상자로 초점을 옮긴다(data-form-alert).
 */
export function FormAlert({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="form-alert" data-form-alert tabIndex={-1}>
      <ErrorIcon />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
