import type { ListItemOptions } from "@mihawksolutions/core";
import { DISABLED_OPACITY, listItem, listItemVariant } from "@mihawksolutions/core";
import type { HTMLAttributes, MouseEventHandler, ReactNode } from "react";
import { IconSlot } from "./Button";
import { Glyph } from "./Glyph";
import { useInteraction } from "./interaction";
import { partCss } from "./partStyle";
import { useMihawkTheme } from "./theme";
import { useComponentEffects } from "./useComponentEffects";
import { useComponentParts } from "./useComponentParts";

export type ListItemProps = ListItemOptions &
  Omit<HTMLAttributes<HTMLElement>, "title" | "onClick"> & {
    title: string;
    /** One line under the title, cut with an ellipsis. */
    subtitle?: string;
    /** Drawn before the texts in the kit's icon colour (use `currentColor` in SVGs). */
    icon?: ReactNode;
    /** Makes the row a button. */
    onClick?: MouseEventHandler<HTMLElement>;
    /** Shows the trailing chevron. Default: when the row can be pressed. */
    chevron?: boolean;
  };

/**
 * mihawk-design kit's List item. With `onClick` it is a full-width `<button>` with hover, press
 * and a keyboard focus ring; without, a plain row. The chevron flips in right-to-left layouts.
 */
export function ListItem({
  title,
  subtitle,
  icon,
  onClick,
  chevron,
  disabled,
  style,
  onFocus,
  onBlur,
  onPointerEnter,
  onPointerLeave,
  onPointerDown,
  onPointerUp,
  ...rest
}: ListItemProps) {
  const { tokens, mode } = useMihawkTheme();
  const variantValues = listItemVariant();
  const parts = useComponentParts(listItem, variantValues);
  const effects = useComponentEffects(listItem, variantValues, parts);
  const pressable = onClick !== undefined;
  const { handlers, feedback } = useInteraction<HTMLElement>({
    onFocus,
    onBlur,
    onPointerEnter,
    onPointerLeave,
    onPointerDown,
    onPointerUp,
  });

  const rootStyle = {
    ...effects.hostStyle,
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    margin: 0,
    border: "none",
    textAlign: "start",
    ...partCss(parts.root),
    ...(pressable
      ? {
          cursor: disabled ? "default" : "pointer",
          ...feedback(parts.title.color ?? "currentColor", disabled, tokens, mode),
        }
      : {}),
    ...(disabled ? { opacity: DISABLED_OPACITY } : {}),
    ...style,
  } as const;

  const content = (
    <>
      {icon !== undefined && (
        <IconSlot size={parts.icon.iconSize} color={parts.icon.color}>
          {icon}
        </IconSlot>
      )}
      <span
        style={{
          display: "flex",
          flexDirection: "column",
          flex: "1 1 0",
          minWidth: 0,
          ...partCss(parts.texts),
        }}
      >
        <span style={partCss(parts.title)}>{title}</span>
        {subtitle !== undefined && (
          <span
            style={{
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              ...partCss(parts.subtitle),
            }}
          >
            {subtitle}
          </span>
        )}
      </span>
      {(chevron ?? pressable) && parts.chevron.icon && (
        <Glyph
          role={parts.chevron.icon}
          size={parts.chevron.iconSize ?? 18}
          color={parts.chevron.color ?? "currentColor"}
          mirror={parts.chevron.mirrorInRtl}
        />
      )}
      {effects.layers}
    </>
  );

  return pressable ? (
    <button
      {...rest}
      {...handlers}
      type="button"
      disabled={disabled}
      onClick={onClick}
      data-mihawk-component="list-item"
      style={rootStyle}
    >
      {content}
    </button>
  ) : (
    <div
      {...rest}
      aria-disabled={disabled || undefined}
      data-mihawk-component="list-item"
      style={rootStyle}
    >
      {content}
    </div>
  );
}
