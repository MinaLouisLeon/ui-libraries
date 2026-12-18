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

/** A circle of radius 9 around the centre, for the status glyphs. */
const CIRCLE = "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z";

export const GLYPHS: Readonly<Partial<Record<IconRole, Glyph>>> = {
  check: { paths: ["M5 12.5l4.5 4.5L19 7.5"] },
  search: { paths: ["M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13z", "M15.5 15.5L20 20"] },
  add: { paths: ["M12 5v14", "M5 12h14"] },
  chevron: { paths: ["M9.5 6l6 6-6 6"] },
  info: { paths: [CIRCLE, "M12 11v5", "M12 8h.01"] },
  success: { paths: [CIRCLE, "M8 12.5l2.5 2.5L16 9.5"] },
  error: { paths: [CIRCLE, "M12 7.5v5", "M12 16h.01"] },
  back: { paths: ["M14.5 6l-6 6 6 6"] },
  // Three dots, each a small ring that the stroke fills in (bolder than a round cap alone).
  more: {
    paths: [
      "M5 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0z",
      "M11 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0z",
      "M17 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0z",
    ],
  },
  home: { paths: ["M4 11l8-7 8 7", "M6 9.5V20h12V9.5", "M10 20v-5h4v5"] },
  explore: { paths: [CIRCLE, "M15.5 8.5l-2 5-5 2 2-5z"] },
  person: { paths: ["M12 4a4 4 0 1 0 0 8a4 4 0 1 0 0-8z", "M5 20c0-3.5 3-6 7-6s7 2.5 7 6"] },
};

/** The stroke width on the 24-unit grid. */
export const GLYPH_STROKE = 2;
