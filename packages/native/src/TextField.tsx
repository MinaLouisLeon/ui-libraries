import type { TextFieldOptions } from "@mihawksolutions/core";
import { resolveColor, textField, textFieldVariant } from "@mihawksolutions/core";
import { useState } from "react";
import type { StyleProp, TextInputProps, ViewStyle } from "react-native";
import { Text, TextInput, View } from "react-native";
import { textStyle, viewStyle } from "./partStyle";
import { useMihawkTheme } from "./theme";
import { useComponentEffects } from "./useComponentEffects";
import { useComponentParts } from "./useComponentParts";

export type TextFieldProps = TextFieldOptions &
  Omit<TextInputProps, "editable" | "style"> & {
    label: string;
    /** Help under the box. An `error` string replaces it. */
    helper?: string;
    /** Style of the whole field (label, box and helper). */
    style?: StyleProp<ViewStyle>;
  };

/**
 * mihawk-design kit's Text field. Screen readers hear the label as the input's name and the
 * helper or error text as its hint. The box's border turns primary while typing.
 */
export function TextField({
  label,
  helper,
  error,
  disabled,
  style,
  onFocus,
  onBlur,
  ...input
}: TextFieldProps) {
  const { tokens, mode } = useMihawkTheme();
  const effectsVariant = textFieldVariant({ error, disabled });
  const parts = useComponentParts(textField, effectsVariant);
  const effects = useComponentEffects(textField, effectsVariant, parts);
  const [focused, setFocused] = useState(false);
  const message = typeof error === "string" && error !== "" ? error : helper;
  const invalid = Boolean(error) && !disabled;
  const box = {
    ...viewStyle(parts.box),
    ...(focused && !invalid ? { borderColor: resolveColor("$color.primary", tokens, mode) } : {}),
  };

  return (
    <View style={[{ flexDirection: "column", alignSelf: "stretch" }, viewStyle(parts.root), style]}>
      <Text style={textStyle(parts.label)} importantForAccessibility="no">
        {label}
      </Text>
      <View style={[{ flexDirection: "row", alignItems: "center" }, box]}>
        {effects.under}
        <TextInput
          placeholderTextColor={resolveColor("$color.textMuted", tokens, mode)}
          {...input}
          editable={!disabled}
          accessibilityLabel={label}
          {...(message ? { accessibilityHint: message } : {})}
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
      {message ? (
        <Text style={textStyle(parts.helper)} importantForAccessibility="no">
          {message}
        </Text>
      ) : null}
    </View>
  );
}
