import type { Loose } from "./component";
import { defineComponent } from "./component";

/** mihawk-design kit's Text field (cmp_text_field): a label, an input box and helper text. */
export const textField = defineComponent({
  id: "text-field",
  effectPart: "box",
  name: "Text field",
  description: "A one-line text input with a label and optional helper or error text.",
  kitId: "cmp_text_field",
  axes: { state: ["default", "error", "disabled"] },
  defaults: { state: "default" },
  build: (kit) => ({
    parts: {
      root: { gap: "$spacing.xs" },
      label: { color: "$color.textMuted", typography: "$typography.body.sm" },
      box: {
        // Outlined: a border all around. Filled (iOS kit): a tinted box, its border the same tint.
        ...(kit.fieldStyle === "outlined"
          ? { fill: "$color.clear", border: { width: 1, color: "$color.border" } }
          : {
              fill: "$color.surfaceVariant",
              border: { width: 1, color: "$color.surfaceVariant" },
            }),
        radius: kit.fieldRadius,
        height: kit.controlHeight,
        padding: [0, "$spacing.md", 0, "$spacing.md"],
      },
      input: { color: "$color.text", typography: "$typography.body.md" },
      helper: { color: "$color.textMuted", typography: "$typography.caption" },
    },
    overrides: [
      {
        when: { state: "error" },
        parts: {
          box: { border: { width: 1, color: "$color.danger" } },
          helper: { color: "$color.danger" },
        },
      },
      { when: { state: "disabled" }, parts: { root: { opacity: 0.5 } } },
    ],
  }),
  platforms: ["web", "native"],
});

/** The props every platform's TextField takes for its look (besides label, value, …). */
export type TextFieldOptions = {
  /** Shows the error state. A string is shown in place of the helper text. */
  error?: boolean | string;
  disabled?: boolean;
};

/** Props → the kit variant. Disabled wins over error, as a disabled field can't be fixed. */
export function textFieldVariant({ error, disabled }: Loose<TextFieldOptions>) {
  const state = disabled ? "disabled" : error ? "error" : "default";
  return { state } as const;
}
