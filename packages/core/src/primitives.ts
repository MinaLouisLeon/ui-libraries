import { z } from "zod";

// ---------------------------------------------------------------------------
// Names and IDs
// ---------------------------------------------------------------------------

/** Names used as record keys (component, variant, preset names). Dots allowed for grouping. */
export const KeyName = z.string().regex(/^[A-Za-z0-9_][A-Za-z0-9_.-]*$/, {
  message: 'Names may only contain letters, digits, "_", "-" or "."',
});

/** Effect IDs are kebab-case, e.g. "edge-light". */
export const EffectId = z
  .string()
  .regex(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/, {
    message: 'Effect IDs must be kebab-case, e.g. "edge-light"',
  })
  .describe('Effect ID in kebab-case, e.g. "edge-light".');

// ---------------------------------------------------------------------------
// Token references: "$<group>.<name>", the same names as mihawk-design tokens.json
// ---------------------------------------------------------------------------

export const TOKEN_GROUPS = ["color", "typography", "spacing", "radius", "shadow"] as const;
export type TokenGroup = (typeof TOKEN_GROUPS)[number];

const tokenRef = (group: TokenGroup) =>
  z
    .string()
    .regex(new RegExp(`^\\$${group}\\.[A-Za-z0-9_][A-Za-z0-9_.-]*$`), {
      message: `Token references must look like "$${group}.<name>"`,
    })
    .describe(`Reference to a ${group} token, e.g. "$${group}.<name>".`);

export const ColorTokenRef = tokenRef("color");
export const TypographyTokenRef = tokenRef("typography");
export const SpacingTokenRef = tokenRef("spacing");
export const RadiusTokenRef = tokenRef("radius");
export const ShadowTokenRef = tokenRef("shadow");

// ---------------------------------------------------------------------------
// Raw values
// ---------------------------------------------------------------------------

/** Raw CSS-like color: #RGB, #RGBA, #RRGGBB, #RRGGBBAA, rgb()/rgba()/hsl()/hsla(), "transparent". */
export const RawColor = z
  .string()
  .regex(
    /^(#[0-9a-fA-F]{3}|#[0-9a-fA-F]{4}|#[0-9a-fA-F]{6}|#[0-9a-fA-F]{8}|(rgb|rgba|hsl|hsla)\([^)]*\)|transparent)$/,
    {
      message:
        'Colors must be a hex value (#RRGGBB / #RRGGBBAA), rgb()/rgba()/hsl()/hsla() or "transparent"',
    },
  )
  .describe("Raw color value. Prefer a $color token.");

/** A color token reference or a raw color. */
export const ColorRef = z.union([ColorTokenRef, RawColor]);

export const GradientStop = z.strictObject({
  color: ColorRef,
  position: z.number().min(0).max(1).describe("Stop position from 0 to 1."),
});

export const Gradient = z.strictObject({
  type: z.enum(["linear", "radial", "conic"]),
  angle: z.number().optional().describe("Angle in degrees (default 180)."),
  stops: z.array(GradientStop).min(2),
});

/** A color or a gradient: what most effect "color" settings accept. */
export const ColorOrGradient = z.union([ColorRef, Gradient]);

export const Radius = z.union([RadiusTokenRef, z.number().min(0)]);

export type ColorRef = z.infer<typeof ColorRef>;
export type Gradient = z.infer<typeof Gradient>;
export type ColorOrGradient = z.infer<typeof ColorOrGradient>;
