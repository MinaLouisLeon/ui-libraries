import type { SearchFieldOptions } from "@mihawksolutions/core";
import {
  DISABLED_OPACITY,
  resolveColor,
  searchField,
  searchFieldVariant,
} from "@mihawksolutions/core";
import { useState } from "react";
import type { StyleProp, TextInputProps, ViewStyle } from "react-native";
import { TextInput, View } from "react-native";
import { Glyph } from "./Glyph";
import { textStyle, viewStyle } from "./partStyle";
import { useMihawkTheme } from "./theme";
import { useComponentEffects } from "./useComponentEffects";
import { useComponentParts } from "./useComponentParts";

export type SearchFieldProps = SearchFieldOptions &
  Omit<TextInputProps, "editable" | "style"> & {
    /** The input's name for screen readers (it has no visible label). Default "Search". */
    label?: string;
    style?: StyleProp<ViewStyle>;
  };

/**
 * mihawk-design kit's Search field: a magnifier and a text input in a tinted box. While typing,
 * the box shows a primary ring.
 */
export function SearchField({
  disabled,
  label = "Search",
  placeholder = "Search",
  style,
  onFocus,
  onBlur,
  ...input
}: SearchFieldProps) {
  const { tokens, mode } = useMihawkTheme();
  const effectsVariant = searchFieldVariant();
  const parts = useComponentParts(searchField, effectsVariant);
  const effects = useComponentEffects(searchField, effectsVariant, parts);
  const [focused, setFocused] = useState(false);
  const primary = resolveColor("$color.primary", tokens, mode);

  return (
    <View
      accessibilityRole="search"
      style={[
        { flexDirection: "row", alignItems: "center", alignSelf: "stretch" },
        viewStyle(parts.root),
        focused
          ? {
              boxShadow: [
                {
                  offsetX: 0,
                  offsetY: 0,
                  blurRadius: 0,
                  spreadDistance: 2,
                  color: primary,
                  inset: true,
                },
              ],
            }
          : null,
        disabled ? { opacity: DISABLED_OPACITY } : null,
        style,
      ]}
    >
      {effects.under}
      <Glyph role="search" size={parts.icon.iconSize ?? 16} color={parts.icon.color ?? "#000000"} />
      <TextInput
        placeholderTextColor={resolveColor("$color.textMuted", tokens, mode)}
        returnKeyType="search"
        {...input}
        placeholder={placeholder}
        editable={!disabled}
        accessibilityLabel={label}
        accessibilityState={{ disabled: Boolean(disabled) }}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        style={[{ flex: 1, padding: 0, margin: 0 }, textStyle(parts.input)]}
      />
      {effects.over()}
    </View>
  );
}
