import { z } from "zod";
import { defineEffect } from "../effect";
import { ColorRef, Radius } from "../primitives";

/**
 * Reveal loader (concept §3.2): a placeholder over anything that is still loading (an image, a
 * card), which moves while it waits and then resolves into the content. The area is split into
 * cells; each cell has a threshold from 0 to 1 and stays covered until the reveal passes it.
 * The patterns differ only in how the thresholds are laid out, so both platforms draw the same
 * cells from the same numbers.
 */

export const REVEAL_STATES = ["loading", "revealed"] as const;
export type RevealState = (typeof REVEAL_STATES)[number];

export const REVEAL_PATTERNS = ["pixels", "noise", "sweep"] as const;
export type RevealPattern = (typeof REVEAL_PATTERNS)[number];

export const REVEAL_DIRECTIONS = ["right", "left", "down", "up"] as const;
export type RevealDirection = (typeof REVEAL_DIRECTIONS)[number];

export const revealLoader = defineEffect({
  id: "reveal-loader",
  name: "Reveal loader",
  description:
    "A placeholder over content that is still loading (an image, a card). While loading it moves gently; when the app sets 'revealed' it resolves into the content. Patterns: pixels (blocks that twinkle, then drop away in random order), noise (soft clouds that drift, then dissolve), sweep (a shimmer that passes, then a wipe).",
  kind: "wrapper",
  platforms: ["web", "native"],
  states: REVEAL_STATES,
  params: {
    state: z
      .enum(REVEAL_STATES)
      .default("loading")
      .describe("loading covers the content; revealed plays the reveal and uncovers it."),
    pattern: z.enum(REVEAL_PATTERNS).default("pixels").describe("How it waits and reveals."),
    cell: z
      .number()
      .int()
      .min(4)
      .max(48)
      .default(12)
      .describe("Block size in pixels (pixels); noise and sweep use a third of it as their grain."),
    direction: z
      .enum(REVEAL_DIRECTIONS)
      .default("right")
      .describe("Which way the sweep's shimmer and wipe move."),
    color: ColorRef.default("$color.surfaceVariant").describe("Colour of the placeholder."),
    highlight: ColorRef.default("$color.border").describe("Colour of the moving highlight."),
    speed: z.number().min(0).max(4).default(1).describe("Speed of the loading animation."),
    duration: z.number().min(100).max(3000).default(700).describe("Milliseconds the reveal takes."),
    radius: Radius.default("$radius.md").describe(
      "Corner radius; match the wrapped element's own radius.",
    ),
  },
});

export type RevealLoaderParams = (typeof revealLoader)["defaults"];

/** The cells of one frame, row by row: `cover` (0–1, how covered) and `glow` (0–1, highlight). */
export type RevealFrame = {
  cell: number;
  cols: number;
  rows: number;
  cover: number[];
  glow: number[];
};

const TAU = Math.PI * 2;

const clamp01 = (value: number) => {
  "worklet";
  return Math.min(1, Math.max(0, value));
};

const smooth = (value: number) => {
  "worklet";
  const x = clamp01(value);
  return x * x * (3 - 2 * x);
};

/** A fixed pseudo-random number in [0, 1) for a cell (and a salt), the same everywhere. */
export function revealHash(col: number, row: number, salt = 0): number {
  "worklet";
  let h = Math.imul(col | 0, 374761393) + Math.imul(row | 0, 668265263) + Math.imul(salt, 69069);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Smooth value noise in [0, 1) at a point (one lattice step per unit). */
function valueNoise(x: number, y: number, salt: number): number {
  "worklet";
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = smooth(x - x0);
  const fy = smooth(y - y0);
  const a = revealHash(x0, y0, salt);
  const b = revealHash(x0 + 1, y0, salt);
  const c = revealHash(x0, y0 + 1, salt);
  const d = revealHash(x0 + 1, y0 + 1, salt);
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}

/** At most about this many cells: larger areas get larger cells, so a frame stays cheap. */
export const REVEAL_MAX_CELLS = 2400;

/**
 * Size of a cell in pixels for an area: the block for pixels, a finer grain for noise and
 * sweep, grown on large areas so there are never many more than `REVEAL_MAX_CELLS`.
 */
export function revealCellSize(
  params: Pick<RevealLoaderParams, "pattern" | "cell">,
  width: number,
  height: number,
): number {
  "worklet";
  const wanted =
    params.pattern === "pixels" ? params.cell : Math.max(2, Math.round(params.cell / 3));
  const least = Math.ceil(Math.sqrt((Math.max(0, width) * Math.max(0, height)) / REVEAL_MAX_CELLS));
  return Math.max(wanted, least);
}

/** Position along the sweep's direction, 0 at its start and 1 at its end. */
function along(direction: RevealDirection, u: number, v: number): number {
  "worklet";
  if (direction === "left") return 1 - u;
  if (direction === "down") return v;
  if (direction === "up") return 1 - v;
  return u;
}

/** How soft the edge between covered and uncovered is, as a share of the reveal. */
const SOFT: Record<RevealPattern, number> = { pixels: 0.06, noise: 0.1, sweep: 0.08 };

/**
 * The reveal's progress (0–1, eased) for a state and the time since the reveal began. Loading
 * is always 0; revealed runs from 0 to 1 over `duration`.
 */
export function revealProgress(
  state: RevealState,
  sinceRevealMs: number,
  durationMs: number,
): number {
  "worklet";
  if (state === "loading") return 0;
  return smooth(sinceRevealMs / Math.max(1, durationMs));
}

/**
 * One frame for an area of `width` × `height` pixels. `timeMs` drives the loading animation,
 * `progress` the reveal (from `revealProgress`). With `reducedMotion` nothing moves while
 * loading and the reveal is a plain fade.
 */
export function revealFrame(
  params: Pick<RevealLoaderParams, "pattern" | "cell" | "direction" | "speed">,
  width: number,
  height: number,
  timeMs: number,
  progress: number,
  reducedMotion: boolean,
): RevealFrame {
  "worklet";
  const cell = revealCellSize(params, width, height);
  const cols = Math.max(1, Math.ceil(width / cell));
  const rows = Math.max(1, Math.ceil(height / cell));
  const cover: number[] = [];
  const glow: number[] = [];
  const soft = SOFT[params.pattern];
  const t = (timeMs / 1000) * params.speed;
  const shown = clamp01(progress);
  // The shimmer band of the sweep: crosses the area, then rests a moment before the next pass.
  const band = ((t * 0.55) % 1.6) - 0.3;

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (reducedMotion) {
        cover.push(1 - shown);
        glow.push(0);
        continue;
      }
      const x = (col + 0.5) * cell;
      const y = (row + 0.5) * cell;
      const u = x / Math.max(1, width);
      const v = y / Math.max(1, height);

      let threshold: number;
      let light: number;
      if (params.pattern === "pixels") {
        threshold = revealHash(col, row, 1);
        light = Math.pow(Math.max(0, Math.sin(t * 2.4 + revealHash(col, row, 2) * TAU)), 6);
      } else if (params.pattern === "noise") {
        threshold = clamp01((valueNoise(x / 48, y / 48, 3) - 0.15) / 0.7);
        const drift = valueNoise(x / 40 + t * 0.6, y / 40 - t * 0.4, 4);
        light = smooth((drift - 0.45) / 0.4);
      } else {
        const p = along(params.direction, u, v);
        threshold = clamp01(p * 0.92 + revealHash(col, row, 5) * 0.08);
        light = Math.pow(Math.max(0, 1 - Math.abs(p - band) / 0.16), 2);
      }
      // Thresholds sit inside [soft, 1 − soft], so progress 0 covers every cell and 1 none.
      const edge = soft + (1 - 2 * soft) * threshold;
      cover.push(smooth((edge - shown) / soft));
      glow.push(light);
    }
  }
  return { cell, cols, rows, cover, glow };
}
