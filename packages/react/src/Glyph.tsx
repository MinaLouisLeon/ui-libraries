import type { IconRole } from "@mihawksolutions/core";
import { GLYPH_STROKE, GLYPHS } from "@mihawksolutions/core";

/** Flips glyphs marked to mirror when they sit in a right-to-left layout. */
const MIRROR_CSS = "[data-mihawk-mirror]:dir(rtl){transform:scaleX(-1)}";

/**
 * A built-in icon (see core's icons.ts), drawn as an SVG in the given colour. `mirror` flips it
 * in right-to-left layouts, for chevrons and arrows that point "forward".
 */
export function Glyph({
  role,
  size,
  color,
  mirror,
}: {
  role: IconRole;
  size: number;
  color: string;
  mirror?: boolean | undefined;
}) {
  const glyph = GLYPHS[role];
  if (!glyph) return null;
  return (
    <>
      {mirror && (
        <style href="mihawk-glyph-mirror" precedence="default">
          {MIRROR_CSS}
        </style>
      )}
      <svg
        aria-hidden
        data-mihawk-mirror={mirror || undefined}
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
    </>
  );
}
