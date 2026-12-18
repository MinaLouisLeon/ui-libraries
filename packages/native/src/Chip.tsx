import type { ChipOptions } from "@mihawksolutions/core";
import { DISABLED_OPACITY, chip, chipVariant } from "@mihawksolutions/core";
import type { ReactNode } from "react";
import type { PressableProps, StyleProp, ViewStyle } from "react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useControlled } from "./controlled";
import { textStyle, viewStyle } from "./partStyle";
import { useComponentEffects } from "./useComponentEffects";
import { useComponentParts } from "./useComponentParts";

export type ChipProps = ChipOptions &
  Omit<PressableProps, "disabled" | "style" | "children"> & {
    label: string;
    /** Drawn before the label. A function gets the kit's icon colour and size. */
    icon?: ReactNode | ((color: string, size: number) => ReactNode);
    /** Starting state when `selected` isn't given (the chip then keeps its own state). */
    defaultSelected?: boolean;
    onSelectedChange?: (selected: boolean) => void;
    style?: StyleProp<ViewStyle>;
  };

/** mihawk-design kit's Chip: a toggle button for filters and choices. */
export function Chip({
  selected,
  defaultSelected = false,
  onSelectedChange,
  disabled,
  label,
  icon,
  style,
  onPress,
  ...rest
}: ChipProps) {
  const [on, setOn] = useControlled(selected, defaultSelected, onSelectedChange);
  const effectsVariant = chipVariant({ selected: on });
  const parts = useComponentParts(chip, effectsVariant);
  const effects = useComponentEffects(chip, effectsVariant, parts);
  const iconColor = parts.icon.color ?? "#000000";
  const iconSize = parts.icon.iconSize ?? 18;

  return (
    <Pressable
      {...rest}
      disabled={disabled}
      accessibilityRole="togglebutton"
      accessibilityState={{ checked: on, disabled: Boolean(disabled) }}
      onPress={(event) => {
        onPress?.(event);
        setOn(!on);
      }}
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
