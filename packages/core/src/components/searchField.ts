import { defineComponent } from "./component";

/** mihawk-design kit's Search field (cmp_search_field): a magnifier and a search input. */
export const searchField = defineComponent({
  id: "search-field",
  name: "Search field",
  description: "A search input with a magnifier, in a tinted box (a pill on phones).",
  kitId: "cmp_search_field",
  axes: {},
  defaults: {},
  build: (kit) => ({
    parts: {
      root: {
        fill: "$color.surfaceVariant",
        radius: kit.id === "desktop" ? kit.fieldRadius : "$radius.full",
        height: kit.id === "ios" ? 36 : kit.controlHeight + (kit.id === "material" ? 16 : 0),
        padding: [0, "$spacing.md", 0, "$spacing.md"],
        gap: "$spacing.sm",
      },
      icon: { color: "$color.textMuted", iconSize: kit.iconSize - 2, icon: "search" },
      input: { color: "$color.text", typography: "$typography.body.md" },
    },
    overrides: [],
  }),
  platforms: ["web", "native"],
});

/** The props every platform's SearchField takes for its look (besides value, placeholder, …). */
export type SearchFieldOptions = {
  /** Shown at `DISABLED_OPACITY` (the kit file has no disabled state). */
  disabled?: boolean;
};

/** The kit file has no variants: every search field looks the same. */
export function searchFieldVariant() {
  return {} as const;
}
