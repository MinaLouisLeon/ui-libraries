/**
 * Built-in icons that base components draw themselves (a checkbox's check mark, a search
 * field's magnifier). mihawk-design's kits name an icon per role (`lucide:check`,
 * `material:check`); components here refer to the role and draw one Mihawk glyph for it, the
 * same on every platform. Icons that apps pass in (a button's icon) are not covered here.
 */
export type IconRole =
  | "back"
  | "chevron"
  | "search"
  | "check"
  | "close"
  | "add"
  | "more"
  | "home"
  | "explore"
  | "person"
  | "settings"
  | "bell"
  | "info"
  | "success"
  | "error"
  | "star"
  | "folder"
  | "users";

/**
 * A glyph on a 24 × 24 grid: SVG path data drawn as 2-pixel round strokes (scaled with the icon)
 * in the part's colour. Drawn for Mihawk UI, not copied from an icon set.
 */
export type Glyph = { readonly paths: readonly string[] };

export const GLYPHS: Readonly<Partial<Record<IconRole, Glyph>>> = {
  check: { paths: ["M5 12.5l4.5 4.5L19 7.5"] },
  search: { paths: ["M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13z", "M15.5 15.5L20 20"] },
  add: { paths: ["M12 5v14", "M5 12h14"] },
};

/** The stroke width on the 24-unit grid. */
export const GLYPH_STROKE = 2;
