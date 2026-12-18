import type { CardOptions } from "@mihawksolutions/core";
import { card, cardVariant } from "@mihawksolutions/core";
import type { HTMLAttributes } from "react";
import { partCss } from "./partStyle";
import { useComponentEffects } from "./useComponentEffects";
import { useComponentParts } from "./useComponentParts";

export type CardProps = CardOptions & HTMLAttributes<HTMLDivElement>;

/** mihawk-design kit's Card: a column of content on a raised or outlined surface. */
export function Card({ variant, style, children, ...rest }: CardProps) {
  const variantValues = cardVariant({ variant });
  const parts = useComponentParts(card, variantValues);
  const effects = useComponentEffects(card, variantValues, parts);
  return (
    <div
      {...rest}
      data-mihawk-component="card"
      style={{
        ...effects.hostStyle,
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        position: "relative",
        ...partCss(parts.root),
        ...style,
      }}
    >
      {children}
      {effects.layers}
    </div>
  );
}
