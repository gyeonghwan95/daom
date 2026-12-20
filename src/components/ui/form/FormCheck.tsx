import { useId, type ComponentProps, type ReactNode } from "react";
import { ErrorIcon } from "./icons";

type FormCheckProps = Omit<ComponentProps<"input">, "type" | "children"> & {
  children: ReactNode;
  error?: string | null;
  /** 칸 전체 클래스 추가 */
  boxClassName?: string;
};

/**
 * 동의·선택 체크박스. 글자를 눌러도 체크되고, 오류가 있으면 테두리와 문구로 알린다.
 */
export function FormCheck({
  children,
  error,
  boxClassName,
  id,
  ...inputProps
}: FormCheckProps) {
  const autoId = useId();
  const inputId = id ?? `check-${autoId}`;
  const errorId = error ? `${inputId}-error` : undefined;

  return (
    <div>
      <label
        htmlFor={inputId}
        className={`form-check${error ? " form-check--invalid" : ""}${boxClassName ? ` ${boxClassName}` : ""}`}
      >
        <input
          {...inputProps}
          id={inputId}
          type="checkbox"
          aria-invalid={error ? true : inputProps["aria-invalid"]}
          aria-describedby={errorId}
        />
        <span className="min-w-0">{children}</span>
      </label>
      {error ? (
        <p id={errorId} className="form-field__error">
          <ErrorIcon />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
