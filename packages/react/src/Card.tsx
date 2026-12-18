import type { CardOptions } from "@mihawksolutions/core";
import { card, cardVariant, resolveComponent } from "@mihawksolutions/core";
import type { HTMLAttributes } from "react";
import { partCss } from "./partStyle";
import { useMihawkTheme } from "./theme";

export type CardProps = CardOptions & HTMLAttributes<HTMLDivElement>;

/** mihawk-design kit's Card: a column of content on a raised or outlined surface. */
export function Card({ variant, style, children, ...rest }: CardProps) {
  const { tokens, mode, kit } = useMihawkTheme();
  const parts = resolveComponent(card, cardVariant({ variant }), tokens, mode, kit);
  return (
    <div
      {...rest}
      data-mihawk-component="card"
      style={{
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        position: "relative",
        ...partCss(parts.root),
        ...style,
      }}
    >
      {children}
    </div>
  );
}
