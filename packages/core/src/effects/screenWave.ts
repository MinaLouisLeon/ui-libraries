import { z } from "zod";
import type { Point } from "../effect";
import { defineEffect } from "../effect";
import { ColorRef } from "../primitives";

/**
 * Screen wave (concept §3.2): a transition between two screens that starts where the user
 * pressed. A coloured wave grows from the point until it covers the area, the screens swap
 * underneath, and a hole opens from the same point to clear it, so the colour passes through
 * like a ripple. Live views can't be fed to a shader on either platform, so the screens are
 * never drawn by the effect: only one is mounted at a time, and the wave covers the swap.
 */

export const SCREEN_WAVE_ORIGINS = ["center", "top", "bottom", "start", "end"] as const;
export type ScreenWaveOrigin = (typeof SCREEN_WAVE_ORIGINS)[number];

export const SCREEN_WAVE_DIRECTIONS = ["forward", "back"] as const;
export type ScreenWaveDirection = (typeof SCREEN_WAVE_DIRECTIONS)[number];

export const SCREEN_WAVE_EASINGS = ["standard", "emphasized", "linear"] as const;
export type ScreenWaveEasing = (typeof SCREEN_WAVE_EASINGS)[number];

export const screenWave = defineEffect({
  id: "screen-wave",
  name: "Screen wave",
  description:
    "A transition between screens: a coloured wave grows from where the user pressed (or a set origin) until it covers the screen, the screens swap, and the colour clears from the same point like a ripple. 'back' plays it inward, for going back.",
  kind: "wrapper",
  platforms: ["web", "native"],
  inputs: ["point"],
  params: {
    origin: z
      .enum(SCREEN_WAVE_ORIGINS)
      .default("center")
      .describe("Where the wave starts when the app gives no point and nothing was pressed."),
    direction: z
      .enum(SCREEN_WAVE_DIRECTIONS)
      .default("forward")
      .describe("forward spreads out from the point; back closes in on it."),
    color: ColorRef.default("$color.primary").describe("Colour of the wave."),
    duration: z
      .number()
      .min(200)
      .max(2000)
      .default(700)
      .describe("Milliseconds for the whole transition (cover and clear)."),
    easing: z
      .enum(SCREEN_WAVE_EASINGS)
      .default("standard")
      .describe("How the wave speeds up and slows down."),
    wobble: z
      .number()
      .min(0)
      .max(1)
      .default(0.5)
      .describe("How wavy the edge is, 0 (a clean circle) to 1."),
  },
});

export type ScreenWaveParams = (typeof screenWave)["defaults"];

const clamp01 = (value: number) => {
  "worklet";
  return Math.min(1, Math.max(0, value));
};

/** A CSS-style cubic Bézier easing (x1, y1, x2, y2) at `t`. */
function cubicBezier(x1: number, y1: number, x2: number, y2: number, t: number): number {
  "worklet";
  const at = (a: number, b: number, s: number) =>
    ((1 - 3 * b + 3 * a) * s + (3 * b - 6 * a)) * s * s + 3 * a * s;
  const slope = (a: number, b: number, s: number) =>
    3 * (1 - 3 * b + 3 * a) * s * s + 2 * (3 * b - 6 * a) * s + 3 * a;
  let s = t;
  for (let i = 0; i < 8; i++) {
    const error = at(x1, x2, s) - t;
    const d = slope(x1, x2, s);
    if (Math.abs(error) < 1e-6 || Math.abs(d) < 1e-6) break;
    s = clamp01(s - error / d);
  }
  return at(y1, y2, s);
}

/** An easing curve at `t` (0–1). */
export function screenWaveEase(easing: ScreenWaveEasing, t: number): number {
  "worklet";
  const x = clamp01(t);
  if (easing === "linear") return x;
  if (easing === "emphasized") return cubicBezier(0.05, 0.7, 0.1, 1, x);
  return cubicBezier(0.2, 0, 0, 1, x);
}

/** The point a wave starts from: the app's point, else the setting's place in the area. */
export function screenWaveOrigin(
  origin: ScreenWaveOrigin,
  width: number,
  height: number,
  rtl: boolean,
  point?: Point,
): Point {
  "worklet";
  if (point) return point;
  if (origin === "top") return { x: width / 2, y: 0 };
  if (origin === "bottom") return { x: width / 2, y: height };
  if (origin === "start") return { x: rtl ? width : 0, y: height / 2 };
  if (origin === "end") return { x: rtl ? 0 : width, y: height / 2 };
  return { x: width / 2, y: height / 2 };
}

/** How far the wave's edge wanders at most, in pixels, at wobble 1. */
const WOBBLE_PX = 18;
const OUTLINE_POINTS = 72;
/** The share of the transition spent covering; the rest clears. The screens swap here. */
export const SCREEN_WAVE_SWAP = 0.5;

export type ScreenWaveFrame = {
  /** "none": nothing drawn; "path": fill `outer` minus `inner` (even-odd); "fill": the whole area. */
  mode: "none" | "path" | "fill";
  outer: [number, number][];
  /** The hole that clears the colour, or empty. */
  inner: [number, number][];
  opacity: number;
  /** Past the swap: the new screen shows. */
  swapped: boolean;
};

function outline(
  origin: Point,
  radius: number,
  amplitude: number,
  phase: number,
): [number, number][] {
  "worklet";
  const points: [number, number][] = [];
  // The wobble fades in from a point, so a tiny circle stays round.
  const wobble = amplitude * Math.min(1, radius / Math.max(1, amplitude * 4));
  for (let i = 0; i < OUTLINE_POINTS; i++) {
    const angle = (i / OUTLINE_POINTS) * Math.PI * 2;
    const r = Math.max(
      0,
      radius +
        wobble * (0.6 * Math.sin(angle * 5 + phase) + 0.4 * Math.sin(angle * 9 - phase * 1.7)),
    );
    points.push([origin.x + Math.cos(angle) * r, origin.y + Math.sin(angle) * r]);
  }
  return points;
}

/**
 * One frame of the transition at `progress` (0–1) for an area of `width` × `height` pixels.
 * Forward: the wave grows over the first half (to past the farthest corner), the screens swap,
 * then a hole grows from the same point. Back: the colour closes in from the edges, the screens
 * swap, then it shrinks into the point. With `reducedMotion` it fades the colour in and out.
 */
export function screenWaveFrame(
  params: Pick<ScreenWaveParams, "direction" | "easing" | "wobble">,
  width: number,
  height: number,
  origin: Point,
  progress: number,
  reducedMotion: boolean,
): ScreenWaveFrame {
  "worklet";
  const p = clamp01(progress);
  const swapped = p >= SCREEN_WAVE_SWAP;
  if (reducedMotion) {
    const opacity = swapped
      ? 1 - (p - SCREEN_WAVE_SWAP) / (1 - SCREEN_WAVE_SWAP)
      : p / SCREEN_WAVE_SWAP;
    return { mode: opacity > 0 ? "fill" : "none", outer: [], inner: [], opacity, swapped };
  }
  const amplitude = WOBBLE_PX * params.wobble;
  const farthest = Math.max(
    Math.hypot(origin.x, origin.y),
    Math.hypot(width - origin.x, origin.y),
    Math.hypot(origin.x, height - origin.y),
    Math.hypot(width - origin.x, height - origin.y),
  );
  const full = farthest + amplitude + 1;
  const first = screenWaveEase(params.easing, p / SCREEN_WAVE_SWAP);
  const second = screenWaveEase(params.easing, (p - SCREEN_WAVE_SWAP) / (1 - SCREEN_WAVE_SWAP));
  // Outer edge and hole, as shares of the full radius.
  let outer: number;
  let hole: number;
  if (params.direction === "forward") {
    outer = swapped ? 1 : first;
    hole = swapped ? second : 0;
  } else {
    hole = swapped ? 0 : 1 - first;
    outer = swapped ? 1 - second : 1;
  }
  if (outer <= 0 || hole >= 1) return { mode: "none", outer: [], inner: [], opacity: 1, swapped };
  const phase = p * 9;
  return {
    mode: "path",
    outer: outline(origin, outer * full, amplitude, phase),
    inner: hole > 0 ? outline(origin, hole * full, amplitude, phase + 2) : [],
    opacity: 1,
    swapped,
  };
}
