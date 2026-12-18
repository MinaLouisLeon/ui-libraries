import type {
  AvatarOptions,
  BadgeOptions,
  ListItemOptions,
  ToastOptions,
} from "@mihawksolutions/core";
import {
  DISABLED_OPACITY,
  avatar,
  avatarVariant,
  badge,
  badgeVariant,
  listItem,
  listItemVariant,
  toast,
  toastVariant,
} from "@mihawksolutions/core";
import { useEffect, useState } from "react";
import type { PressableProps, StyleProp, ViewProps, ViewStyle } from "react-native";
import {
  AccessibilityInfo,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Glyph } from "./Glyph";
import type { AppIcon } from "./IconSlot";
import { IconSlot } from "./IconSlot";
import { textStyle, viewStyle } from "./partStyle";
import { useComponentEffects } from "./useComponentEffects";
import { useComponentParts } from "./useComponentParts";

export type BadgeProps = BadgeOptions & ViewProps & { label: string };

/** mihawk-design kit's Badge: a small pill with a short label. */
export function Badge({ tone, label, style, ...rest }: BadgeProps) {
  const effectsVariant = badgeVariant({ tone });
  const parts = useComponentParts(badge, effectsVariant);
  const effects = useComponentEffects(badge, effectsVariant, parts);
  return (
    <View
      {...rest}
      style={[{ flexDirection: "row", alignSelf: "flex-start" }, viewStyle(parts.root), style]}
    >
      {effects.under}
      <Text style={textStyle(parts.label)} numberOfLines={1}>
        {label}
      </Text>
      {effects.over()}
    </View>
  );
}

export type AvatarProps = AvatarOptions &
  ViewProps & {
    /** Shown when there is no picture, or it fails to load. */
    initials: string;
    /** The picture's URL. */
    image?: string;
    /** Who it is, for screen readers. Default: the initials. */
    label?: string;
  };

/** mihawk-design kit's Avatar: a round picture covering the initials (the image role). */
export function Avatar({ size, initials, image, label, style, ...rest }: AvatarProps) {
  const effectsVariant = avatarVariant({ size });
  const parts = useComponentParts(avatar, effectsVariant);
  const effects = useComponentEffects(avatar, effectsVariant, parts);
  const [failed, setFailed] = useState<string | undefined>(undefined);
  const showImage = image !== undefined && failed !== image;

  return (
    <View
      {...rest}
      accessible
      accessibilityRole="image"
      accessibilityLabel={label ?? initials}
      style={[
        { alignItems: "center", justifyContent: "center", overflow: "hidden" },
        viewStyle(parts.root),
        style,
      ]}
    >
      {effects.under}
      <Text style={textStyle(parts.initials)} importantForAccessibility="no">
        {initials}
      </Text>
      {showImage && (
        <Image
          source={{ uri: image }}
          resizeMode="cover"
          onError={() => setFailed(image)}
          style={[StyleSheet.absoluteFill, { top: parts.image.y ?? 0, start: parts.image.x ?? 0 }]}
        />
      )}
      {effects.over()}
    </View>
  );
}

export type ListItemProps = ListItemOptions &
  Omit<PressableProps, "disabled" | "style" | "children"> & {
    title: string;
    /** One line under the title, cut with an ellipsis. */
    subtitle?: string;
    icon?: AppIcon;
    /** Shows the trailing chevron. Default: when the row can be pressed (`onPress`). */
    chevron?: boolean;
    style?: StyleProp<ViewStyle>;
  };

/**
 * mihawk-design kit's List item. With `onPress` it is a button (pressing tints it); without, a
 * plain row. The chevron flips when the app runs right to left.
 */
export function ListItem({
  title,
  subtitle,
  icon,
  chevron,
  disabled,
  style,
  onPress,
  ...rest
}: ListItemProps) {
  const effectsVariant = listItemVariant();
  const parts = useComponentParts(listItem, effectsVariant);
  const effects = useComponentEffects(listItem, effectsVariant, parts);
  const pressable = onPress !== undefined;

  return (
    <Pressable
      {...rest}
      {...(pressable ? { onPress } : {})}
      disabled={disabled || !pressable}
      accessible={pressable}
      {...(pressable
        ? { accessibilityRole: "button", accessibilityState: { disabled: Boolean(disabled) } }
        : {})}
      style={[
        { flexDirection: "row", alignItems: "center", alignSelf: "stretch" },
        viewStyle(parts.root),
        disabled ? { opacity: DISABLED_OPACITY } : null,
        style,
      ]}
    >
      {({ pressed }) => (
        <>
          {effects.under}
          {pressed && pressable && !disabled && (
            <View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                { backgroundColor: parts.title.color, opacity: 0.08 },
              ]}
            />
          )}
          {icon !== undefined && (
            <IconSlot
              icon={icon}
              color={parts.icon.color ?? "#000000"}
              size={parts.icon.iconSize ?? 18}
            />
          )}
          <View style={[{ flex: 1 }, viewStyle(parts.texts)]}>
            <Text style={textStyle(parts.title)}>{title}</Text>
            {subtitle !== undefined && (
              <Text style={textStyle(parts.subtitle)} numberOfLines={1}>
                {subtitle}
              </Text>
            )}
          </View>
          {(chevron ?? pressable) && parts.chevron.icon && (
            <Glyph
              role={parts.chevron.icon}
              size={parts.chevron.iconSize ?? 18}
              color={parts.chevron.color ?? "#888888"}
              mirror={parts.chevron.mirrorInRtl}
            />
          )}
          {effects.over({ pressed })}
        </>
      )}
    </Pressable>
  );
}

export type ToastProps = ToastOptions &
  ViewProps & {
    message: string;
    /** Replaces the tone's status icon. */
    icon?: AppIcon;
  };

/**
 * mihawk-design kit's Toast: a short message with a status icon, announced by screen readers
 * when it appears (a live region on Android, an announcement on iOS; errors have the alert role). Showing and hiding toasts is left to the app.
 */
export function Toast({ tone, message, icon, style, ...rest }: ToastProps) {
  const effectsVariant = toastVariant({ tone });
  const parts = useComponentParts(toast, effectsVariant);
  const effects = useComponentEffects(toast, effectsVariant, parts);
  const color = parts.icon.color ?? "#ffffff";
  const size = parts.icon.iconSize ?? 16;
  // Android reads live regions; iOS needs an announcement.
  useEffect(() => {
    if (Platform.OS === "ios") AccessibilityInfo.announceForAccessibility(message);
  }, [message]);

  return (
    <View
      {...(tone === "error" ? { accessibilityRole: "alert" as const } : {})}
      accessibilityLiveRegion={tone === "error" ? "assertive" : "polite"}
      {...rest}
      style={[
        { flexDirection: "row", alignItems: "center", alignSelf: "flex-start" },
        viewStyle(parts.root),
        style,
      ]}
    >
      {effects.under}
      {icon !== undefined ? (
        <IconSlot icon={icon} color={color} size={size} />
      ) : (
        parts.icon.icon && <Glyph role={parts.icon.icon} size={size} color={color} />
      )}
      <Text style={textStyle(parts.message)}>{message}</Text>
      {effects.over()}
    </View>
  );
}
