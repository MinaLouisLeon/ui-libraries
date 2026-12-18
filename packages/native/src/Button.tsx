import type { ButtonOptions } from "@mihawksolutions/core";
import { button, buttonVariant } from "@mihawksolutions/core";
import type { ReactNode } from "react";
import type { PressableProps, StyleProp, ViewStyle } from "react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { textStyle, viewStyle } from "./partStyle";
import { useComponentEffects } from "./useComponentEffects";
import { useComponentParts } from "./useComponentParts";

export type ButtonProps = ButtonOptions &
  Omit<PressableProps, "disabled" | "style" | "children"> & {
    label?: string;
    /** Drawn before the label. A function gets the kit's icon colour and size. */
    icon?: ReactNode | ((color: string, size: number) => ReactNode);
    style?: StyleProp<ViewStyle>;
  };

/**
 * mihawk-design kit's Button, as a Pressable with the button role. Pressing adds a light tint of
 * the label colour, like the web version.
 */
export function Button({ kind, size, disabled, label, icon, style, ...rest }: ButtonProps) {
  const effectsVariant = buttonVariant({ kind, size, disabled });
  const parts = useComponentParts(button, effectsVariant);
  const effects = useComponentEffects(button, effectsVariant, parts);
  const iconColor = parts.icon.color ?? "#000000";
  const iconSize = parts.icon.iconSize ?? 16;

  return (
    <Pressable
      {...rest}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled) }}
      style={[styles.root, viewStyle(parts.root), style]}
    >
      {({ pressed }) => (
        <>
          {effects.under}
          {pressed && !disabled && (
            <View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                {
                  backgroundColor: parts.label.color,
                  opacity: 0.16,
                  borderRadius: parts.root.radius,
                },
              ]}
            />
          )}
          {icon !== undefined && (
            <View style={{ width: iconSize, height: iconSize }} importantForAccessibility="no">
              {typeof icon === "function" ? icon(iconColor, iconSize) : icon}
            </View>
          )}
          <Text style={textStyle(parts.label)} numberOfLines={1}>
            {label}
          </Text>
          {effects.over({ pressed })}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "flex-start",
  },
});
