import type { BadgeOptions } from "@mihawksolutions/core";
import { badge, badgeVariant, resolveComponent } from "@mihawksolutions/core";
import type { HTMLAttributes } from "react";
import { partCss } from "./partStyle";
import { useMihawkTheme } from "./theme";

export type BadgeProps = BadgeOptions &
  HTMLAttributes<HTMLSpanElement> & {
    /** The text. `children` can be used instead. */
    label?: string;
  };

/** mihawk-design kit's Badge: a small pill with a short label. */
export function Badge({ tone, label, children, style, ...rest }: BadgeProps) {
  const { tokens, mode, kit } = useMihawkTheme();
  const parts = resolveComponent(badge, badgeVariant({ tone }), tokens, mode, kit);
  return (
    <span
      {...rest}
      data-mihawk-component="badge"
      style={{
        boxSizing: "border-box",
        display: "inline-flex",
        alignItems: "center",
        whiteSpace: "nowrap",
        ...partCss(parts.root),
        ...partCss(parts.label),
        ...style,
      }}
    >
      {children ?? label}
    </span>
  );
}
