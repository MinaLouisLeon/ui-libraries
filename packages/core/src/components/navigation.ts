import type { LookFile } from "../look/schema";
import type { ColorMode, Tokens } from "../tokens";
import type { Loose, PartStyle, ResolvedPart } from "./component";
import { defineComponent, resolveComponent } from "./component";
import type { IconRole } from "./icons";
import type { KitMetrics } from "./kit";
import { DEFAULT_KIT } from "./kit";

/**
 * mihawk-design kit's top bar (cmp_nav_bar: iOS "Navigation bar", Material "Top app bar",
 * Desktop "Top bar"): a back button, a title and a "more" action.
 */
export const topBar = defineComponent({
  id: "top-bar",
  name: "Top bar",
  description: "The bar at the top of a screen: a back button, the title and a more button.",
  kitId: "cmp_nav_bar",
  axes: { leading: ["back", "none"] },
  defaults: { leading: "back" },
  build: (kit) => {
    const action = kit.id === "ios" ? "$color.primary" : "$color.text";
    return {
      parts: {
        root: {
          fill: kit.id === "desktop" ? "$color.surface" : "$color.background",
          height: kit.navBarHeight,
          padding: [0, "$spacing.sm", 0, "$spacing.sm"],
          gap: "$spacing.sm",
        },
        back: { color: action, iconSize: kit.iconSize + 2, icon: "back", mirrorInRtl: true },
        title: {
          color: "$color.text",
          typography: "$typography.heading.md",
          ...(kit.id === "ios" ? { align: "center" as const } : {}),
        },
        action: { color: action, iconSize: kit.iconSize + 2, icon: "more" },
      },
      overrides: [{ when: { leading: "none" }, parts: { back: { visible: false } } }],
    };
  },
  platforms: ["web", "native"],
});

export type TopBarOptions = { leading?: (typeof topBar.axes)["leading"][number] };

export function topBarVariant({ leading = "back" }: Loose<TopBarOptions>) {
  return { leading } as const;
}

/** The kit file has three tabs; any number of tabs is drawn from the first one's styles. */
const TAB_VALUES = ["first", "second", "third"] as const;
type TabValue = (typeof TAB_VALUES)[number];
type TabNumber = 1 | 2 | 3;
/** The kit's default icon for each of its three phone tabs. */
const TAB_ICONS: readonly IconRole[] = ["home", "explore", "person"];

type TabBarPart =
  | "root"
  | `tab${TabNumber}`
  | `label${TabNumber}`
  | `line${TabNumber}`
  | `indicator${TabNumber}`
  | `icon${TabNumber}`;

/**
 * mihawk-design kit's tab bar (cmp_tab_bar). Desktop / Web: tabs along the top with an
 * underline under the active one. iOS "Tab bar" and Material "Navigation bar": a bottom bar of
 * icon + label tabs (Material puts a pill behind the active icon). The parts are the kit's,
 * numbered per tab; `resolveTabBar` gives the styles for any number of tabs.
 */
export const tabBar = defineComponent({
  id: "tab-bar",
  name: "Tab bar",
  description:
    "Switches between a few sections: top tabs on desktop, a bottom bar with icons on phones.",
  kitId: "cmp_tab_bar",
  axes: { active: TAB_VALUES },
  defaults: { active: "first" },
  build: (kit) => {
    const parts: Partial<Record<TabBarPart, PartStyle>> = {};
    const overrides: {
      when: { active: TabValue };
      parts: Partial<Record<TabBarPart, PartStyle>>;
    }[] = [];
    if (kit.id === "desktop") {
      parts.root = { height: kit.tabBarHeight, gap: "$spacing.lg" };
      TAB_VALUES.forEach((value, index) => {
        const n = (index + 1) as TabNumber;
        parts[`tab${n}`] = { gap: "$spacing.xs" };
        parts[`label${n}`] = { color: "$color.textMuted", typography: "$typography.label.md" };
        parts[`line${n}`] = { visible: false, height: 2, fill: "$color.primary" };
        overrides.push({
          when: { active: value },
          parts: { [`label${n}`]: { color: "$color.text" }, [`line${n}`]: { visible: true } },
        });
      });
    } else {
      const material = kit.id === "material";
      const on = material ? "$color.text" : "$color.primary";
      parts.root = {
        fill: "$color.surface",
        border: { width: 1, color: "$color.surfaceVariant" },
        height: kit.tabBarHeight,
      };
      TAB_VALUES.forEach((value, index) => {
        const n = (index + 1) as TabNumber;
        parts[`tab${n}`] = { gap: "$spacing.xs" };
        parts[`indicator${n}`] = {
          fill: "$color.clear",
          radius: "$radius.full",
          ...(material ? { width: 64, height: 32 } : { width: 32, height: 28 }),
        };
        parts[`icon${n}`] = {
          color: "$color.textMuted",
          iconSize: kit.iconSize,
          icon: TAB_ICONS[index] ?? "home",
        };
        parts[`label${n}`] = { color: "$color.textMuted", typography: "$typography.caption" };
        overrides.push({
          when: { active: value },
          parts: {
            [`icon${n}`]: { color: on },
            [`label${n}`]: { color: on },
            ...(material ? { [`indicator${n}`]: { fill: "$color.primaryContainer" } } : {}),
          },
        });
      });
    }
    // The part set depends on the kit, as in the kit files themselves.
    return { parts: parts as Record<TabBarPart, PartStyle>, overrides };
  },
  platforms: ["web", "native"],
});

export type TabBarOptions = {
  /** Index of the selected tab. Default 0. */
  active?: number;
};

/** One tab's parts. `line` is the Desktop underline; `indicator` and `icon` are phone-only. */
export type TabParts = {
  tab: ResolvedPart;
  label: ResolvedPart;
  line?: ResolvedPart;
  indicator?: ResolvedPart;
  icon?: ResolvedPart;
};

export type ResolvedTabBar = {
  /** "top": tabs with an underline (Desktop / Web); "bottom": icon tabs (phones). */
  layout: "top" | "bottom";
  root: ResolvedPart;
  active: TabParts;
  inactive: TabParts;
  /** The kit's built-in icon for the tab at an index, when the app passes none. */
  defaultIcon: (index: number) => IconRole | undefined;
};

function tabParts(parts: Partial<Record<TabBarPart, ResolvedPart>>): TabParts {
  const tab: TabParts = { tab: parts.tab1 ?? {}, label: parts.label1 ?? {} };
  if (parts.line1) tab.line = parts.line1;
  if (parts.indicator1) tab.indicator = parts.indicator1;
  if (parts.icon1) tab.icon = parts.icon1;
  return tab;
}

/**
 * The tab bar for a kit: its root, and the parts of one active and one inactive tab (the kit's
 * tabs all look the same apart from that), so platforms draw any number of tabs.
 */
export function resolveTabBar(
  tokens: Tokens,
  mode: ColorMode,
  kit: KitMetrics = DEFAULT_KIT,
  look?: LookFile,
): ResolvedTabBar {
  // Tab 1 when it is the active tab, and when another one is (a look styles tab 1 only).
  const active = resolveComponent(tabBar, { active: "first" }, tokens, mode, kit, look);
  const inactive = resolveComponent(tabBar, { active: "second" }, tokens, mode, kit, look);
  return {
    layout: kit.id === "desktop" ? "top" : "bottom",
    root: active.root,
    active: tabParts(active),
    inactive: tabParts(inactive),
    defaultIcon: (index) => (kit.id === "desktop" ? undefined : TAB_ICONS[index]),
  };
}

/** mihawk-design Desktop / Web kit's Sidebar (cmp_sidebar): the app's name over its items. */
export const sidebar = defineComponent({
  id: "sidebar",
  name: "Sidebar",
  description: "A column down the side of a desktop app: the app's name, then sidebar items.",
  kitId: "cmp_sidebar",
  kits: ["desktop"],
  axes: {},
  defaults: {},
  build: () => ({
    parts: {
      root: {
        fill: "$color.surface",
        border: { width: 1, color: "$color.border" },
        width: 240,
        padding: "$spacing.sm",
        gap: "$spacing.xs",
      },
      title: { color: "$color.text", typography: "$typography.heading.md" },
    },
    overrides: [],
  }),
  platforms: ["web", "native"],
});

/** The kit file has no variants: every sidebar looks the same. */
export function sidebarVariant() {
  return {} as const;
}

/** mihawk-design Desktop / Web kit's Sidebar item (cmp_sidebar_item): an icon and a label. */
export const sidebarItem = defineComponent({
  id: "sidebar-item",
  name: "Sidebar item",
  description: "A link in a sidebar: an icon and a label, tinted when it is the current page.",
  kitId: "cmp_sidebar_item",
  kits: ["desktop"],
  axes: { state: ["default", "active"] },
  defaults: { state: "default" },
  build: (kit) => ({
    parts: {
      root: {
        fill: "$color.clear",
        radius: "$radius.md",
        padding: "$spacing.sm",
        gap: "$spacing.sm",
      },
      /** The app's icon (the kit binds it to a prop). */
      icon: { color: "$color.textMuted", iconSize: kit.iconSize },
      label: { color: "$color.text", typography: "$typography.body.md" },
    },
    overrides: [
      {
        when: { state: "active" },
        parts: {
          root: { fill: "$color.primaryContainer" },
          icon: { color: "$color.primary" },
          label: { color: "$color.primary" },
        },
      },
    ],
  }),
  platforms: ["web", "native"],
});

export type SidebarItemOptions = {
  /** The current page: tinted, and announced as current. */
  active?: boolean;
};

export function sidebarItemVariant({ active }: Loose<SidebarItemOptions>) {
  return { state: active ? "active" : "default" } as const;
}

/** mihawk-design kit's Dialog (cmp_dialog): title, message, and Cancel and OK buttons. */
export const dialog = defineComponent({
  id: "dialog",
  name: "Dialog",
  description: "A panel over the screen that asks something: a title, a message and two buttons.",
  kitId: "cmp_dialog",
  axes: {},
  defaults: {},
  build: (kit) => ({
    parts: {
      root: {
        fill: "$color.surface",
        radius: "$radius.lg",
        shadow: "$shadow.overlay",
        width: kit.id === "desktop" ? 400 : 300,
        padding: "$spacing.lg",
        gap: "$spacing.md",
      },
      title: { color: "$color.text", typography: "$typography.heading.md" },
      message: { color: "$color.textMuted", typography: "$typography.body.md" },
      /** The row of buttons, at the end. */
      actions: { gap: "$spacing.sm" },
    },
    overrides: [],
  }),
  platforms: ["web", "native"],
});

/** The kit's dialog buttons are Button instances in these variants. */
export const DIALOG_ACTIONS = {
  cancel: { kind: "ghost", size: "sm" },
  confirm: { kind: "primary", size: "sm" },
} as const;

/**
 * The dimmed layer behind a modal dialog. The kit draws only the panel; this is Mihawk UI's
 * own: black at this opacity, in both colour modes.
 */
export const DIALOG_SCRIM_OPACITY = 0.4;

export type DialogOptions = {
  /** Shown over the page, with the rest of the page dimmed and out of reach. */
  open?: boolean;
  /**
   * False draws the panel in place, without dimming or trapping the page (for previews such as
   * the Studio's). Default true.
   */
  modal?: boolean;
};

/** The kit file has no variants: every dialog looks the same. */
export function dialogVariant() {
  return {} as const;
}
