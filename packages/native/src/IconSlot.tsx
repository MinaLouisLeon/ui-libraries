import type { ReactNode } from "react";
import { View } from "react-native";

/** An icon the app passes in: a node, or a function given the kit's icon colour and size. */
export type AppIcon = ReactNode | ((color: string, size: number) => ReactNode);

/** An app icon in a box of the kit's icon size, hidden from screen readers. */
export function IconSlot({ icon, color, size }: { icon: AppIcon; color: string; size: number }) {
  return (
    <View style={{ width: size, height: size }} importantForAccessibility="no">
      {typeof icon === "function" ? icon(color, size) : icon}
    </View>
  );
}
