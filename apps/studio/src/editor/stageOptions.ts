import type { ColorMode } from "@mihawksolutions/core";

export const BACKGROUNDS = ["plain", "grid", "busy"] as const;
export const WIDTHS = { fill: undefined, tablet: 768, phone: 390 } as const;
export const PLACEMENTS = ["alone", "card", "form"] as const;

export type StageOptions = {
  mode: ColorMode;
  background: (typeof BACKGROUNDS)[number];
  width: keyof typeof WIDTHS;
  rtl: boolean;
  placement: (typeof PLACEMENTS)[number];
};

export const DEFAULT_STAGE: StageOptions = {
  mode: "light",
  background: "plain",
  width: "fill",
  rtl: false,
  placement: "alone",
};
