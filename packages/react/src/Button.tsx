import type { ButtonOptions } from "@mihawksolutions/core";
import { button, buttonVariant, resolveColor, resolveComponent } from "@mihawksolutions/core";
import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from "react";
import { useState } from "react";
import { partCss, tint } from "./partStyle";
import { useMihawkTheme } from "./theme";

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
  const { tokens, mode, kit } = useMihawkTheme();
  const parts = resolveComponent(
    button,
    buttonVariant({ kind, size, disabled }),
    tokens,
    mode,
    kit,
  );
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [focusRing, setFocusRing] = useState(false);
  const labelColor = parts.label.color ?? "currentColor";

  const root: CSSProperties = {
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
    ...(!disabled && (pressed || hovered)
      ? { backgroundImage: tint(labelColor, pressed ? 16 : 8) }
      : {}),
    ...(focusRing
      ? {
          outline: `2px solid ${resolveColor("$color.primary", tokens, mode)}`,
          outlineOffset: 2,
        }
      : { outline: "none" }),
    ...style,
  };

  return (
    <button
      {...rest}
      type={type}
      disabled={disabled}
      data-mihawk-component="button"
      style={root}
      onFocus={(event) => {
        setFocusRing(event.currentTarget.matches(":focus-visible"));
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setFocusRing(false);
        onBlur?.(event);
      }}
      onPointerEnter={(event) => {
        setHovered(true);
        onPointerEnter?.(event);
      }}
      onPointerLeave={(event) => {
        setHovered(false);
        setPressed(false);
        onPointerLeave?.(event);
      }}
      onPointerDown={(event) => {
        setPressed(true);
        onPointerDown?.(event);
      }}
      onPointerUp={(event) => {
        setPressed(false);
        onPointerUp?.(event);
      }}
    >
      {icon !== undefined && (
        <span
          aria-hidden
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            width: parts.icon.iconSize,
            height: parts.icon.iconSize,
            fontSize: parts.icon.iconSize,
            color: parts.icon.color,
          }}
        >
          {icon}
        </span>
      )}
      <span style={partCss(parts.label)}>{children ?? label}</span>
    </button>
  );
}
