import type { SwitchOptions } from "@mihawksolutions/core";
import { switchControl, toggleVariant } from "@mihawksolutions/core";
import type { ButtonHTMLAttributes } from "react";
import { focusRingCss, useControlled, useInteraction } from "./interaction";
import { useMihawkMotion } from "./motionContext";
import { partCss, toggleRoot } from "./partStyle";
import { useMihawkTheme } from "./theme";
import { useReducedMotion } from "./useReducedMotion";
import { useComponentEffects } from "./useComponentEffects";
import { useComponentParts } from "./useComponentParts";

/** How long the knob takes to slide, before the motion provider's time scale. */
const SLIDE_MS = 150;

export type SwitchProps = SwitchOptions &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "disabled" | "onChange"> & {
    /** Shown before the track and used as the switch's name. Without it, pass `aria-label`. */
    label?: string;
    /** Starting state when `checked` isn't given (the switch then keeps its own state). */
    defaultChecked?: boolean;
    onCheckedChange?: (checked: boolean) => void;
  };

/**
 * mihawk-design kit's Switch: a `<button role="switch">` whose knob slides along the track
 * (instantly when the user asks for reduced motion).
 */
export function Switch({
  checked,
  defaultChecked = false,
  onCheckedChange,
  disabled,
  label,
  type = "button",
  style,
  onClick,
  onFocus,
  onBlur,
  onPointerEnter,
  onPointerLeave,
  onPointerDown,
  onPointerUp,
  ...rest
}: SwitchProps) {
  const { tokens, mode } = useMihawkTheme();
  const [on, setOn] = useControlled(checked, defaultChecked, onCheckedChange);
  const variantValues = toggleVariant({ checked: on });
  const parts = useComponentParts(switchControl, variantValues);
  const effects = useComponentEffects(switchControl, variantValues, parts);
  const { timeScale } = useMihawkMotion();
  const reducedMotion = useReducedMotion();
  const { handlers, focusRing } = useInteraction<HTMLButtonElement>({
    onFocus,
    onBlur,
    onPointerEnter,
    onPointerLeave,
    onPointerDown,
    onPointerUp,
  });
  const duration = reducedMotion || timeScale <= 0 ? 0 : SLIDE_MS / timeScale;
  const { x = 0, y = 0, ...knob } = parts.knob;

  return (
    <button
      {...rest}
      {...handlers}
      type={type}
      role="switch"
      aria-checked={on}
      disabled={disabled}
      data-mihawk-component="switch"
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) setOn(!on);
      }}
      style={toggleRoot(
        {
          margin: 0,
          padding: 0,
          border: "none",
          background: "none",
          outline: "none",
          textAlign: "start",
          ...partCss(parts.root),
        },
        disabled,
        style,
      )}
    >
      {label !== undefined && (
        <span style={{ flex: "1 1 auto", ...partCss(parts.label) }}>{label}</span>
      )}
      <span
        aria-hidden
        style={{
          position: "relative",
          boxSizing: "border-box",
          display: "block",
          flexShrink: 0,
          transition: `background-color ${duration}ms ease-out`,
          ...effects.hostStyle,
          ...partCss(parts.track),
          ...(focusRing ? focusRingCss(tokens, mode) : {}),
        }}
      >
        <span
          style={{
            position: "absolute",
            top: y,
            insetInlineStart: x,
            transition: `inset-inline-start ${duration}ms ease-out, background-color ${duration}ms ease-out`,
            ...partCss(knob),
          }}
        />
        {effects.layers}
      </span>
    </button>
  );
}
