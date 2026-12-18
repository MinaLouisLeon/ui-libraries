import type { SidebarItemOptions } from "@mihawksolutions/core";
import { sidebar, sidebarItem, sidebarItemVariant, sidebarVariant } from "@mihawksolutions/core";
import type { CSSProperties, HTMLAttributes, MouseEventHandler, ReactNode } from "react";
import { IconSlot } from "./Button";
import { useInteraction } from "./interaction";
import { partCss } from "./partStyle";
import { useMihawkTheme } from "./theme";
import { useComponentEffects } from "./useComponentEffects";
import { useComponentParts } from "./useComponentParts";

export type SidebarProps = Omit<HTMLAttributes<HTMLElement>, "title"> & {
  /** The app's name at the top; also names the navigation for screen readers. */
  title: string;
  /** The sidebar items. */
  children?: ReactNode;
};

/**
 * mihawk-design Desktop / Web kit's Sidebar: a `<nav>` column, 240 pixels wide and as tall as
 * its parent, with the app's name over its items. It draws the same in the phone kits.
 */
export function Sidebar({ title, children, style, ...rest }: SidebarProps) {
  const variantValues = sidebarVariant();
  const parts = useComponentParts(sidebar, variantValues);
  const effects = useComponentEffects(sidebar, variantValues, parts);
  return (
    <nav
      aria-label={title}
      {...rest}
      data-mihawk-component="sidebar"
      style={{
        ...effects.hostStyle,
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        flexShrink: 0,
        height: "100%",
        ...partCss(parts.root),
        ...style,
      }}
    >
      <div style={partCss(parts.title)}>{title}</div>
      {children}
      {effects.layers}
    </nav>
  );
}

export type SidebarItemProps = SidebarItemOptions &
  Omit<HTMLAttributes<HTMLElement>, "onClick"> & {
    label: string;
    /** Drawn before the label in the kit's icon colour (use `currentColor` in SVGs). */
    icon?: ReactNode;
    /** Makes the item a link. */
    href?: string;
    /** Makes the item a button (when it has no `href`). */
    onClick?: MouseEventHandler<HTMLElement>;
  };

/**
 * mihawk-design Desktop / Web kit's Sidebar item: a link (with `href`) or a button, tinted and
 * marked `aria-current="page"` when `active`.
 */
export function SidebarItem({
  label,
  icon,
  active,
  href,
  onClick,
  style,
  onFocus,
  onBlur,
  onPointerEnter,
  onPointerLeave,
  onPointerDown,
  onPointerUp,
  ...rest
}: SidebarItemProps) {
  const { tokens, mode } = useMihawkTheme();
  const variantValues = sidebarItemVariant({ active });
  const parts = useComponentParts(sidebarItem, variantValues);
  const itemEffects = useComponentEffects(sidebarItem, variantValues, parts);
  const { handlers, feedback } = useInteraction<HTMLElement>({
    onFocus,
    onBlur,
    onPointerEnter,
    onPointerLeave,
    onPointerDown,
    onPointerUp,
  });

  const rootStyle: CSSProperties = {
    ...itemEffects.hostStyle,
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    margin: 0,
    border: "none",
    textAlign: "start",
    textDecoration: "none",
    cursor: "pointer",
    ...partCss(parts.root),
    ...feedback(parts.label.color ?? "currentColor", false, tokens, mode),
    ...style,
  };
  const content = (
    <>
      {icon !== undefined && (
        <IconSlot size={parts.icon.iconSize} color={parts.icon.color}>
          {icon}
        </IconSlot>
      )}
      <span style={{ flex: "1 1 0", minWidth: 0, ...partCss(parts.label) }}>{label}</span>
      {itemEffects.layers}
    </>
  );
  const shared = {
    ...rest,
    ...handlers,
    onClick,
    "aria-current": active ? ("page" as const) : undefined,
    "data-mihawk-component": "sidebar-item",
    style: rootStyle,
  };

  return href !== undefined ? (
    <a {...shared} href={href}>
      {content}
    </a>
  ) : (
    <button {...shared} type="button">
      {content}
    </button>
  );
}
