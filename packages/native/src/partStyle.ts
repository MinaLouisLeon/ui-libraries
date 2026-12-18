import type { ResolvedPart, TypographyValue } from "@mihawksolutions/core";
import type { TextStyle, ViewStyle } from "react-native";

/**
 * A resolved part → React Native styles, matching the web's CSS: logical padding (start/end
 * mirror in RTL), `boxShadow` layers (RN 0.76+), and the line height turned into pixels.
 *
 * The font family is left to the platform: the kit's Inter is only used when the app loads it
 * (pass it through `style`), so text never fails over to an unknown family.
 */

type Weight = NonNullable<TextStyle["fontWeight"]>;
/** RN 0.88 style types are read-only; these are built up, then returned. */
type Mutable<T> = { -readonly [K in keyof T]: T[K] };

export function typographyStyle(typography: TypographyValue | undefined): TextStyle {
  if (!typography) return {};
  const style: Mutable<TextStyle> = { fontSize: typography.fontSize };
  if (typography.fontWeight !== undefined) {
    style.fontWeight = String(Math.round(typography.fontWeight / 100) * 100) as Weight;
  }
  if (typography.lineHeight !== undefined) {
    style.lineHeight = Math.round(typography.fontSize * typography.lineHeight);
  }
  if (typography.letterSpacing !== undefined) style.letterSpacing = typography.letterSpacing;
  if (typography.italic) style.fontStyle = "italic";
  return style;
}

/** Box styles of a part (background, border, radius, shadow, size, padding, gap). */
export function viewStyle(part: ResolvedPart): ViewStyle {
  const style: Mutable<ViewStyle> = {};
  if (part.background !== undefined) style.backgroundColor = part.background;
  if (part.radius !== undefined) style.borderRadius = part.radius;
  if (part.opacity !== undefined) style.opacity = part.opacity;
  if (part.border) {
    style.borderWidth = part.border.width;
    style.borderColor = part.border.color;
  }
  if (part.shadow && part.shadow.length > 0) {
    style.boxShadow = part.shadow.map((layer) => ({
      offsetX: layer.x,
      offsetY: layer.y,
      blurRadius: layer.blur,
      spreadDistance: layer.spread ?? 0,
      color: layer.color,
      inset: layer.inset ?? false,
    }));
  }
  if (part.height !== undefined) style.height = part.height;
  if (part.padding) {
    const [top, end, bottom, start] = part.padding;
    Object.assign(style, {
      paddingTop: top,
      paddingEnd: end,
      paddingBottom: bottom,
      paddingStart: start,
    });
  }
  if (part.gap !== undefined) style.gap = part.gap;
  if (part.width !== undefined) style.width = part.width;
  if (part.minHeight !== undefined) style.minHeight = part.minHeight;
  return style;
}

/** Text styles of a part (colour and typography). */
export function textStyle(part: ResolvedPart): TextStyle {
  const style: Mutable<TextStyle> = { ...typographyStyle(part.typography) };
  if (part.color !== undefined) style.color = part.color;
  if (part.align !== undefined) {
    style.textAlign = part.align === "start" ? "auto" : part.align === "end" ? "right" : "center";
  }
  return style;
}
