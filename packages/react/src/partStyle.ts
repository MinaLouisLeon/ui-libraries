import type { ResolvedPart, TypographyValue } from "@mihawksolutions/core";
import { DISABLED_OPACITY, fontFamilies } from "@mihawksolutions/core";
import type { CSSProperties } from "react";

/**
 * A resolved part → CSS, the way mihawk-design's renderer writes the same kit styles: logical
 * padding (mirrors in RTL), `lineHeight` as a multiple, shadows as `box-shadow`.
 */

/** CSS's generic families: written bare, as a quoted name means a font with that name. */
const GENERIC_FAMILIES = new Set([
  "system-ui",
  "sans-serif",
  "serif",
  "monospace",
  "ui-sans-serif",
]);

export function fontFamilyCss(family: string | undefined): string {
  return fontFamilies(family)
    .map((name) => (GENERIC_FAMILIES.has(name) ? name : `"${name.replace(/"/g, "")}"`))
    .join(", ");
}

export function typographyCss(typography: TypographyValue | undefined): CSSProperties {
  if (!typography) return {};
  const css: CSSProperties = {
    fontFamily: fontFamilyCss(typography.fontFamily),
    fontSize: typography.fontSize,
  };
  if (typography.fontWeight !== undefined) css.fontWeight = typography.fontWeight;
  if (typography.lineHeight !== undefined) css.lineHeight = typography.lineHeight;
  if (typography.letterSpacing !== undefined) css.letterSpacing = typography.letterSpacing;
  if (typography.italic) css.fontStyle = "italic";
  return css;
}

export function partCss(part: ResolvedPart): CSSProperties {
  const css: CSSProperties = { ...typographyCss(part.typography) };
  if (part.background !== undefined) css.backgroundColor = part.background;
  if (part.color !== undefined) css.color = part.color;
  if (part.radius !== undefined) css.borderRadius = part.radius;
  if (part.opacity !== undefined) css.opacity = part.opacity;
  if (part.border) css.border = `${part.border.width}px solid ${part.border.color}`;
  if (part.shadow && part.shadow.length > 0) {
    css.boxShadow = part.shadow
      .map(
        (layer) =>
          `${layer.inset ? "inset " : ""}${layer.x}px ${layer.y}px ${layer.blur}px ${layer.spread ?? 0}px ${layer.color}`,
      )
      .join(", ");
  }
  if (part.height !== undefined) css.height = part.height;
  if (part.padding) {
    const [top, end, bottom, start] = part.padding;
    Object.assign(css, {
      paddingBlockStart: top,
      paddingInlineEnd: end,
      paddingBlockEnd: bottom,
      paddingInlineStart: start,
    });
  }
  if (part.gap !== undefined) css.gap = part.gap;
  if (part.width !== undefined) css.width = part.width;
  if (part.minHeight !== undefined) css.minHeight = part.minHeight;
  if (part.align !== undefined) css.textAlign = part.align;
  return css;
}

/** A see-through layer of `color`, for hover and press feedback on any background. */
export const tint = (color: string, percent: number) =>
  `linear-gradient(color-mix(in srgb, ${color} ${percent}%, transparent), color-mix(in srgb, ${color} ${percent}%, transparent))`;

/** Hides an element visually but keeps it for screen readers and keyboards (native inputs). */
export const visuallyHidden: CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  border: 0,
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
  opacity: 0,
};

/** The row every toggle sits in: control and label, dimmed when disabled. */
export function toggleRoot(
  root: CSSProperties,
  disabled: boolean | undefined,
  style: CSSProperties | undefined,
): CSSProperties {
  return {
    position: "relative",
    boxSizing: "border-box",
    display: "inline-flex",
    flexDirection: "row",
    alignItems: "center",
    cursor: disabled ? "default" : "pointer",
    ...root,
    ...(disabled ? { opacity: DISABLED_OPACITY } : {}),
    ...style,
  };
}
