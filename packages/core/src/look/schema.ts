import { z } from "zod";
import {
  ColorRef,
  EffectId,
  KeyName,
  Radius,
  ShadowTokenRef,
  SpacingTokenRef,
  TypographyTokenRef,
} from "../primitives";
import { LOOK_VERSION } from "./version";

/**
 * Structure of a look file. Effect settings and component overrides are checked separately (see
 * validate.ts): against the registered effects, and against the base component definitions.
 */

export const EffectUse = z.strictObject({
  effect: EffectId,
  params: z
    .record(z.string(), z.unknown())
    .optional()
    .describe("Settings of the effect. Omitted settings use the effect's defaults."),
});

/** A spacing token or pixels. */
const Spacing = z.union([SpacingTokenRef, z.number().min(0)]);
const Pixels = z.number().min(0);

/**
 * How a look restyles one part of a base component: the style fields of the component's own
 * definition (PartStyle), never its structure (visibility, placement, built-in icon, mirroring).
 */
export const PartLook = z.strictObject({
  fill: ColorRef.optional().describe("Background."),
  color: ColorRef.optional().describe("Text or icon colour."),
  radius: Radius.optional().describe("Corner radius: a $radius token or pixels."),
  opacity: z.number().min(0).max(1).optional(),
  typography: TypographyTokenRef.optional().describe("Text style, a $typography token."),
  border: z
    .strictObject({ width: Pixels, color: ColorRef })
    .optional()
    .describe("Border: both width and colour (width 0 for none)."),
  shadow: ShadowTokenRef.optional().describe("Shadow, a $shadow token."),
  padding: z
    .union([Spacing, z.tuple([Spacing, Spacing, Spacing, Spacing])])
    .optional()
    .describe("One value for every side, or [top, end, bottom, start]."),
  gap: Spacing.optional().describe("Space between children."),
  height: Pixels.optional(),
  width: Pixels.optional(),
  minHeight: Pixels.optional(),
  iconSize: Pixels.optional().describe("Icon size in pixels."),
});

/** The fields a look may set on a part, in the order the Studio shows them. */
export const PART_LOOK_FIELDS = Object.keys(PartLook.shape) as (keyof PartLook)[];

/**
 * One override of a base component, applied after the component's own styles to every variant
 * its `when` matches (in order, like mihawk-design's kit files' `variantOverrides`).
 */
export const ComponentOverride = z.strictObject({
  when: z
    .record(KeyName, KeyName)
    .optional()
    .describe('Axis values this applies to, e.g. { "kind": "primary" }. Omitted: every variant.'),
  parts: z
    .record(KeyName, PartLook)
    .optional()
    .describe("New styles per part, merged over the component's own."),
  effects: z
    .array(EffectUse)
    .optional()
    .describe("Effects for these variants (checked now; drawn by components later)."),
});

export const Preset = z.strictObject({
  params: z.record(z.string(), z.unknown()),
});

export const ComponentLook = z.strictObject({
  overrides: z
    .array(ComponentOverride)
    .optional()
    .describe("Changes to a base component (the key must be a base component ID)."),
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
export type PartLook = z.infer<typeof PartLook>;
export type ComponentOverride = z.infer<typeof ComponentOverride>;
export type Preset = z.infer<typeof Preset>;
export type ComponentLook = z.infer<typeof ComponentLook>;
export type LookFile = z.infer<typeof LookFile>;
