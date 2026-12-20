import {
  cloneElement,
  isValidElement,
  useId,
  type ReactElement,
  type ReactNode,
} from "react";
import { FormBadge } from "./FormBadge";
import { ErrorIcon } from "./icons";

type ControlProps = {
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-required"?: boolean | "true" | "false";
};

export type FormFieldProps = {
  label: ReactNode;
  /** 필수 칸: "필수" 표시와 aria-required를 붙인다 */
  required?: boolean;
  /** 선택 칸임을 밝힐 때 "선택" 표시 */
  optional?: boolean;
  /** 칸 아래 도움말 */
  hint?: ReactNode;
  /** 칸 아래 오류 문구 — 있으면 입력란을 오류 상태로 바꾸고 읽어 준다 */
  error?: string | null;
  className?: string;
  /** 입력란 하나(TextInput·SelectInput·TextArea 또는 input/select/textarea) */
  children: ReactElement<ControlProps>;
};

/**
 * 라벨·필수/선택 표시·도움말·오류를 입력란과 이어 주는 칸.
 * 입력란에 id·aria-describedby·aria-invalid를 채워 화면 낭독기와 첫 오류 이동이 같은 방식으로 동작한다.
 */
export function FormField({
  label,
  required,
  optional,
  hint,
  error,
  className,
  children,
}: FormFieldProps) {
  const autoId = useId();
  const child = isValidElement(children) ? children : null;
  const id = child?.props.id ?? `field-${autoId}`;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy =
    [child?.props["aria-describedby"], hintId, errorId].filter(Boolean).join(" ") ||
    undefined;

  return (
    <div className={className}>
      <label htmlFor={id} className="form-field__label">
        <span>{label}</span>
        {required ? <FormBadge kind="required" /> : null}
        {!required && optional ? <FormBadge kind="optional" /> : null}
      </label>
      {child
        ? cloneElement(child, {
            id,
            "aria-describedby": describedBy,
            "aria-invalid": error ? true : child.props["aria-invalid"],
            "aria-required": required ? true : child.props["aria-required"],
          })
        : children}
      {hint ? (
        <p id={hintId} className="form-field__hint">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="form-field__error">
          <ErrorIcon />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
