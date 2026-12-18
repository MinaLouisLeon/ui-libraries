import type { Loose } from "./component";
import { defineComponent } from "./component";

/** mihawk-design kit's Icon button (cmp_icon_button): a round button with only an icon. */
export const iconButton = defineComponent({
  id: "icon-button",
  name: "Icon button",
  description: "A round button that shows only an icon, plain (standard) or filled.",
  kitId: "cmp_icon_button",
  axes: { kind: ["standard", "filled"] },
  defaults: { kind: "standard" },
  build: (kit) => ({
    parts: {
      root: {
        fill: "$color.clear",
        radius: "$radius.full",
        width: kit.controlHeight,
        height: kit.controlHeight,
      },
      icon: { color: "$color.text", iconSize: kit.iconSize },
    },
    overrides: [
      {
        when: { kind: "filled" },
        parts: { root: { fill: "$color.primary" }, icon: { color: "$color.onPrimary" } },
      },
    ],
  }),
  platforms: ["web", "native"],
});

/** The props every platform's IconButton takes for its look (besides icon, label and press). */
export type IconButtonOptions = {
  kind?: (typeof iconButton.axes)["kind"][number];
  /** Can't be pressed; shown at `DISABLED_OPACITY` (the kit file has no disabled state). */
  disabled?: boolean;
};

export function iconButtonVariant({ kind = "standard" }: Loose<IconButtonOptions>) {
  return { kind } as const;
}
