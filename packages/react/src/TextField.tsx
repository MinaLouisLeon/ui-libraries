import type { TextFieldOptions } from "@mihawksolutions/core";
import { resolveColor, textField, textFieldVariant } from "@mihawksolutions/core";
import type { CSSProperties, InputHTMLAttributes } from "react";
import { useId, useState } from "react";
import { partCss } from "./partStyle";
import { useMihawkTheme } from "./theme";
import { useComponentEffects } from "./useComponentEffects";
import { useComponentParts } from "./useComponentParts";

export type TextFieldProps = TextFieldOptions &
  Omit<InputHTMLAttributes<HTMLInputElement>, "disabled" | "style"> & {
    label: string;
    /** Help under the box. An `error` string replaces it. */
    helper?: string;
    /** Style of the whole field (label, box and helper). */
    style?: CSSProperties;
  };

/**
 * mihawk-design kit's Text field: a label linked to its input, the box, and helper or error
 * text that the input is described by. The box's border turns primary while typing.
 */
export function TextField({
  label,
  helper,
  error,
  disabled,
  style,
  id,
  onFocus,
  onBlur,
  ...input
}: TextFieldProps) {
  const { tokens, mode } = useMihawkTheme();
  const variantValues = textFieldVariant({ error, disabled });
  const parts = useComponentParts(textField, variantValues);
  const effects = useComponentEffects(textField, variantValues, parts);
  const ownId = useId();
  const inputId = id ?? `${ownId}-input`;
  const helperId = `${ownId}-helper`;
  const [focused, setFocused] = useState(false);
  const message = typeof error === "string" && error !== "" ? error : helper;
  const invalid = Boolean(error) && !disabled;

  const box = partCss(parts.box);
  if (focused && !invalid && parts.box.border) {
    box.border = `${parts.box.border.width}px solid ${resolveColor("$color.primary", tokens, mode)}`;
  }

  return (
    <div
      data-mihawk-component="text-field"
      style={{
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        width: "100%",
        ...partCss(parts.root),
        ...style,
      }}
    >
      <label htmlFor={inputId} style={{ ...partCss(parts.label), margin: 0 }}>
        {label}
      </label>
      <div
        style={{
          ...effects.hostStyle,
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          width: "100%",
          ...box,
        }}
      >
        <input
          {...input}
          id={inputId}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          aria-describedby={message ? helperId : undefined}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={{
            display: "block",
            flex: "1 1 0",
            minWidth: 0,
            border: "none",
            outline: "none",
            background: "transparent",
            padding: 0,
            margin: 0,
            ...partCss(parts.input),
          }}
        />
        {effects.layers}
      </div>
      {message && (
        <p id={helperId} style={{ ...partCss(parts.helper), margin: 0 }}>
          {message}
        </p>
      )}
    </div>
  );
}
