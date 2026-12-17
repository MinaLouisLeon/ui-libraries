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
