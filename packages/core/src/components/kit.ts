/**
 * mihawk-design's three starter kits differ only in tokens (see kitTokens.ts) and these
 * measurements. Every kit uses the same token names, so a component definition is written once
 * and filled in per kit. Values from mihawk-design's `src/project/kits/styles.ts`.
 */
export type KitId = "ios" | "material" | "desktop";

export type KitMetrics = {
  id: KitId;
  name: string;
  /** Height of buttons and fields. */
  controlHeight: number;
  /** Radius token for buttons ("$radius.full" for pill buttons). */
  buttonRadius: string;
  /** Radius token for fields and small surfaces. */
  fieldRadius: string;
  iconSize: number;
  /** Text fields: a border all around, or a tinted background. */
  fieldStyle: "outlined" | "filled";
};

export const KITS: Readonly<Record<KitId, KitMetrics>> = {
  ios: {
    id: "ios",
    name: "iOS",
    controlHeight: 50,
    buttonRadius: "$radius.md",
    fieldRadius: "$radius.md",
    iconSize: 22,
    fieldStyle: "filled",
  },
  material: {
    id: "material",
    name: "Android (Material 3)",
    controlHeight: 40,
    buttonRadius: "$radius.full",
    fieldRadius: "$radius.sm",
    iconSize: 24,
    fieldStyle: "outlined",
  },
  desktop: {
    id: "desktop",
    name: "Desktop / Web",
    controlHeight: 36,
    buttonRadius: "$radius.md",
    fieldRadius: "$radius.md",
    iconSize: 18,
    fieldStyle: "outlined",
  },
};

/** The kit used when none is given: Desktop / Web, the same as `DEFAULT_TOKENS`. */
export const DEFAULT_KIT: KitMetrics = KITS.desktop;
