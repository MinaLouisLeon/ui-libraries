import type { RadioOptions } from "@mihawksolutions/core";
import { radio, toggleVariant } from "@mihawksolutions/core";
import type { CSSProperties, HTMLAttributes, InputHTMLAttributes, ReactNode } from "react";
import { createContext, useContext, useId, useState } from "react";
import { focusRingCss, useControlled } from "./interaction";
import { partCss, toggleRoot, visuallyHidden } from "./partStyle";
import { useMihawkTheme } from "./theme";
import { useComponentEffects } from "./useComponentEffects";
import { useComponentParts } from "./useComponentParts";

type Group = {
  name: string;
  value: string | undefined;
  select: (value: string) => void;
  disabled: boolean;
};

const GroupContext = createContext<Group | undefined>(undefined);

export type RadioGroupProps = Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue"> & {
  /** The group's name for screen readers. Or pass `aria-labelledby`. */
  label?: string;
  /** The chosen radio's value. Leave out to let the group keep its own state. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** The form field name. Default: a generated one. */
  name?: string;
  disabled?: boolean;
  children: ReactNode;
};

/**
 * A set of radios where one is chosen (`role="radiogroup"`). The radios are real
 * `<input type="radio">`s sharing a name, so arrow keys move the choice as usual.
 */
export function RadioGroup({
  label,
  value,
  defaultValue,
  onValueChange,
  name,
  disabled = false,
  children,
  style,
  ...rest
}: RadioGroupProps) {
  const ownName = useId();
  const [current, select] = useControlled<string | undefined>(value, defaultValue, (next) => {
    if (next !== undefined) onValueChange?.(next);
  });
  return (
    <GroupContext value={{ name: name ?? ownName, value: current, select, disabled }}>
      <div
        {...rest}
        role="radiogroup"
        aria-label={label}
        aria-disabled={disabled || undefined}
        style={{ display: "flex", flexDirection: "column", gap: 8, ...style }}
      >
        {children}
      </div>
    </GroupContext>
  );
}

export type RadioProps = RadioOptions &
  Omit<
    InputHTMLAttributes<HTMLInputElement>,
    "type" | "checked" | "disabled" | "value" | "style"
  > & {
    /** This radio's value in its RadioGroup. */
    value: string;
    label?: string;
    style?: CSSProperties;
  };

/**
 * mihawk-design kit's Radio. Inside a RadioGroup it is checked when the group's value is its
 * own; `checked` overrides that (or sets it when used without a group).
 */
export function Radio({
  value,
  checked,
  disabled,
  label,
  style,
  onChange,
  onFocus,
  onBlur,
  ...input
}: RadioProps) {
  const { tokens, mode } = useMihawkTheme();
  const group = useContext(GroupContext);
  const on = checked ?? group?.value === value;
  const off = Boolean(disabled ?? group?.disabled);
  const variantValues = toggleVariant({ checked: on });
  const parts = useComponentParts(radio, variantValues);
  const effects = useComponentEffects(radio, variantValues, parts);
  const [focusRing, setFocusRing] = useState(false);

  return (
    <label data-mihawk-component="radio" style={toggleRoot(partCss(parts.root), off, style)}>
      <input
        {...input}
        type="radio"
        name={input.name ?? group?.name}
        value={value}
        checked={on}
        disabled={off}
        onChange={(event) => {
          onChange?.(event);
          if (event.currentTarget.checked) group?.select(value);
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
          ...partCss(parts.outer),
          ...(focusRing ? focusRingCss(tokens, mode) : {}),
        }}
      >
        {parts.dot.visible !== false && (
          <span style={{ display: "block", flexShrink: 0, ...partCss(parts.dot) }} />
        )}
        {effects.layers}
      </span>
      {label !== undefined && <span style={partCss(parts.label)}>{label}</span>}
    </label>
  );
}
