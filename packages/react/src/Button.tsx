import type { ButtonOptions } from "@mihawksolutions/core";
import { button, buttonVariant } from "@mihawksolutions/core";
import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from "react";
import { useInteraction } from "./interaction";
import { partCss } from "./partStyle";
import { useMihawkTheme } from "./theme";
import { useComponentEffects } from "./useComponentEffects";
import { useComponentParts } from "./useComponentParts";

export type ButtonProps = ButtonOptions &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "disabled"> & {
    /** The text. `children` can be used instead. */
    label?: string;
    /** Drawn before the label in the label's colour (use `currentColor` in SVGs). */
    icon?: ReactNode;
  };

/**
 * mihawk-design kit's Button: a real `<button>`, styled from the theme's tokens like the kit.
 * Hover and press add a light tint of the label colour; keyboard focus shows a ring.
 */
export function Button({
  kind,
  size,
  disabled,
  label,
  icon,
  children,
  type = "button",
  style,
  onFocus,
  onBlur,
  onPointerEnter,
  onPointerLeave,
  onPointerDown,
  onPointerUp,
  ...rest
}: ButtonProps) {
  const { tokens, mode } = useMihawkTheme();
  const variantValues = buttonVariant({ kind, size, disabled });
  const parts = useComponentParts(button, variantValues);
  const effects = useComponentEffects(button, variantValues, parts);
  const { handlers, feedback } = useInteraction<HTMLButtonElement>({
    onFocus,
    onBlur,
    onPointerEnter,
    onPointerLeave,
    onPointerDown,
    onPointerUp,
  });

  const root: CSSProperties = {
    ...effects.hostStyle,
    boxSizing: "border-box",
    display: "inline-flex",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    margin: 0,
    border: "none",
    whiteSpace: "nowrap",
    cursor: disabled ? "default" : "pointer",
    ...partCss(parts.root),
    ...feedback(parts.label.color ?? "currentColor", disabled, tokens, mode),
    ...style,
  };

  return (
    <button
      {...rest}
      {...handlers}
      type={type}
      disabled={disabled}
      data-mihawk-component="button"
      style={root}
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

/** An app-supplied icon, sized and coloured like the kit's icon node. */
export function IconSlot({
  size,
  color,
  children,
}: {
  size: number | undefined;
  color: string | undefined;
  children: ReactNode;
}) {
  return (
    <span
      aria-hidden
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        width: size,
        height: size,
        fontSize: size,
        color,
      }}
    >
      {children}
    </span>
  );
}
