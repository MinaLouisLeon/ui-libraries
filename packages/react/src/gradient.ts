import type { GradientStopOut } from "@mihawksolutions/core";

/** CSS conic gradient for a list of stops starting at `angle` degrees. */
export function conicGradient(angle: number, stops: readonly GradientStopOut[]): string {
  const list = stops.map((s) => `${s.color} ${(s.position * 100).toFixed(2)}%`).join(", ");
  return `conic-gradient(from ${angle.toFixed(2)}deg, ${list})`;
}
