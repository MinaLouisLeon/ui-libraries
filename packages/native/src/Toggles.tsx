import type { CheckboxOptions, RadioOptions, SwitchOptions } from "@mihawksolutions/core";
import {
  DISABLED_OPACITY,
  checkbox,
  radio,
  switchControl,
  toggleVariant,
} from "@mihawksolutions/core";
import type { ReactNode } from "react";
import { createContext, useContext, useEffect } from "react";
import type { PressableProps, StyleProp, ViewProps, ViewStyle } from "react-native";
import { Pressable, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useControlled } from "./controlled";
import { Glyph } from "./Glyph";
import { textStyle, viewStyle } from "./partStyle";
import { useComponentEffects } from "./useComponentEffects";
import { useComponentParts } from "./useComponentParts";

/** How long the switch's knob takes to slide. */
const SLIDE_MS = 150;

type ToggleProps = Omit<PressableProps, "disabled" | "style" | "children"> & {
  label?: string;
  /** Starting state when `checked` isn't given (the control then keeps its own state). */
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  style?: StyleProp<ViewStyle>;
};

const row = { flexDirection: "row", alignItems: "center", alignSelf: "flex-start" } as const;

export type CheckboxProps = CheckboxOptions & ToggleProps;

/** mihawk-design kit's Checkbox: a Pressable with the checkbox role and the kit's box. */
export function Checkbox({
  checked,
  defaultChecked = false,
  onCheckedChange,
  disabled,
  label,
  style,
  onPress,
  ...rest
}: CheckboxProps) {
  const [on, setOn] = useControlled(checked, defaultChecked, onCheckedChange);
  const effectsVariant = toggleVariant({ checked: on });
  const parts = useComponentParts(checkbox, effectsVariant);
  const effects = useComponentEffects(checkbox, effectsVariant, parts);

  return (
    <Pressable
      {...rest}
      disabled={disabled}
      accessibilityRole="checkbox"
      {...(label !== undefined ? { accessibilityLabel: label } : {})}
      accessibilityState={{ checked: on, disabled: Boolean(disabled) }}
      onPress={(event) => {
        onPress?.(event);
        setOn(!on);
      }}
      style={[row, viewStyle(parts.root), disabled ? { opacity: DISABLED_OPACITY } : null, style]}
    >
      <View style={[{ alignItems: "center", justifyContent: "center" }, viewStyle(parts.box)]}>
        {effects.under}
        {parts.check.visible !== false && parts.check.icon && (
          <Glyph
            role={parts.check.icon}
            size={parts.check.iconSize ?? 16}
            color={parts.check.color ?? "#ffffff"}
          />
        )}
        {effects.over()}
      </View>
      {label !== undefined && <Text style={textStyle(parts.label)}>{label}</Text>}
    </Pressable>
  );
}

export type SwitchProps = SwitchOptions & ToggleProps;

/**
 * mihawk-design kit's Switch: a Pressable with the switch role whose knob slides along the
 * track (instantly when the system asks for reduced motion). The knob mirrors in RTL.
 */
export function Switch({
  checked,
  defaultChecked = false,
  onCheckedChange,
  disabled,
  label,
  style,
  onPress,
  ...rest
}: SwitchProps) {
  const [on, setOn] = useControlled(checked, defaultChecked, onCheckedChange);
  const effectsVariant = toggleVariant({ checked: on });
  const parts = useComponentParts(switchControl, effectsVariant);
  const effects = useComponentEffects(switchControl, effectsVariant, parts);
  const reducedMotion = useReducedMotion();
  const { x = 0, y = 0, ...knob } = parts.knob;
  const start = useSharedValue(x);
  useEffect(() => {
    start.set(reducedMotion ? x : withTiming(x, { duration: SLIDE_MS }));
  }, [x, reducedMotion, start]);
  const slide = useAnimatedStyle(() => ({ start: start.get() }));

  return (
    <Pressable
      {...rest}
      disabled={disabled}
      accessibilityRole="switch"
      {...(label !== undefined ? { accessibilityLabel: label } : {})}
      accessibilityState={{ checked: on, disabled: Boolean(disabled) }}
      onPress={(event) => {
        onPress?.(event);
        setOn(!on);
      }}
      style={[row, viewStyle(parts.root), disabled ? { opacity: DISABLED_OPACITY } : null, style]}
    >
      {label !== undefined && (
        <Text style={[{ flexShrink: 1 }, textStyle(parts.label)]}>{label}</Text>
      )}
      <View style={viewStyle(parts.track)}>
        {effects.under}
        <Animated.View style={[{ position: "absolute", top: y }, viewStyle(knob), slide]} />
        {effects.over()}
      </View>
    </Pressable>
  );
}

type Group = {
  value: string | undefined;
  select: (value: string) => void;
  disabled: boolean;
};

const GroupContext = createContext<Group | undefined>(undefined);

export type RadioGroupProps = Omit<ViewProps, "children"> & {
  /** The group's name for screen readers. */
  label?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  children: ReactNode;
};

/** A set of radios where one is chosen (the radiogroup role). */
export function RadioGroup({
  label,
  value,
  defaultValue,
  onValueChange,
  disabled = false,
  children,
  style,
  ...rest
}: RadioGroupProps) {
  const [current, select] = useControlled<string | undefined>(value, defaultValue, (next) => {
    if (next !== undefined) onValueChange?.(next);
  });
  return (
    <GroupContext value={{ value: current, select, disabled }}>
      <View
        {...rest}
        accessibilityRole="radiogroup"
        {...(label !== undefined ? { accessibilityLabel: label } : {})}
        style={[{ gap: 8 }, style]}
      >
        {children}
      </View>
    </GroupContext>
  );
}

export type RadioProps = RadioOptions &
  Omit<PressableProps, "disabled" | "style" | "children"> & {
    /** This radio's value in its RadioGroup. */
    value: string;
    label?: string;
    style?: StyleProp<ViewStyle>;
  };

/**
 * mihawk-design kit's Radio. Inside a RadioGroup it is checked when the group's value is its
 * own; `checked` overrides that (or sets it when used without a group).
 */
export function Radio({ value, checked, disabled, label, style, onPress, ...rest }: RadioProps) {
  const group = useContext(GroupContext);
  const on = checked ?? group?.value === value;
  const off = Boolean(disabled ?? group?.disabled);
  const effectsVariant = toggleVariant({ checked: on });
  const parts = useComponentParts(radio, effectsVariant);
  const effects = useComponentEffects(radio, effectsVariant, parts);

  return (
    <Pressable
      {...rest}
      disabled={off}
      accessibilityRole="radio"
      {...(label !== undefined ? { accessibilityLabel: label } : {})}
      accessibilityState={{ checked: on, disabled: off }}
      onPress={(event) => {
        onPress?.(event);
        group?.select(value);
      }}
      style={[row, viewStyle(parts.root), off ? { opacity: DISABLED_OPACITY } : null, style]}
    >
      <View style={[{ alignItems: "center", justifyContent: "center" }, viewStyle(parts.outer)]}>
        {effects.under}
        {parts.dot.visible !== false && <View style={viewStyle(parts.dot)} />}
        {effects.over()}
      </View>
      {label !== undefined && <Text style={textStyle(parts.label)}>{label}</Text>}
    </Pressable>
  );
}
