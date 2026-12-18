import type {
  DialogOptions,
  IconRole,
  ResolvedPart,
  SidebarItemOptions,
  TabBarOptions,
  TabParts,
  TopBarOptions,
} from "@mihawksolutions/core";
import {
  DIALOG_ACTIONS,
  DIALOG_SCRIM_OPACITY,
  dialog,
  dialogVariant,
  resolveTabBar,
  sidebar,
  tabBar,
  sidebarItem,
  sidebarItemVariant,
  sidebarVariant,
  topBar,
  topBarVariant,
} from "@mihawksolutions/core";
import type { ReactNode } from "react";
import type { PressableProps, StyleProp, ViewProps, ViewStyle } from "react-native";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { Button } from "./Button";
import { useControlled } from "./controlled";
import { Glyph } from "./Glyph";
import type { AppIcon } from "./IconSlot";
import { IconSlot } from "./IconSlot";
import { textStyle, viewStyle } from "./partStyle";
import { useMihawkTheme } from "./theme";
import { useComponentEffects } from "./useComponentEffects";
import { useComponentParts } from "./useComponentParts";

/** Space around a bar glyph that also takes presses (the kit draws the bare icon). */
const HIT = 6;

/** A light tint of `color` while pressed, like the web version's press feedback. */
function PressTint({ color, radius }: { color: string | undefined; radius?: number | undefined }) {
  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        { backgroundColor: color, opacity: 0.08, borderRadius: radius },
      ]}
    />
  );
}

function GlyphButton({
  part,
  role,
  label,
  onPress,
}: {
  part: ResolvedPart;
  role: IconRole;
  label: string;
  onPress: (() => void) | undefined;
}) {
  const color = part.color ?? "#000000";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={HIT}
      style={{ borderRadius: 9999 }}
    >
      {({ pressed }) => (
        <>
          {pressed && <PressTint color={color} radius={9999} />}
          <Glyph role={role} size={part.iconSize ?? 24} color={color} mirror={part.mirrorInRtl} />
        </>
      )}
    </Pressable>
  );
}

export type TopBarProps = TopBarOptions &
  ViewProps & {
    title: string;
    /** Called by the back button. `leading` defaults to "back" when given, "none" without. */
    onBack?: () => void;
    /** Default "Back". */
    backLabel?: string;
    /** Shows the kit's "more" button at the end. */
    onMore?: () => void;
    /** Default "More". */
    moreLabel?: string;
    /** The app's own buttons at the end, instead of the more button. */
    actions?: ReactNode;
  };

/**
 * mihawk-design kit's top bar: a back button, the title (a header for screen readers) and a more
 * button or the app's actions. The back chevron flips when the app runs right to left.
 */
export function TopBar({
  title,
  leading,
  onBack,
  backLabel = "Back",
  onMore,
  moreLabel = "More",
  actions,
  style,
  ...rest
}: TopBarProps) {
  const effectsVariant = topBarVariant({ leading: leading ?? (onBack ? "back" : "none") });
  const parts = useComponentParts(topBar, effectsVariant);
  const effects = useComponentEffects(topBar, effectsVariant, parts);
  return (
    <View
      {...rest}
      style={[
        { flexDirection: "row", alignItems: "center", alignSelf: "stretch" },
        viewStyle(parts.root),
        style,
      ]}
    >
      {effects.under}
      {parts.back.visible !== false && (
        <GlyphButton part={parts.back} role="back" label={backLabel} onPress={onBack} />
      )}
      <Text
        accessibilityRole="header"
        numberOfLines={1}
        style={[{ flex: 1 }, textStyle(parts.title)]}
      >
        {title}
      </Text>
      {actions ??
        (onMore ? (
          <GlyphButton part={parts.action} role="more" label={moreLabel} onPress={onMore} />
        ) : (
          // A centred title (iOS) stays centred: the kit always draws the more icon.
          parts.title.align === "center" &&
          parts.back.visible !== false && <View style={{ width: parts.action.iconSize }} />
        ))}
      {effects.over()}
    </View>
  );
}

export type TabBarTab = {
  label: string;
  /** Phones: the tab's icon. Default: the kit's icon. */
  icon?: AppIcon;
};

export type TabBarProps = TabBarOptions &
  ViewProps & {
    tabs: readonly TabBarTab[];
    /** The first selected tab when `active` isn't given (the bar then keeps its own). */
    defaultActive?: number;
    onChange?: (index: number) => void;
  };

/**
 * mihawk-design kit's tab bar: tabs along the top in the Desktop / Web kit, a bottom bar of icon
 * tabs in the phone kits. A tab list of tabs for screen readers.
 */
export function TabBar({
  tabs,
  active: activeProp,
  defaultActive = 0,
  onChange,
  style,
  ...rest
}: TabBarProps) {
  const [active, setActive] = useControlled(activeProp, defaultActive, onChange);
  const { tokens, mode, kit, look } = useMihawkTheme();
  const bar = resolveTabBar(tokens, mode, kit, look);
  // Effects go round the whole bar, whichever tab is selected (a look can't name `active`).
  const effects = useComponentEffects(tabBar, {}, { root: bar.root });
  const top = bar.layout === "top";
  return (
    <View
      {...rest}
      accessibilityRole="tablist"
      style={[
        { flexDirection: "row", alignItems: top ? "flex-end" : "center", alignSelf: "stretch" },
        viewStyle(bar.root),
        style,
      ]}
    >
      {effects.under}
      {tabs.map((tab, index) => (
        <Tab
          key={index}
          tab={tab}
          parts={index === active ? bar.active : bar.inactive}
          selected={index === active}
          top={top}
          defaultIcon={bar.defaultIcon(index)}
          onPress={() => setActive(index)}
        />
      ))}
      {effects.over()}
    </View>
  );
}

function Tab({
  tab,
  parts,
  selected,
  top,
  defaultIcon,
  onPress,
}: {
  tab: TabBarTab;
  parts: TabParts;
  selected: boolean;
  top: boolean;
  defaultIcon: IconRole | undefined;
  onPress: () => void;
}) {
  const icon = parts.icon;
  const iconColor = icon?.color ?? "#000000";
  const iconSize = icon?.iconSize ?? 24;
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      accessibilityLabel={tab.label}
      onPress={onPress}
      style={[
        { height: "100%", justifyContent: "center", alignItems: top ? "stretch" : "center" },
        top ? null : { flex: 1 },
        viewStyle(parts.tab),
      ]}
    >
      {({ pressed }) => (
        <>
          {pressed && <PressTint color={parts.label.color} />}
          {parts.indicator && (
            <View
              style={[
                { alignItems: "center", justifyContent: "center" },
                viewStyle(parts.indicator),
              ]}
            >
              {tab.icon !== undefined ? (
                <IconSlot icon={tab.icon} color={iconColor} size={iconSize} />
              ) : (
                defaultIcon && <Glyph role={defaultIcon} size={iconSize} color={iconColor} />
              )}
            </View>
          )}
          <Text numberOfLines={1} style={textStyle(parts.label)}>
            {tab.label}
          </Text>
          {parts.line && parts.line.visible !== false && (
            <View style={[{ alignSelf: "stretch" }, viewStyle(parts.line)]} />
          )}
        </>
      )}
    </Pressable>
  );
}

export type SidebarProps = ViewProps & { title: string; children?: ReactNode };

/** mihawk-design Desktop / Web kit's Sidebar: a 240-point column with the app's name on top. */
export function Sidebar({ title, children, style, ...rest }: SidebarProps) {
  const effectsVariant = sidebarVariant();
  const parts = useComponentParts(sidebar, effectsVariant);
  const effects = useComponentEffects(sidebar, effectsVariant, parts);
  return (
    <View
      {...rest}
      style={[
        { alignSelf: "stretch", height: "100%", flexDirection: "column" },
        viewStyle(parts.root),
        style,
      ]}
    >
      {effects.under}
      <Text accessibilityRole="header" style={textStyle(parts.title)}>
        {title}
      </Text>
      {children}
      {effects.over()}
    </View>
  );
}

export type SidebarItemProps = SidebarItemOptions &
  Omit<PressableProps, "style" | "children"> & {
    label: string;
    icon?: AppIcon;
    style?: StyleProp<ViewStyle>;
  };

/** mihawk-design Desktop / Web kit's Sidebar item: tinted and announced as selected when `active`. */
export function SidebarItem({ label, icon, active, style, ...rest }: SidebarItemProps) {
  const effectsVariant = sidebarItemVariant({ active });
  const parts = useComponentParts(sidebarItem, effectsVariant);
  const effects = useComponentEffects(sidebarItem, effectsVariant, parts);
  return (
    <Pressable
      {...rest}
      accessibilityRole="button"
      accessibilityState={{ selected: Boolean(active) }}
      style={[
        { flexDirection: "row", alignItems: "center", alignSelf: "stretch" },
        viewStyle(parts.root),
        style,
      ]}
    >
      {({ pressed }) => (
        <>
          {effects.under}
          {pressed && <PressTint color={parts.label.color} radius={parts.root.radius} />}
          {icon !== undefined && (
            <IconSlot
              icon={icon}
              color={parts.icon.color ?? "#000000"}
              size={parts.icon.iconSize ?? 18}
            />
          )}
          <Text numberOfLines={1} style={[{ flex: 1 }, textStyle(parts.label)]}>
            {label}
          </Text>
          {effects.over({ pressed })}
        </>
      )}
    </Pressable>
  );
}

export type DialogProps = DialogOptions & {
  title: string;
  message?: string;
  children?: ReactNode;
  /** Default "OK". */
  confirmLabel?: string;
  /** Default "Cancel". */
  cancelLabel?: string;
  onConfirm?: () => void;
  /** Called by the Cancel button, Android's back button and a press on the dimmed screen. */
  onCancel?: () => void;
  style?: StyleProp<ViewStyle>;
};

/**
 * mihawk-design kit's Dialog in a transparent Modal, over a dimmed screen. Screen readers stay
 * inside it while it is open. The app closes it by setting `open` to false.
 */
export function Dialog({
  open = false,
  title,
  message,
  children,
  confirmLabel = "OK",
  cancelLabel = "Cancel",
  onConfirm,
  onCancel,
  modal = true,
  style,
}: DialogProps) {
  const effectsVariant = dialogVariant();
  const parts = useComponentParts(dialog, effectsVariant);
  const effects = useComponentEffects(dialog, effectsVariant, parts);
  const reducedMotion = useReducedMotion();
  const panel = (
    <View
      accessibilityViewIsModal={modal}
      style={[{ maxWidth: "100%" }, viewStyle(parts.root), style]}
    >
      {effects.under}
      <Text accessibilityRole="header" style={textStyle(parts.title)}>
        {title}
      </Text>
      {message !== undefined && <Text style={textStyle(parts.message)}>{message}</Text>}
      {children}
      <View
        style={[{ flexDirection: "row", justifyContent: "flex-end" }, viewStyle(parts.actions)]}
      >
        <Button {...DIALOG_ACTIONS.cancel} label={cancelLabel} onPress={onCancel} />
        <Button {...DIALOG_ACTIONS.confirm} label={confirmLabel} onPress={onConfirm} />
      </View>
      {effects.over()}
    </View>
  );
  // In place: just the panel, where the app puts it.
  if (!modal) return open ? panel : null;
  return (
    <Modal
      visible={open}
      transparent
      animationType={reducedMotion ? "none" : "fade"}
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <View style={styles.center}>
        <Pressable
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          onPress={onCancel}
          style={[StyleSheet.absoluteFill, styles.scrim]}
        />
        {panel}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 16 },
  scrim: { backgroundColor: `rgba(0, 0, 0, ${DIALOG_SCRIM_OPACITY})` },
});
