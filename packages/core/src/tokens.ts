import { z } from "zod";
import type { ColorRef, ColorOrGradient } from "./primitives";
import { RawColor } from "./primitives";

/**
 * The parts of a mihawk-design `tokens.json` that Mihawk UI reads: colours (one value, or one per
 * mode), radii, spacing, typography and shadows. Other groups (platforms, …) are allowed and kept.
 * Everything but colours is optional, so older or smaller tokens files still read.
 */
export const ColorTokenValue = z.union([RawColor, z.record(z.string(), RawColor)]);

/** One text style, as mihawk-design writes it. `lineHeight` is a multiple of the font size. */
export const TypographyValue = z.looseObject({
  fontFamily: z.string().optional(),
  fontSize: z.number().positive(),
  fontWeight: z.number().min(1).max(1000).optional(),
  lineHeight: z.number().positive().optional(),
  letterSpacing: z.number().optional(),
  italic: z.boolean().optional(),
});

/** One shadow layer. `color` may be a colour token. */
export const ShadowLayer = z.looseObject({
  x: z.number(),
  y: z.number(),
  blur: z.number().min(0),
  spread: z.number().optional(),
  color: z.string(),
  inset: z.boolean().optional(),
});

export const Tokens = z.looseObject({
  modes: z.array(z.string()).optional(),
  color: z.record(z.string(), ColorTokenValue),
  radius: z.record(z.string(), z.number().min(0)).optional(),
  spacing: z.record(z.string(), z.number()).optional(),
  typography: z.record(z.string(), TypographyValue).optional(),
  shadow: z.record(z.string(), z.array(ShadowLayer)).optional(),
});

export type ColorTokenValue = z.infer<typeof ColorTokenValue>;
export type TypographyValue = z.infer<typeof TypographyValue>;
export type ShadowLayer = z.infer<typeof ShadowLayer>;
export type Tokens = z.infer<typeof Tokens>;
export type ColorMode = "light" | "dark";

/**
 * Used when an app gives no tokens. Same names and values as mihawk-design's Desktop / Web
 * starter kit, so looks made in the Studio preview the same as in a new mihawk-design project.
 */
export const DEFAULT_TOKENS: Tokens = {
  modes: ["light", "dark"],
  color: {
    primary: { light: "#2563EB", dark: "#3B82F6" },
    onPrimary: { light: "#FFFFFF", dark: "#FFFFFF" },
    primaryContainer: { light: "#DBEAFE", dark: "#1E3A8A" },
    background: { light: "#F8FAFC", dark: "#0B1120" },
    surface: { light: "#FFFFFF", dark: "#111827" },
    surfaceVariant: { light: "#F1F5F9", dark: "#1F2937" },
    text: { light: "#0F172A", dark: "#F1F5F9" },
    textMuted: { light: "#64748B", dark: "#94A3B8" },
    border: { light: "#E2E8F0", dark: "#334155" },
    danger: { light: "#DC2626", dark: "#F87171" },
    success: { light: "#16A34A", dark: "#4ADE80" },
    scrim: { light: "#0F172A66", dark: "#00000099" },
    clear: "#00000000",
  },
  radius: { sm: 4, md: 6, lg: 10, full: 9999 },
  spacing: { xxs: 2, xs: 4, sm: 8, md: 16, lg: 24, xl: 32 },
  typography: {
    "title.lg": { fontFamily: "Inter", fontSize: 28, fontWeight: 700, lineHeight: 1.25 },
    "heading.md": { fontFamily: "Inter", fontSize: 18, fontWeight: 600, lineHeight: 1.35 },
    "body.md": { fontFamily: "Inter", fontSize: 14, fontWeight: 400, lineHeight: 1.5 },
    "body.sm": { fontFamily: "Inter", fontSize: 13, fontWeight: 400, lineHeight: 1.45 },
    "label.md": { fontFamily: "Inter", fontSize: 14, fontWeight: 500, lineHeight: 1.4 },
    "label.sm": { fontFamily: "Inter", fontSize: 12, fontWeight: 500, lineHeight: 1.3 },
    caption: { fontFamily: "Inter", fontSize: 11, fontWeight: 500, lineHeight: 1.3 },
  },
  shadow: {
    none: [],
    card: [{ x: 0, y: 1, blur: 2, spread: 0, color: "#0F172A14" }],
    overlay: [{ x: 0, y: 16, blur: 40, spread: -8, color: "#0F172A40" }],
  },
};

/** Fallback when a token can't be found, so a typo shows up as an obvious colour. */
export const MISSING_COLOR = "#FF00FF";

const tokenName = (ref: string, group: string): string | undefined =>
  ref.startsWith(`$${group}.`) ? ref.slice(group.length + 2) : undefined;

/** A colour token or raw colour → a raw colour, for the given mode. */
export function resolveColor(ref: ColorRef, tokens: Tokens, mode: ColorMode): string {
  const name = tokenName(ref, "color");
  if (name === undefined) return ref;
  const value = tokens.color[name];
  if (value === undefined) return MISSING_COLOR;
  if (typeof value === "string") return value;
  return value[mode] ?? Object.values(value)[0] ?? MISSING_COLOR;
}

/** A radius token or number → pixels. Unknown tokens give 0. */
export function resolveRadius(ref: string | number, tokens: Tokens): number {
  if (typeof ref === "number") return ref;
  const name = tokenName(ref, "radius");
  return (name !== undefined ? tokens.radius?.[name] : undefined) ?? 0;
}

/** A gradient's stops as raw colours. A single colour becomes one stop at 0. */
export type ResolvedStops = { color: string; position: number }[];

/** A colour or gradient → raw colour stops. Effects build their own gradient from these. */
export function resolveStops(
  value: ColorOrGradient,
  tokens: Tokens,
  mode: ColorMode,
): ResolvedStops {
  if (typeof value === "string") return [{ color: resolveColor(value, tokens, mode), position: 0 }];
  return value.stops.map((stop) => ({
    color: resolveColor(stop.color, tokens, mode),
    position: stop.position,
  }));
}

/** A spacing token or number → pixels. Unknown tokens give 0. */
export function resolveSpacing(ref: string | number, tokens: Tokens): number {
  if (typeof ref === "number") return ref;
  const name = tokenName(ref, "spacing");
  return (name !== undefined ? tokens.spacing?.[name] : undefined) ?? 0;
}

/** A typography token → its text style; undefined when the token is unknown. */
export function resolveTypography(ref: string, tokens: Tokens): TypographyValue | undefined {
  const name = tokenName(ref, "typography");
  return name !== undefined ? tokens.typography?.[name] : undefined;
}

/** A shadow token → its layers with raw colours. Unknown tokens give no shadow. */
export function resolveShadow(ref: string, tokens: Tokens, mode: ColorMode): ShadowLayer[] {
  const name = tokenName(ref, "shadow");
  const layers = (name !== undefined ? tokens.shadow?.[name] : undefined) ?? [];
  return layers.map((layer) => ({ ...layer, color: resolveColor(layer.color, tokens, mode) }));
}
