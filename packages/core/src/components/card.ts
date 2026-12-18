import type { Loose } from "./component";
import { defineComponent } from "./component";

/** mihawk-design kit's Card (cmp_card): a surface for content, raised or outlined. */
export const card = defineComponent({
  id: "card",
  name: "Card",
  description: "A surface that groups content, with a shadow (raised) or a border (outlined).",
  kitId: "cmp_card",
  axes: { style: ["raised", "outlined"] },
  defaults: { style: "raised" },
  build: () => ({
    parts: {
      root: {
        fill: "$color.surface",
        radius: "$radius.lg",
        shadow: "$shadow.card",
        padding: "$spacing.md",
        gap: "$spacing.sm",
      },
    },
    overrides: [
      {
        when: { style: "outlined" },
        parts: { root: { border: { width: 1, color: "$color.border" }, shadow: "$shadow.none" } },
      },
    ],
  }),
  platforms: ["web", "native"],
});

/** The props every platform's Card takes for its look. */
export type CardOptions = {
  /** The kit's `style` axis (named `variant` here, as `style` is the platforms' style prop). */
  variant?: (typeof card.axes)["style"][number];
};

export function cardVariant({ variant = "raised" }: Loose<CardOptions>) {
  return { style: variant } as const;
}
