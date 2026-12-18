import type { CheckboxOptions } from "@mihawksolutions/core";
import { checkbox, toggleVariant } from "@mihawksolutions/core";
import type { CSSProperties, InputHTMLAttributes } from "react";
import { useState } from "react";
import { Glyph } from "./Glyph";
import { focusRingCss, useControlled } from "./interaction";
import { partCss, toggleRoot, visuallyHidden } from "./partStyle";
import { useMihawkTheme } from "./theme";
import { useComponentEffects } from "./useComponentEffects";
import { useComponentParts } from "./useComponentParts";

export type CheckboxProps = CheckboxOptions &
  Omit<
    InputHTMLAttributes<HTMLInputElement>,
    "type" | "checked" | "defaultChecked" | "disabled" | "style"
  > & {
    label?: string;
    /** Starting state when `checked` isn't given (the checkbox then keeps its own state). */
    defaultChecked?: boolean;
    onCheckedChange?: (checked: boolean) => void;
    style?: CSSProperties;
  };

/**
 * mihawk-design kit's Checkbox: a real `<input type="checkbox">` (hidden, so keyboards, forms
 * and screen readers work as usual) drawn as the kit's box, inside its `<label>`.
 */
export function Checkbox({
  checked,
  defaultChecked = false,
  onCheckedChange,
  disabled,
  label,
  style,
  onChange,
  onFocus,
  onBlur,
  ...input
}: CheckboxProps) {
  const { tokens, mode } = useMihawkTheme();
  const [on, setOn] = useControlled(checked, defaultChecked, onCheckedChange);
  const variantValues = toggleVariant({ checked: on });
  const parts = useComponentParts(checkbox, variantValues);
  const effects = useComponentEffects(checkbox, variantValues, parts);
  const [focusRing, setFocusRing] = useState(false);

  return (
    <label
      data-mihawk-component="checkbox"
      style={toggleRoot(partCss(parts.root), disabled, style)}
    >
      <input
        {...input}
        type="checkbox"
        checked={on}
        disabled={disabled}
        onChange={(event) => {
          onChange?.(event);
          setOn(event.currentTarget.checked);
        }}
        onFocus={(event) => {
          setFocusRing(event.currentTarget.matches(":focus-visible"));
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocusRing(false);
          onBlur?.(event);
        }}
        style={visuallyHidden}
      />
      <span
        aria-hidden
        style={{
          boxSizing: "border-box",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          ...effects.hostStyle,
          ...partCss(parts.box),
          ...(focusRing ? focusRingCss(tokens, mode) : {}),
        }}
      >
        {parts.check.visible !== false && parts.check.icon && (
          <Glyph
            role={parts.check.icon}
            size={parts.check.iconSize ?? 16}
            color={parts.check.color ?? "currentColor"}
          />
        )}
        {effects.layers}
      </span>
      {label !== undefined && <span style={partCss(parts.label)}>{label}</span>}
    </label>
  );
}
