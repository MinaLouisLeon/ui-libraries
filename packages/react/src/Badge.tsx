import type { BadgeOptions } from "@mihawksolutions/core";
import { badge, badgeVariant } from "@mihawksolutions/core";
import type { HTMLAttributes } from "react";
import { partCss } from "./partStyle";
import { useComponentEffects } from "./useComponentEffects";
import { useComponentParts } from "./useComponentParts";

export type BadgeProps = BadgeOptions &
  HTMLAttributes<HTMLSpanElement> & {
    /** The text. `children` can be used instead. */
    label?: string;
  };

/** mihawk-design kit's Badge: a small pill with a short label. */
export function Badge({ tone, label, children, style, ...rest }: BadgeProps) {
  const variantValues = badgeVariant({ tone });
  const parts = useComponentParts(badge, variantValues);
  const effects = useComponentEffects(badge, variantValues, parts);
  return (
    <span
      {...rest}
      data-mihawk-component="badge"
      style={{
        ...effects.hostStyle,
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
      {effects.layers}
    </span>
  );
}
