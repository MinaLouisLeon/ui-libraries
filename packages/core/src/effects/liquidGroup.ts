import { z } from "zod";
import { defineEffect } from "../effect";
import { ColorRef } from "../primitives";
import { SPRING_PRESETS } from "../spring";

export const LIQUID_STATES = ["closed", "open"] as const;
export type LiquidState = (typeof LIQUID_STATES)[number];
export const LIQUID_MOTIONS = ["snappy", "bouncy", "smooth"] as const;

/**
 * Liquid group: a container whose items melt together when they are close and pull apart
 * smoothly, e.g. a "+" button that splits into three actions (concept §3.2). Items spring
 * between their closed and open places. Item content (icons, text) stays crisp.
 *
 * Only the look is an effect setting. Item geometry (where each item goes, its size) belongs to
 * each `LiquidItem`, not to look files.
 */
export const liquidGroup = defineEffect({
  id: "liquid-group",
  name: "Liquid group",
  description:
    "A group whose items melt together when close and pull apart like liquid. Items spring between a closed and an open place, e.g. a button that splits into several actions.",
  kind: "group",
  platforms: ["web", "native"],
  states: LIQUID_STATES,
  params: {
    state: z.enum(LIQUID_STATES).default("closed").describe("Closed or open."),
    fill: ColorRef.default("$color.primary").describe("Colour of the liquid."),
    blur: z
      .number()
      .min(2)
      .max(24)
      .default(10)
      .describe("How far apart items still melt together, in pixels."),
    motion: z
      .enum(LIQUID_MOTIONS)
      .default("bouncy")
      .describe("Spring feel: snappy, bouncy (overshoots) or smooth."),
    stagger: z
      .number()
      .min(0)
      .max(200)
      .default(45)
      .describe("Milliseconds between one item starting to move and the next."),
    speed: z.number().min(0.25).max(3).default(1).describe("Motion speed multiplier."),
  },
});

export type LiquidGroupParams = (typeof liquidGroup)["defaults"];

/** Spring preset for a motion setting. */
export function liquidSpring(motion: LiquidGroupParams["motion"]) {
  "worklet";
  return SPRING_PRESETS[motion];
}

/**
 * Geometry of one item, in px (web) or dp (native), relative to the group's centre.
 * Both platforms' `LiquidItem` accept exactly these props (checked by parity tests).
 */
export type LiquidItemGeometry = {
  /** Centre when open. */
  x: number;
  y: number;
  /** Centre when closed. Default: the group's centre. */
  closedX?: number;
  closedY?: number;
  width: number;
  height: number;
  /** Corner radius. Default: fully round. */
  radius?: number;
  /**
   * Size when closed, as a fraction of the open size. Default 0.55 (the item pinches off), or 1
   * for an item that doesn't move.
   */
  closedScale?: number;
};

export type LiquidItemFrame = {
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
  /** Opacity of the item's content: hidden while it is tucked in. */
  contentOpacity: number;
};

/** Where an item is at `progress` (0 closed, 1 open; overshoots with bouncy springs). */
export function liquidItemFrame(item: LiquidItemGeometry, progress: number): LiquidItemFrame {
  "worklet";
  const cx = item.closedX ?? 0;
  const cy = item.closedY ?? 0;
  // An item that stays in place (the main button) keeps its size and content when closed.
  const moves = item.x !== cx || item.y !== cy;
  const closedScale = item.closedScale ?? (moves ? 0.55 : 1);
  const scale = closedScale + (1 - closedScale) * Math.min(1, Math.max(0, progress));
  const width = item.width * scale;
  const height = item.height * scale;
  const round = Math.min(item.width, item.height) / 2;
  return {
    x: cx + (item.x - cx) * progress,
    y: cy + (item.y - cy) * progress,
    width,
    height,
    radius: Math.min(item.radius ?? round, round) * scale,
    contentOpacity: moves ? Math.min(1, Math.max(0, (progress - 0.35) / 0.55)) : 1,
  };
}

/** Stagger delay for item `index` of `count`: opening goes first to last, closing last to first. */
export function liquidDelay(
  index: number,
  count: number,
  opening: boolean,
  stagger: number,
): number {
  "worklet";
  return (opening ? index : count - 1 - index) * stagger;
}

/**
 * The merge filter: blur, then an alpha matrix that turns the blurred edge into a sharp one.
 * Alpha becomes K·a − O, with the edge at 50% alpha (O = K/2 − 0.5). The same numbers are used by
 * the SVG feColorMatrix (web) and Skia's ColorMatrix (native); both take the offset in 0–1 units.
 */
export const LIQUID_SHARPNESS = 20;
// prettier-ignore
export const LIQUID_ALPHA_MATRIX: readonly number[] = [
  1, 0, 0, 0, 0,
  0, 1, 0, 0, 0,
  0, 0, 1, 0, 0,
  0, 0, 0, LIQUID_SHARPNESS, -(LIQUID_SHARPNESS / 2 - 0.5),
];

/**
 * Blur radius actually used, in px/dp: at most a third of the smallest item, so small items don't fall below the
 * threshold and vanish.
 */
export function liquidBlur(blur: number, items: readonly LiquidItemGeometry[]): number {
  let smallest = Infinity;
  for (const item of items) smallest = Math.min(smallest, item.width, item.height);
  return Number.isFinite(smallest) ? Math.min(blur, smallest / 3) : blur;
}

/** Gaussian sigma for a blur radius. SVG stdDeviation and Skia's Blur both take sigma. */
export function liquidSigma(blur: number): number {
  return blur / 2;
}
