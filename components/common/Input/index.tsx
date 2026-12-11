"use client";
import { useId } from "react";
import type { ChangeEvent, InputHTMLAttributes } from "react";
import { cn } from "@/utils/format";
import { DatePicker } from "@/components/common/DatePicker";

/** Callers keep their `(event) => event.target.value` handlers when a custom control replaces a native one. */
function fakeEvent<T>(value: string) {
  return { target: { value }, currentTarget: { value } } as unknown as ChangeEvent<T>;
}

/** Text field with its label; `type="date"` renders the system date picker. */
export function Input({
  label,
  error,
  className,
  id,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = error ? `${inputId}-error` : undefined;
  return (
    <div className={cn("field", className)}>
      <label htmlFor={inputId}>
        {label}
        {props.required && (
          <span aria-hidden="true" className="text-teal-700">
            {" "}
            *
          </span>
        )}
      </label>
      {props.type === "date" ? (
        <DatePicker
          id={inputId}
          value={String(props.value ?? "")}
          min={props.min !== undefined ? String(props.min) : undefined}
          max={props.max !== undefined ? String(props.max) : undefined}
          disabled={props.disabled}
          invalid={!!error}
          describedBy={errorId}
          onChange={(value) => props.onChange?.(fakeEvent<HTMLInputElement>(value))}
        />
      ) : (
        <input
          id={inputId}
          aria-label={label || undefined}
          aria-invalid={!!error}
          aria-describedby={errorId}
          {...props}
        />
      )}
      {error && (
        <p id={errorId} className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}
