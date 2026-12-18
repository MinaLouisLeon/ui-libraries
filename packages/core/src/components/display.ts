import type { Loose } from "./component";
import { defineComponent } from "./component";

/** mihawk-design kit's Badge (cmp_badge): a small pill with a short label. */
export const badge = defineComponent({
  id: "badge",
  name: "Badge",
  description: "A small pill with a short label, in a neutral, primary, success or danger tone.",
  kitId: "cmp_badge",
  axes: { tone: ["neutral", "primary", "success", "danger"] },
  defaults: { tone: "neutral" },
  build: () => ({
    parts: {
      root: {
        fill: "$color.surfaceVariant",
        radius: "$radius.full",
        padding: ["$spacing.xxs", "$spacing.sm", "$spacing.xxs", "$spacing.sm"],
      },
      label: { color: "$color.textMuted", typography: "$typography.label.sm" },
    },
    overrides: [
      {
        when: { tone: "primary" },
        parts: { root: { fill: "$color.primaryContainer" }, label: { color: "$color.primary" } },
      },
      {
        when: { tone: "success" },
        parts: { root: { fill: "$color.success" }, label: { color: "$color.onPrimary" } },
      },
      {
        when: { tone: "danger" },
        parts: { root: { fill: "$color.danger" }, label: { color: "$color.onPrimary" } },
      },
    ],
  }),
  platforms: ["web", "native"],
});

export type BadgeOptions = { tone?: (typeof badge.axes)["tone"][number] };

export function badgeVariant({ tone = "neutral" }: Loose<BadgeOptions>) {
  return { tone } as const;
}

/** mihawk-design kit's Avatar (cmp_avatar): a round picture, or initials when there is none. */
export const avatar = defineComponent({
  id: "avatar",
  name: "Avatar",
  description: "A round picture of a person, or their initials on a tint when there is none.",
  kitId: "cmp_avatar",
  axes: { size: ["md", "sm", "lg"] },
  defaults: { size: "md" },
  build: () => ({
    parts: {
      root: { fill: "$color.primaryContainer", radius: "$radius.full", width: 40, height: 40 },
      initials: { color: "$color.primary", typography: "$typography.label.md" },
      /** The picture, over the initials and filling the circle. */
      image: { x: 0, y: 0 },
    },
    overrides: [
      {
        when: { size: "sm" },
        parts: {
          root: { width: 32, height: 32 },
          initials: { typography: "$typography.label.sm" },
        },
      },
      { when: { size: "lg" }, parts: { root: { width: 56, height: 56 } } },
    ],
  }),
  platforms: ["web", "native"],
});

export type AvatarOptions = { size?: (typeof avatar.axes)["size"][number] };

export function avatarVariant({ size = "md" }: Loose<AvatarOptions>) {
  return { size } as const;
}

/** mihawk-design kit's List item (cmp_list_item): icon, title and subtitle, and a chevron. */
export const listItem = defineComponent({
  id: "list-item",
  name: "List item",
  description: "A row in a list: an icon, a title and a one-line subtitle, and a chevron.",
  kitId: "cmp_list_item",
  axes: {},
  defaults: {},
  build: (kit) => ({
    parts: {
      root: {
        fill: "$color.surface",
        minHeight: kit.id === "desktop" ? 44 : 56,
        padding: ["$spacing.sm", "$spacing.md", "$spacing.sm", "$spacing.md"],
        gap: "$spacing.md",
      },
      icon: { color: "$color.primary", iconSize: kit.iconSize },
      /** The column holding title and subtitle. */
      texts: {},
      title: { color: "$color.text", typography: "$typography.body.md" },
      subtitle: { color: "$color.textMuted", typography: "$typography.body.sm" },
      chevron: { color: "$color.textMuted", iconSize: 18, icon: "chevron", mirrorInRtl: true },
    },
    overrides: [],
  }),
  platforms: ["web", "native"],
});

export type ListItemOptions = {
  /** Can't be pressed; shown at `DISABLED_OPACITY` (the kit file has no disabled state). */
  disabled?: boolean;
};

/** The kit file has no variants: every list item looks the same. */
export function listItemVariant() {
  return {} as const;
}

/** mihawk-design kit's Toast (cmp_toast): a short message on a dark (inverted) pill. */
export const toast = defineComponent({
  id: "toast",
  name: "Toast",
  description: "A short message with a status icon, on the inverted text colour.",
  kitId: "cmp_toast",
  axes: { tone: ["neutral", "success", "error"] },
  defaults: { tone: "neutral" },
  build: (kit) => ({
    parts: {
      root: {
        fill: "$color.text",
        radius: "$radius.md",
        shadow: "$shadow.overlay",
        padding: ["$spacing.sm", "$spacing.md", "$spacing.sm", "$spacing.md"],
        gap: "$spacing.sm",
      },
      icon: { color: "$color.background", iconSize: kit.iconSize - 2, icon: "info" },
      message: { color: "$color.background", typography: "$typography.body.sm" },
    },
    overrides: [
      { when: { tone: "success" }, parts: { icon: { icon: "success", color: "$color.success" } } },
      { when: { tone: "error" }, parts: { icon: { icon: "error", color: "$color.danger" } } },
    ],
  }),
  platforms: ["web", "native"],
});

export type ToastOptions = { tone?: (typeof toast.axes)["tone"][number] };

export function toastVariant({ tone = "neutral" }: Loose<ToastOptions>) {
  return { tone } as const;
}
