import type { IconRole } from "@mihawksolutions/core";
import { GLYPH_STROKE, GLYPHS } from "@mihawksolutions/core";

/** A built-in icon (see core's icons.ts), drawn as an SVG in the given colour. */
export function Glyph({ role, size, color }: { role: IconRole; size: number; color: string }) {
  const glyph = GLYPHS[role];
  if (!glyph) return null;
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={GLYPH_STROKE}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ display: "block", flexShrink: 0 }}
    >
      {glyph.paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
