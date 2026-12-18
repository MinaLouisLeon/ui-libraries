import type { Loose } from "./component";
import { defineComponent } from "./component";

/**
 * mihawk-design kit's Checkbox, Switch and Radio: a control and a label, `checked` on or off.
 * Disabled is not a kit state; platforms show it at `DISABLED_OPACITY`.
 */

const label = { color: "$color.text", typography: "$typography.body.md" } as const;

export const checkbox = defineComponent({
  id: "checkbox",
  effectPart: "box",
  name: "Checkbox",
  description: "A square box that shows a check mark when on, with a label.",
  kitId: "cmp_checkbox",
  axes: { checked: ["off", "on"] },
  defaults: { checked: "off" },
  build: () => ({
    parts: {
      root: { gap: "$spacing.sm" },
      box: {
        fill: "$color.clear",
        radius: "$radius.sm",
        border: { width: 2, color: "$color.textMuted" },
        width: 20,
        height: 20,
      },
      check: { color: "$color.onPrimary", iconSize: 16, icon: "check", visible: false },
      label,
    },
    overrides: [
      {
        when: { checked: "on" },
        parts: {
          box: { fill: "$color.primary", border: { width: 2, color: "$color.primary" } },
          check: { visible: true },
        },
      },
    ],
  }),
  platforms: ["web", "native"],
});

/** Track size per kit: iOS 51 × 31, Material 52 × 32, Desktop / Web 36 × 20. */
function trackSize(kitId: string): [number, number] {
  return kitId === "ios" ? [51, 31] : kitId === "material" ? [52, 32] : [36, 20];
}

export const switchControl = defineComponent({
  id: "switch",
  effectPart: "track",
  name: "Switch",
  description: "An on/off switch: a knob that slides along a track, after a label.",
  kitId: "cmp_switch",
  axes: { checked: ["off", "on"] },
  defaults: { checked: "off" },
  build: (kit) => {
    const [width, height] = trackSize(kit.id);
    const knob = height - 4;
    return {
      parts: {
        root: { gap: "$spacing.sm" },
        label,
        track: { fill: "$color.surfaceVariant", radius: "$radius.full", width, height },
        knob: {
          fill: "$color.surface",
          radius: "$radius.full",
          shadow: "$shadow.card",
          width: knob,
          height: knob,
          x: 2,
          y: 2,
        },
      },
      overrides: [
        {
          when: { checked: "on" },
          parts: {
            track: { fill: "$color.primary" },
            knob: { x: width - knob - 2, fill: "$color.onPrimary" },
          },
        },
      ],
    };
  },
  platforms: ["web", "native"],
});

export const radio = defineComponent({
  id: "radio",
  effectPart: "outer",
  name: "Radio",
  description: "A round button for picking one of several options, with a label.",
  kitId: "cmp_radio",
  axes: { checked: ["off", "on"] },
  defaults: { checked: "off" },
  build: () => ({
    parts: {
      root: { gap: "$spacing.sm" },
      outer: {
        fill: "$color.clear",
        radius: "$radius.full",
        border: { width: 2, color: "$color.textMuted" },
        width: 20,
        height: 20,
      },
      dot: {
        fill: "$color.primary",
        radius: "$radius.full",
        width: 10,
        height: 10,
        visible: false,
      },
      label,
    },
    overrides: [
      {
        when: { checked: "on" },
        parts: {
          outer: { border: { width: 2, color: "$color.primary" } },
          dot: { visible: true },
        },
      },
    ],
  }),
  platforms: ["web", "native"],
});

/** The props every platform's Checkbox, Switch and Radio take for their look. */
export type ToggleOptions = {
  checked?: boolean;
  disabled?: boolean;
};
export type CheckboxOptions = ToggleOptions;
export type SwitchOptions = ToggleOptions;
export type RadioOptions = ToggleOptions;

export function toggleVariant({ checked }: Loose<ToggleOptions>) {
  return { checked: checked ? "on" : "off" } as const;
}
