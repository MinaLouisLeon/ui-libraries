import type { IconRole } from "@mihawksolutions/core";
import { GLYPH_STROKE, GLYPHS } from "@mihawksolutions/core";
import { Canvas, Group, Path } from "@shopify/react-native-skia";
import { I18nManager, StyleSheet } from "react-native";

/**
 * A built-in icon (see core's icons.ts), drawn with Skia in the given colour. `mirror` flips it
 * when the app runs right to left, for chevrons and arrows that point "forward".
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
    <Canvas
      // One style object: on the web, Skia's Canvas hands its style straight to the DOM.
      style={StyleSheet.flatten([
        { width: size, height: size },
        mirror && I18nManager.isRTL ? { transform: [{ scaleX: -1 }] } : null,
      ])}
      pointerEvents="none"
      // Web: an icon never animates, so it gives its GPU context back once drawn (browsers allow
      // about 16 at a time). Phones ignore this.
      __destroyWebGLContextAfterRender
    >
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
