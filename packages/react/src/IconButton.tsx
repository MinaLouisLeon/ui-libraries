import type { IconButtonOptions } from "@mihawksolutions/core";
import { DISABLED_OPACITY, iconButton, iconButtonVariant } from "@mihawksolutions/core";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { IconSlot } from "./Button";
import { Glyph } from "./Glyph";
import { useInteraction } from "./interaction";
import { partCss } from "./partStyle";
import { useMihawkTheme } from "./theme";
import { useComponentEffects } from "./useComponentEffects";
import { useComponentParts } from "./useComponentParts";

export type IconButtonProps = IconButtonOptions &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "disabled" | "children"> & {
    /** What the button does, for screen readers and as a tooltip (it shows no text). */
    label: string;
    /** Drawn in the kit's icon colour (use `currentColor` in SVGs). Default: a plus. */
    icon?: ReactNode;
  };

/** mihawk-design kit's Icon button: a round `<button>` named by `label`. */
export function IconButton({
  kind,
  disabled,
  label,
  icon,
  type = "button",
  title,
  style,
  onFocus,
  onBlur,
  onPointerEnter,
  onPointerLeave,
  onPointerDown,
  onPointerUp,
  ...rest
}: IconButtonProps) {
  const { tokens, mode } = useMihawkTheme();
  const variantValues = iconButtonVariant({ kind });
  const parts = useComponentParts(iconButton, variantValues);
  const effects = useComponentEffects(iconButton, variantValues, parts);
  const { handlers, feedback } = useInteraction<HTMLButtonElement>({
    onFocus,
    onBlur,
    onPointerEnter,
    onPointerLeave,
    onPointerDown,
    onPointerUp,
  });
  const size = parts.icon.iconSize ?? 18;
  const color = parts.icon.color ?? "currentColor";

  return (
    <button
      {...rest}
      {...handlers}
      type={type}
      disabled={disabled}
      aria-label={label}
      title={title ?? label}
      data-mihawk-component="icon-button"
      style={{
        ...effects.hostStyle,
        boxSizing: "border-box",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        margin: 0,
        padding: 0,
        border: "none",
        cursor: disabled ? "default" : "pointer",
        ...partCss(parts.root),
        ...(disabled ? { opacity: DISABLED_OPACITY } : {}),
        ...feedback(color, disabled, tokens, mode),
        ...style,
      }}
    >
      {icon === undefined ? (
        <Glyph role="add" size={size} color={color} />
      ) : (
        <IconSlot size={size} color={color}>
          {icon}
        </IconSlot>
      )}
      {effects.layers}
    </button>
  );
}
