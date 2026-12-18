import type { ChipOptions } from "@mihawksolutions/core";
import { DISABLED_OPACITY, chip, chipVariant } from "@mihawksolutions/core";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { IconSlot } from "./Button";
import { useControlled, useInteraction } from "./interaction";
import { partCss } from "./partStyle";
import { useMihawkTheme } from "./theme";
import { useComponentEffects } from "./useComponentEffects";
import { useComponentParts } from "./useComponentParts";

export type ChipProps = ChipOptions &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "disabled" | "onChange"> & {
    label?: string;
    /** Drawn before the label (use `currentColor` in SVGs). */
    icon?: ReactNode;
    /** Starting state when `selected` isn't given (the chip then keeps its own state). */
    defaultSelected?: boolean;
    onSelectedChange?: (selected: boolean) => void;
  };

/**
 * mihawk-design kit's Chip: a toggle `<button>` (`aria-pressed`), for filters and choices.
 * Pass `selected` to control it, or `defaultSelected` to let it keep its own state.
 */
export function Chip({
  selected,
  defaultSelected = false,
  onSelectedChange,
  disabled,
  label,
  icon,
  children,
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
}: ChipProps) {
  const { tokens, mode } = useMihawkTheme();
  const [on, setOn] = useControlled(selected, defaultSelected, onSelectedChange);
  const variantValues = chipVariant({ selected: on });
  const parts = useComponentParts(chip, variantValues);
  const effects = useComponentEffects(chip, variantValues, parts);
  const { handlers, feedback } = useInteraction<HTMLButtonElement>({
    onFocus,
    onBlur,
    onPointerEnter,
    onPointerLeave,
    onPointerDown,
    onPointerUp,
  });

  return (
    <button
      {...rest}
      {...handlers}
      type={type}
      disabled={disabled}
      aria-pressed={on}
      data-mihawk-component="chip"
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) setOn(!on);
      }}
      style={{
        ...effects.hostStyle,
        boxSizing: "border-box",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        margin: 0,
        whiteSpace: "nowrap",
        cursor: disabled ? "default" : "pointer",
        ...partCss(parts.root),
        ...(disabled ? { opacity: DISABLED_OPACITY } : {}),
        ...feedback(parts.label.color ?? "currentColor", disabled, tokens, mode),
        ...style,
      }}
    >
      {icon !== undefined && (
        <IconSlot size={parts.icon.iconSize} color={parts.icon.color}>
          {icon}
        </IconSlot>
      )}
      <span style={partCss(parts.label)}>{children ?? label}</span>
      {effects.layers}
    </button>
  );
}
