import type { Loose } from "./component";
import { defineComponent } from "./component";

/** mihawk-design kit's Button (cmp_button): a label with an optional icon. */
export const button = defineComponent({
  id: "button",
  name: "Button",
  description: "A button with a label and an optional icon, in four kinds and two sizes.",
  kitId: "cmp_button",
  axes: {
    kind: ["primary", "secondary", "ghost", "danger"],
    size: ["md", "sm"],
    state: ["default", "disabled"],
  },
  defaults: { kind: "primary", size: "md", state: "default" },
  build: (kit) => ({
    parts: {
      root: {
        fill: "$color.primary",
        radius: kit.buttonRadius,
        height: kit.controlHeight,
        padding: [0, "$spacing.lg", 0, "$spacing.lg"],
        gap: "$spacing.sm",
      },
      icon: { color: "$color.onPrimary", iconSize: kit.iconSize - 2 },
      label: { color: "$color.onPrimary", typography: "$typography.label.md" },
    },
    overrides: [
      {
        when: { kind: "secondary" },
        parts: {
          root: { fill: "$color.primaryContainer" },
          icon: { color: "$color.primary" },
          label: { color: "$color.primary" },
        },
      },
      {
        when: { kind: "ghost" },
        parts: {
          root: { fill: "$color.clear" },
          icon: { color: "$color.primary" },
          label: { color: "$color.primary" },
        },
      },
      { when: { kind: "danger" }, parts: { root: { fill: "$color.danger" } } },
      {
        when: { size: "sm" },
        parts: {
          root: {
            height: Math.round(kit.controlHeight * 0.8),
            padding: [0, "$spacing.md", 0, "$spacing.md"],
          },
          label: { typography: "$typography.label.sm" },
        },
      },
      { when: { state: "disabled" }, parts: { root: { opacity: 0.4 } } },
    ],
  }),
  platforms: ["web", "native"],
});

type ButtonAxes = typeof button.axes;

/** The props every platform's Button takes for its look (besides label, icon and press). */
export type ButtonOptions = {
  kind?: ButtonAxes["kind"][number];
  size?: ButtonAxes["size"][number];
  /** Can't be pressed; shown at reduced opacity. */
  disabled?: boolean;
};

/** Props → the kit variant. The kit's `state` comes from `disabled`. */
export function buttonVariant({ kind = "primary", size = "md", disabled }: Loose<ButtonOptions>) {
  return { kind, size, state: disabled ? "disabled" : "default" } as const;
}
