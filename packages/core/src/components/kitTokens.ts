import type { Tokens } from "../tokens";
import { DEFAULT_TOKENS } from "../tokens";

/**
 * The tokens of mihawk-design's three starter kits (generated from mihawk-design's
 * `src/project/kits/styles.ts`). Desktop / Web is `DEFAULT_TOKENS`.
 */
const IOS_TOKENS: Tokens = {
  modes: ["light", "dark"],
  color: {
    primary: {
      light: "#007AFF",
      dark: "#0A84FF",
    },
    onPrimary: {
      light: "#FFFFFF",
      dark: "#FFFFFF",
    },
    primaryContainer: {
      light: "#D9EAFF",
      dark: "#0A2A4D",
    },
    background: {
      light: "#F2F2F7",
      dark: "#000000",
    },
    surface: {
      light: "#FFFFFF",
      dark: "#1C1C1E",
    },
    surfaceVariant: {
      light: "#E9E9EE",
      dark: "#2C2C2E",
    },
    text: {
      light: "#000000",
      dark: "#FFFFFF",
    },
    textMuted: {
      light: "#6C6C70",
      dark: "#98989F",
    },
    border: {
      light: "#C6C6C8",
      dark: "#38383A",
    },
    danger: {
      light: "#FF3B30",
      dark: "#FF453A",
    },
    success: {
      light: "#34C759",
      dark: "#30D158",
    },
    scrim: {
      light: "#00000066",
      dark: "#00000099",
    },
    clear: "#00000000",
  },
  typography: {
    "title.lg": {
      fontFamily: "Inter",
      fontSize: 34,
      fontWeight: 700,
      lineHeight: 1.2,
    },
    "heading.md": {
      fontFamily: "Inter",
      fontSize: 20,
      fontWeight: 600,
      lineHeight: 1.3,
    },
    "body.md": {
      fontFamily: "Inter",
      fontSize: 17,
      fontWeight: 400,
      lineHeight: 1.35,
    },
    "body.sm": {
      fontFamily: "Inter",
      fontSize: 15,
      fontWeight: 400,
      lineHeight: 1.35,
    },
    "label.md": {
      fontFamily: "Inter",
      fontSize: 17,
      fontWeight: 600,
      lineHeight: 1.2,
    },
    "label.sm": {
      fontFamily: "Inter",
      fontSize: 13,
      fontWeight: 600,
      lineHeight: 1.2,
    },
    caption: {
      fontFamily: "Inter",
      fontSize: 11,
      fontWeight: 500,
      lineHeight: 1.2,
    },
  },
  spacing: {
    xxs: 2,
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
  },
  radius: {
    sm: 8,
    md: 12,
    lg: 16,
    full: 9999,
  },
  shadow: {
    none: [],
    card: [
      {
        x: 0,
        y: 1,
        blur: 3,
        spread: 0,
        color: "#0000001A",
      },
    ],
    overlay: [
      {
        x: 0,
        y: 12,
        blur: 32,
        spread: 0,
        color: "#00000040",
      },
    ],
  },
};

const MATERIAL_TOKENS: Tokens = {
  modes: ["light", "dark"],
  color: {
    primary: {
      light: "#6750A4",
      dark: "#D0BCFF",
    },
    onPrimary: {
      light: "#FFFFFF",
      dark: "#381E72",
    },
    primaryContainer: {
      light: "#E8DEF8",
      dark: "#4A4458",
    },
    background: {
      light: "#FEF7FF",
      dark: "#141218",
    },
    surface: {
      light: "#F7F2FA",
      dark: "#211F26",
    },
    surfaceVariant: {
      light: "#E7E0EC",
      dark: "#36343B",
    },
    text: {
      light: "#1D1B20",
      dark: "#E6E0E9",
    },
    textMuted: {
      light: "#49454F",
      dark: "#CAC4D0",
    },
    border: {
      light: "#79747E",
      dark: "#938F99",
    },
    danger: {
      light: "#B3261E",
      dark: "#F2B8B5",
    },
    success: {
      light: "#146C2E",
      dark: "#6DD58C",
    },
    scrim: {
      light: "#00000052",
      dark: "#00000080",
    },
    clear: "#00000000",
  },
  typography: {
    "title.lg": {
      fontFamily: "Roboto",
      fontSize: 28,
      fontWeight: 400,
      lineHeight: 1.3,
    },
    "heading.md": {
      fontFamily: "Roboto",
      fontSize: 22,
      fontWeight: 400,
      lineHeight: 1.3,
    },
    "body.md": {
      fontFamily: "Roboto",
      fontSize: 16,
      fontWeight: 400,
      lineHeight: 1.5,
    },
    "body.sm": {
      fontFamily: "Roboto",
      fontSize: 14,
      fontWeight: 400,
      lineHeight: 1.45,
    },
    "label.md": {
      fontFamily: "Roboto",
      fontSize: 14,
      fontWeight: 500,
      lineHeight: 1.4,
    },
    "label.sm": {
      fontFamily: "Roboto",
      fontSize: 12,
      fontWeight: 500,
      lineHeight: 1.3,
    },
    caption: {
      fontFamily: "Roboto",
      fontSize: 11,
      fontWeight: 500,
      lineHeight: 1.3,
    },
  },
  spacing: {
    xxs: 2,
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
  },
  radius: {
    sm: 4,
    md: 12,
    lg: 16,
    full: 9999,
  },
  shadow: {
    none: [],
    card: [
      {
        x: 0,
        y: 1,
        blur: 3,
        spread: 1,
        color: "#00000026",
      },
      {
        x: 0,
        y: 1,
        blur: 2,
        spread: 0,
        color: "#0000004D",
      },
    ],
    overlay: [
      {
        x: 0,
        y: 4,
        blur: 8,
        spread: 3,
        color: "#00000026",
      },
      {
        x: 0,
        y: 1,
        blur: 3,
        spread: 0,
        color: "#0000004D",
      },
    ],
  },
};

export const KIT_TOKENS = {
  ios: IOS_TOKENS,
  material: MATERIAL_TOKENS,
  desktop: DEFAULT_TOKENS,
} as const;
