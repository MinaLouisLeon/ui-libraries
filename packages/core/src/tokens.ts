import { z } from "zod";
import type { ColorRef, ColorOrGradient } from "./primitives";
import { RawColor } from "./primitives";

/**
 * The parts of a mihawk-design `tokens.json` that Mihawk UI reads: colours (one value, or one per
 * mode) and radii. Other groups (typography, spacing, shadow, platforms) are allowed and kept.
 */
export const ColorTokenValue = z.union([RawColor, z.record(z.string(), RawColor)]);

export const Tokens = z.looseObject({
  modes: z.array(z.string()).optional(),
  color: z.record(z.string(), ColorTokenValue),
  radius: z.record(z.string(), z.number().min(0)).optional(),
});

export type ColorTokenValue = z.infer<typeof ColorTokenValue>;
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
