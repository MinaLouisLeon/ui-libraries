import type { Loose } from "./component";
import { defineComponent } from "./component";

/** mihawk-design kit's Chip (cmp_chip): a small outlined toggle with a label and an icon. */
export const chip = defineComponent({
  id: "chip",
  name: "Chip",
  description: "A small toggle for filters and choices: outlined, tinted when selected.",
  kitId: "cmp_chip",
  axes: { selected: ["off", "on"] },
  defaults: { selected: "off" },
  build: (kit) => ({
    parts: {
      root: {
        fill: "$color.clear",
        radius: kit.id === "material" ? "$radius.sm" : "$radius.full",
        border: { width: 1, color: "$color.border" },
        height: 32,
        padding: [0, "$spacing.md", 0, "$spacing.md"],
        gap: "$spacing.xs",
      },
      icon: { color: "$color.textMuted", iconSize: 18 },
      label: { color: "$color.text", typography: "$typography.label.md" },
    },
    overrides: [
      {
        when: { selected: "on" },
        parts: {
          root: {
            fill: "$color.primaryContainer",
            border: { width: 1, color: "$color.primaryContainer" },
          },
          icon: { color: "$color.primary" },
          label: { color: "$color.primary" },
        },
      },
    ],
  }),
  platforms: ["web", "native"],
});

/** The props every platform's Chip takes for its look (besides label, icon and press). */
export type ChipOptions = {
  selected?: boolean;
  /** Shown at `DISABLED_OPACITY` (the kit file has no disabled state). */
  disabled?: boolean;
};

export function chipVariant({ selected }: Loose<ChipOptions>) {
  return { selected: selected ? "on" : "off" } as const;
}
