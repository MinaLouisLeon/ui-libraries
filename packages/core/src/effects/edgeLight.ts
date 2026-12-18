import { z } from "zod";
import { withAlpha } from "../color";
import { defineEffect } from "../effect";
import { ColorOrGradient, Radius } from "../primitives";
import type { ResolvedStops } from "../tokens";

/**
 * Edge light: a light along the edge of any element (concept §3.2).
 * - travel: a lit arc with a fading tail goes round the edge
 * - breathe: the whole edge slowly brightens and dims
 * - focus: the whole edge lights up while the element is hovered / focused / pressed
 */
export const edgeLight = defineEffect({
  id: "edge-light",
  name: "Edge light",
  description:
    "A light along the edge of any element. 'travel' sends a lit arc round the edge, 'breathe' slowly brightens and dims the whole edge, 'focus' lights the edge while the element is engaged.",
  kind: "wrapper",
  onComponents: true,
  platforms: ["web", "native"],
  params: {
    mode: z.enum(["travel", "breathe", "focus"]).default("travel").describe("How the light moves."),
    color: ColorOrGradient.default("$color.primary").describe(
      "Colour of the light. A gradient spreads its stops along the lit part.",
    ),
    width: z.number().min(0.5).max(8).default(1.5).describe("Thickness of the edge in pixels."),
    glow: z
      .number()
      .min(0)
      .max(24)
      .default(8)
      .describe("Blur of the soft glow around the edge, in pixels. 0 for no glow."),
    length: z
      .number()
      .min(0.05)
      .max(1)
      .default(0.35)
      .describe("travel: how much of the edge is lit, from 0.05 to 1 (the whole edge)."),
    speed: z
      .number()
      .min(0)
      .max(4)
      .default(1)
      .describe("1 = one lap (travel) or one breath (breathe) every 3 seconds."),
    intensity: z.number().min(0).max(1).default(0.85).describe("Brightness, from 0 to 1."),
    radius: Radius.default("$radius.md").describe(
      "Corner radius; match the wrapped element's own radius.",
    ),
    trigger: z
      .enum(["always", "hover", "focus", "press"])
      .default("always")
      .describe("When the light shows. Anything but 'always' fades it in while engaged."),
  },
});

export type EdgeLightParams = (typeof edgeLight)["defaults"];

/** Seconds for one lap or one breath at speed 1. */
export const EDGE_LIGHT_PERIOD_S = 3;
/** Milliseconds for the light to fade in or out when the trigger engages or releases. */
export const EDGE_LIGHT_ENGAGE_MS = 220;

export type EdgeLightFrame = {
  /** Where the lit arc starts, in degrees clockwise from the top. */
  angle: number;
  /** Lit part of the edge, 0–1. */
  arc: number;
  /** Overall opacity, 0–1. */
  opacity: number;
};

/**
 * The Edge light at `timeMs`. Pure, so web and native show the same frame for the same time.
 * `engaged` (0–1) is how far the trigger has faded in; 1 for trigger "always".
 * With `reducedMotion`, nothing moves: the whole edge shows at a steady, softer brightness.
 */
export function edgeLightFrame(
  params: Pick<EdgeLightParams, "mode" | "length" | "speed" | "intensity">,
  timeMs: number,
  engaged: number,
  reducedMotion: boolean,
): EdgeLightFrame {
  "worklet";
  const cycles = ((timeMs / 1000) * params.speed) / EDGE_LIGHT_PERIOD_S;
  const phase = cycles - Math.floor(cycles);
  const on = Math.min(1, Math.max(0, engaged)) * params.intensity;

  if (reducedMotion) return { angle: 0, arc: 1, opacity: on * 0.7 };
  if (params.mode === "travel") return { angle: phase * 360, arc: params.length, opacity: on };
  if (params.mode === "breathe") {
    const breath = 0.5 - 0.5 * Math.cos(phase * 2 * Math.PI);
    return { angle: 0, arc: 1, opacity: on * (0.3 + 0.7 * breath) };
  }
  return { angle: 0, arc: 1, opacity: on };
}

export type GradientStopOut = { color: string; position: number };

/**
 * Stops of the sweep (conic) gradient that draws a frame, starting at the frame's angle.
 * A partial arc fades from transparent (tail) to full (head), then stays dark to the end.
 * Opacity is applied separately (as layer opacity), not baked into these colours.
 */
export function edgeLightStops(frame: EdgeLightFrame, stops: ResolvedStops): GradientStopOut[] {
  "worklet";
  const first = stops[0]?.color ?? "transparent";
  if (frame.arc >= 1) {
    if (stops.length <= 1) {
      return [
        { color: first, position: 0 },
        { color: first, position: 1 },
      ];
    }
    return stops.map((stop) => ({ color: stop.color, position: stop.position }));
  }

  const out: GradientStopOut[] = [{ color: withAlpha(first, 0), position: 0 }];
  const colors = stops.length > 0 ? stops : [{ color: first, position: 0 }];
  const count = Math.max(colors.length, 2);
  let head = first;
  for (let i = 1; i < count; i++) {
    head = (colors[Math.min(i, colors.length - 1)] ?? colors[0])?.color ?? first;
    const t = i / (count - 1);
    // Ease the tail in so the arc looks like light, not a hard-edged bar.
    out.push({ color: withAlpha(head, t * t), position: frame.arc * t });
  }
  // After the head the edge is dark. Fade the raw head colour, not an already-faded "rgba()".
  out.push({ color: withAlpha(head, 0), position: Math.min(1, frame.arc + 0.02) });
  out.push({ color: withAlpha(first, 0), position: 1 });
  return out;
}
