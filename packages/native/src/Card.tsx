import type { CardOptions } from "@mihawksolutions/core";
import { card, cardVariant, resolveComponent } from "@mihawksolutions/core";
import type { ViewProps } from "react-native";
import { View } from "react-native";
import { viewStyle } from "./partStyle";
import { useMihawkTheme } from "./theme";

export type CardProps = CardOptions & ViewProps;

/** mihawk-design kit's Card: a column of content on a raised or outlined surface. */
export function Card({ variant, style, children, ...rest }: CardProps) {
  const { tokens, mode, kit } = useMihawkTheme();
  const parts = resolveComponent(card, cardVariant({ variant }), tokens, mode, kit);
  return (
    <View {...rest} style={[{ flexDirection: "column" }, viewStyle(parts.root), style]}>
      {children}
    </View>
  );
}
