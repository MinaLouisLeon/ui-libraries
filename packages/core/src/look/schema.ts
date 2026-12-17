import { z } from "zod";
import { ColorRef, EffectId, KeyName, Radius } from "../primitives";
import { LOOK_VERSION } from "./version";

/**
 * Structure of a look file. Effect settings are checked separately against the effect's own
 * definition (see validate.ts), because they depend on which effects are registered.
 */

export const EffectUse = z.strictObject({
  effect: EffectId,
  params: z
    .record(z.string(), z.unknown())
    .optional()
    .describe("Settings of the effect. Omitted settings use the effect's defaults."),
});

export const LookStyle = z.strictObject({
  fill: ColorRef.optional().describe("Background fill."),
  color: ColorRef.optional().describe("Text / icon color."),
  radius: Radius.optional(),
  opacity: z.number().min(0).max(1).optional(),
});

export const VariantLook = z.strictObject({
  style: LookStyle.optional(),
  effects: z.array(EffectUse).optional(),
});

export const Preset = z.strictObject({
  params: z.record(z.string(), z.unknown()),
});

export const ComponentLook = z.strictObject({
  variants: z.record(KeyName, VariantLook).optional(),
  presets: z
    .record(KeyName, Preset)
    .optional()
    .describe("Named settings for an effect component. The component key must be an effect ID."),
});

export const LookFile = z.strictObject({
  lookVersion: z.literal(LOOK_VERSION).describe("Look file format version."),
  name: z.string().min(1),
  tokens: z
    .string()
    .min(1)
    .optional()
    .describe("Path to a tokens.json in the mihawk-design format, relative to the look file."),
  components: z.record(KeyName, ComponentLook),
});

export type EffectUse = z.infer<typeof EffectUse>;
export type LookStyle = z.infer<typeof LookStyle>;
export type VariantLook = z.infer<typeof VariantLook>;
export type Preset = z.infer<typeof Preset>;
export type ComponentLook = z.infer<typeof ComponentLook>;
export type LookFile = z.infer<typeof LookFile>;
