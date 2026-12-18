import { z } from "zod";
import { defineEffect } from "../effect";
import { ColorRef } from "../primitives";

export const THINKING_STATES = [
  "idle",
  "thinking",
  "searching",
  "writing",
  "done",
  "error",
] as const;
export type ThinkingState = (typeof THINKING_STATES)[number];

/**
 * Thinking indicator: a small group of dots that shows what an AI (or any slow task) is doing
 * (concept §3.2). Each state arranges the dots differently; changing state moves every dot from
 * its old place to its new one, so states blend instead of cutting.
 */
export const thinkingIndicator = defineEffect({
  id: "thinking-indicator",
  name: "Thinking indicator",
  description:
    "A small group of dots for 'AI is working'. States: idle (a dim breathing ring), thinking (a turning ring with a wave), searching (a sweeping head with a trail), writing (a bouncing line), done (a check mark), error (an exclamation mark). Changing state morphs the dots.",
  kind: "standalone",
  platforms: ["web", "native"],
  states: THINKING_STATES,
  params: {
    state: z.enum(THINKING_STATES).default("thinking").describe("What the indicator shows."),
    size: z.number().int().min(12).max(256).default(32).describe("Width and height in pixels."),
    dots: z.number().int().min(5).max(12).default(8).describe("Number of dots."),
    dotSize: z.number().min(0.5).max(2).default(1).describe("Dot size multiplier."),
    speed: z.number().min(0).max(4).default(1).describe("Animation speed multiplier."),
    transition: z
      .number()
      .min(0)
      .max(2000)
      .default(450)
      .describe("Milliseconds to morph from one state to the next."),
    color: ColorRef.default("$color.primary").describe("Dot colour."),
    doneColor: ColorRef.default("$color.success").describe("Dot colour in the 'done' state."),
    errorColor: ColorRef.default("$color.danger").describe("Dot colour in the 'error' state."),
  },
});

export type ThinkingIndicatorParams = (typeof thinkingIndicator)["defaults"];

/**
 * One dot of a frame. Coordinates are in a unit box from -1 to 1 (y down), so renderers scale
 * them to any size. `tone` is how much of [color, doneColor, errorColor] the dot uses.
 */
export type ThinkingDot = {
  x: number;
  y: number;
  r: number;
  alpha: number;
  tone: [number, number, number];
};

/** A state change in progress: the state being left, and how far the morph is (0–1). */
export type ThinkingTransition = { from: ThinkingState; progress: number };

const TAU = Math.PI * 2;
const RING = 0.62;
const MAIN: [number, number, number] = [1, 0, 0];
const DONE: [number, number, number] = [0, 1, 0];
const ERROR: [number, number, number] = [0, 0, 1];

function baseRadius(dots: number, dotSize: number): number {
  "worklet";
  return 0.11 * dotSize * Math.sqrt(8 / dots);
}

function onRing(i: number, n: number, turn: number, radius: number): [number, number] {
  "worklet";
  const angle = turn * TAU + (i / n) * TAU - TAU / 4;
  return [Math.cos(angle) * radius, Math.sin(angle) * radius];
}

/** A point at distance `s` along a polyline. */
function along(points: readonly [number, number][], s: number): [number, number] {
  "worklet";
  let left = s;
  for (let k = 1; k < points.length; k++) {
    const a = points[k - 1] as [number, number];
    const b = points[k] as [number, number];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (left <= length || k === points.length - 1) {
      const t = length === 0 ? 0 : Math.min(1, left / length);
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    }
    left -= length;
  }
  return points[0] ?? [0, 0];
}

const CHECK: [number, number][] = [
  [-0.58, 0.02],
  [-0.18, 0.42],
  [0.62, -0.42],
];
const CHECK_LENGTH = Math.hypot(0.4, 0.4) + Math.hypot(0.8, 0.84);

/**
 * The dots of one state at `t` seconds (already multiplied by speed). Pure: the same inputs give
 * the same dots on web and native.
 */
export function thinkingPose(
  state: ThinkingState,
  dots: number,
  dotSize: number,
  t: number,
): ThinkingDot[] {
  "worklet";
  const n = dots;
  const b = baseRadius(n, dotSize);
  const out: ThinkingDot[] = [];
  for (let i = 0; i < n; i++) {
    if (state === "idle") {
      const breath = 0.5 - 0.5 * Math.cos((TAU * t) / 2.6);
      const [x, y] = onRing(i, n, 0, RING);
      out.push({ x, y, r: b * (0.8 + 0.2 * breath), alpha: 0.35 + 0.25 * breath, tone: MAIN });
    } else if (state === "thinking") {
      const wave = Math.sin(TAU * t * 0.9 - (i / n) * TAU * 2);
      const lift = wave * 0.5 + 0.5;
      const [x, y] = onRing(i, n, t * 0.22, RING * (1 + 0.12 * wave));
      out.push({ x, y, r: b * (0.85 + 0.25 * lift), alpha: 0.55 + 0.45 * lift, tone: MAIN });
    } else if (state === "searching") {
      const head = ((t * 1.1) % 1) * n;
      const age = ((((head - i) % n) + n) % n) / n;
      const glow = (1 - age) ** 2.4;
      const [x, y] = onRing(i, n, t * 0.15, RING);
      out.push({ x, y, r: b * (0.6 + 0.6 * glow), alpha: 0.12 + 0.88 * glow, tone: MAIN });
    } else if (state === "writing") {
      const bounce = Math.max(0, Math.sin(TAU * t * 1.3 - i * 0.55));
      out.push({
        x: -0.8 + (1.6 * i) / (n - 1),
        y: 0.12 - 0.32 * bounce,
        r: b * 0.75,
        alpha: 0.5 + 0.5 * bounce,
        tone: MAIN,
      });
    } else if (state === "done") {
      const [x, y] = along(CHECK, (CHECK_LENGTH * i) / (n - 1));
      out.push({ x, y, r: b * 1.05, alpha: 1, tone: DONE });
    } else {
      // An exclamation mark: a column of dots, a gap, then one dot.
      const pulse = 0.85 + 0.15 * Math.sin(TAU * t * 0.8);
      const y = i === n - 1 ? 0.62 : -0.66 + (0.9 * i) / Math.max(1, n - 2);
      out.push({ x: 0, y, r: b * 0.95, alpha: pulse, tone: ERROR });
    }
  }
  return out;
}

/** Ease in and out, so morphs start and end gently. */
export function easeInOutCubic(p: number): number {
  "worklet";
  const x = Math.min(1, Math.max(0, p));
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
}

function mix(a: number, b: number, p: number): number {
  "worklet";
  return a + (b - a) * p;
}

/**
 * The indicator at `timeMs`. During a state change, each dot moves from where it is in the old
 * state towards where it is in the new one (both keep animating while they blend).
 * With `reducedMotion`, poses hold still (time 0) and the caller should skip the morph.
 */
export function thinkingFrame(
  params: Pick<ThinkingIndicatorParams, "state" | "dots" | "dotSize" | "speed">,
  timeMs: number,
  transition: ThinkingTransition | null,
  reducedMotion: boolean,
): ThinkingDot[] {
  "worklet";
  const t = reducedMotion ? 0 : (timeMs / 1000) * params.speed;
  const to = thinkingPose(params.state, params.dots, params.dotSize, t);
  if (!transition || transition.progress >= 1 || transition.from === params.state) return to;
  const from = thinkingPose(transition.from, params.dots, params.dotSize, t);
  const p = easeInOutCubic(transition.progress);
  return to.map((dot, i) => {
    const old = from[i] ?? dot;
    return {
      x: mix(old.x, dot.x, p),
      y: mix(old.y, dot.y, p),
      r: mix(old.r, dot.r, p),
      alpha: mix(old.alpha, dot.alpha, p),
      tone: [
        mix(old.tone[0], dot.tone[0], p),
        mix(old.tone[1], dot.tone[1], p),
        mix(old.tone[2], dot.tone[2], p),
      ],
    };
  });
}

/** Accessible label for each state (announced by screen readers). */
export const THINKING_LABELS: Record<ThinkingState, string> = {
  idle: "Idle",
  thinking: "Thinking",
  searching: "Searching",
  writing: "Writing",
  done: "Done",
  error: "Error",
};
