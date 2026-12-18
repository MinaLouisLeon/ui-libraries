/**
 * Small colour helpers for effects. Raw colours only (resolve tokens first).
 * Functions marked "worklet" can also run on the React Native UI thread (Reanimated).
 */

/** "#RGB", "#RGBA", "#RRGGBB" or "#RRGGBBAA" → [r, g, b, a] with a in 0–1, or null. */
export function parseHex(color: string): [number, number, number, number] | null {
  "worklet";
  const hex = color.startsWith("#") ? color.slice(1) : "";
  if (!/^([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(hex)) return null;
  const full =
    hex.length <= 4
      ? hex
          .split("")
          .map((c) => c + c)
          .join("")
      : hex;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const a = full.length === 8 ? parseInt(full.slice(6, 8), 16) / 255 : 1;
  return [r, g, b, a];
}

/**
 * A raw colour with its opacity multiplied by `alpha` (0–1), as "rgba(…)".
 * Hex colours and "transparent" are handled; other formats are returned unchanged.
 */
export function withAlpha(color: string, alpha: number): string {
  "worklet";
  if (color === "transparent") return "rgba(0, 0, 0, 0)";
  const rgba = parseHex(color);
  if (!rgba) return color;
  const a = Math.round(Math.min(1, Math.max(0, rgba[3] * alpha)) * 1000) / 1000;
  return `rgba(${rgba[0]}, ${rgba[1]}, ${rgba[2]}, ${a})`;
}

/**
 * A weighted mix of raw colours, with opacity multiplied by `alpha`, as "rgba(…)".
 * Weights don't need to add up to 1. If any colour isn't hex, the heaviest colour is used as is.
 */
export function mixColors(
  colors: readonly string[],
  weights: readonly number[],
  alpha: number,
): string {
  "worklet";
  let total = 0;
  let r = 0;
  let g = 0;
  let b = 0;
  let a = 0;
  let heaviest = 0;
  for (let i = 0; i < colors.length; i++) {
    const w = Math.max(0, weights[i] ?? 0);
    if (w > (weights[heaviest] ?? 0)) heaviest = i;
    if (w === 0) continue;
    const rgba = parseHex(colors[i] ?? "");
    if (!rgba) return withAlpha(colors[heaviest] ?? colors[i] ?? "transparent", alpha);
    r += rgba[0] * w;
    g += rgba[1] * w;
    b += rgba[2] * w;
    a += rgba[3] * w;
    total += w;
  }
  if (total === 0) return "rgba(0, 0, 0, 0)";
  const out = Math.round(Math.min(1, Math.max(0, (a / total) * alpha)) * 1000) / 1000;
  return `rgba(${Math.round(r / total)}, ${Math.round(g / total)}, ${Math.round(b / total)}, ${out})`;
}
