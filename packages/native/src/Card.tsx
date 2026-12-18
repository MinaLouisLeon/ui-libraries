import type { CardOptions } from "@mihawksolutions/core";
import { card, cardVariant } from "@mihawksolutions/core";
import type { ViewProps } from "react-native";
import { View } from "react-native";
import { viewStyle } from "./partStyle";
import { useComponentParts } from "./useComponentParts";

export type CardProps = CardOptions & ViewProps;

/** mihawk-design kit's Card: a column of content on a raised or outlined surface. */
export function Card({ variant, style, children, ...rest }: CardProps) {
  const parts = useComponentParts(card, cardVariant({ variant }));
  return (
    <View {...rest} style={[{ flexDirection: "column" }, viewStyle(parts.root), style]}>
      {children}
    </View>
  );
}
