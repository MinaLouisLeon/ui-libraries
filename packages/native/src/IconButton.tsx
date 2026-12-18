import type { IconButtonOptions } from "@mihawksolutions/core";
import { DISABLED_OPACITY, iconButton, iconButtonVariant } from "@mihawksolutions/core";
import type { ReactNode } from "react";
import type { PressableProps, StyleProp, ViewStyle } from "react-native";
import { Pressable, StyleSheet, View } from "react-native";
import { Glyph } from "./Glyph";
import { viewStyle } from "./partStyle";
import { useComponentEffects } from "./useComponentEffects";
import { useComponentParts } from "./useComponentParts";

export type IconButtonProps = IconButtonOptions &
  Omit<PressableProps, "disabled" | "style" | "children"> & {
    /** What the button does, for screen readers (it shows no text). */
    label: string;
    /** Default: a plus. A function gets the kit's icon colour and size. */
    icon?: ReactNode | ((color: string, size: number) => ReactNode);
    style?: StyleProp<ViewStyle>;
  };

/** mihawk-design kit's Icon button: a round Pressable named by `label`. */
export function IconButton({ kind, disabled, label, icon, style, ...rest }: IconButtonProps) {
  const effectsVariant = iconButtonVariant({ kind });
  const parts = useComponentParts(iconButton, effectsVariant);
  const effects = useComponentEffects(iconButton, effectsVariant, parts);
  const color = parts.icon.color ?? "#000000";
  const size = parts.icon.iconSize ?? 18;

  return (
    <Pressable
      {...rest}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      style={[
        styles.root,
        viewStyle(parts.root),
        disabled ? { opacity: DISABLED_OPACITY } : null,
        style,
      ]}
    >
      {({ pressed }) => (
        <>
          {effects.under}
          {pressed && !disabled && (
            <View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                { backgroundColor: color, opacity: 0.16, borderRadius: parts.root.radius },
              ]}
            />
          )}
          {icon === undefined ? (
            <Glyph role="add" size={size} color={color} />
          ) : (
            <View style={{ width: size, height: size }} importantForAccessibility="no">
              {typeof icon === "function" ? icon(color, size) : icon}
            </View>
          )}
          {effects.over({ pressed })}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: "center", justifyContent: "center", alignSelf: "flex-start" },
});
