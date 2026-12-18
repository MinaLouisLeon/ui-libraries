import type { IconRole } from "@mihawksolutions/core";
import { GLYPH_STROKE, GLYPHS } from "@mihawksolutions/core";
import { Canvas, Group, Path } from "@shopify/react-native-skia";

/** A built-in icon (see core's icons.ts), drawn with Skia in the given colour. */
export function Glyph({ role, size, color }: { role: IconRole; size: number; color: string }) {
  const glyph = GLYPHS[role];
  if (!glyph) return null;
  return (
    <Canvas style={{ width: size, height: size }} pointerEvents="none">
      <Group transform={[{ scale: size / 24 }]}>
        {glyph.paths.map((d) => (
          <Path
            key={d}
            path={d}
            color={color}
            style="stroke"
            strokeWidth={GLYPH_STROKE}
            strokeCap="round"
            strokeJoin="round"
          />
        ))}
      </Group>
    </Canvas>
  );
}
