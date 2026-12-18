/**
 * Damped springs in closed form: the state at any time is computed directly (no step-by-step
 * integration), so a given `time` always gives the same frame and pausing is exact.
 * Pure; the "worklet" functions also run on the React Native UI thread.
 */

export type SpringPreset = { stiffness: number; damping: number };
export type SpringState = { value: number; velocity: number };

/** Named presets (mass 1). bouncy overshoots, snappy barely, smooth not at all. */
export const SPRING_PRESETS = {
  snappy: { stiffness: 420, damping: 34 },
  bouncy: { stiffness: 260, damping: 16 },
  smooth: { stiffness: 170, damping: 28 },
} as const satisfies Record<string, SpringPreset>;

/**
 * A spring going from `from` to `to`, starting with `velocity` (units per second), after
 * `elapsedMs`. Handles under-, critically and over-damped springs.
 */
export function springAt(
  from: number,
  to: number,
  velocity: number,
  elapsedMs: number,
  preset: SpringPreset,
): SpringState {
  "worklet";
  const t = Math.max(0, elapsedMs) / 1000;
  const x0 = from - to;
  const omega = Math.sqrt(preset.stiffness);
  const zeta = preset.damping / (2 * omega);

  if (Math.abs(zeta - 1) < 1e-6) {
    const b = velocity + omega * x0;
    const e = Math.exp(-omega * t);
    return { value: to + (x0 + b * t) * e, velocity: e * (b - omega * (x0 + b * t)) };
  }
  if (zeta < 1) {
    const a = zeta * omega;
    const wd = omega * Math.sqrt(1 - zeta * zeta);
    const b = (velocity + a * x0) / wd;
    const e = Math.exp(-a * t);
    const cos = Math.cos(wd * t);
    const sin = Math.sin(wd * t);
    return {
      value: to + e * (x0 * cos + b * sin),
      velocity: e * ((-a * x0 + b * wd) * cos + (-a * b - x0 * wd) * sin),
    };
  }
  const root = Math.sqrt(zeta * zeta - 1);
  const r1 = -omega * (zeta - root);
  const r2 = -omega * (zeta + root);
  const c2 = (velocity - r1 * x0) / (r2 - r1);
  const c1 = x0 - c2;
  const e1 = Math.exp(r1 * t);
  const e2 = Math.exp(r2 * t);
  return { value: to + c1 * e1 + c2 * e2, velocity: r1 * c1 * e1 + r2 * c2 * e2 };
}

/**
 * One leg of a motion: from the state at `start` towards `to`. Before `start` (a stagger delay),
 * the `previous` leg is still playing, so a delayed item keeps moving smoothly until its turn.
 */
export type SpringSegment = {
  start: number;
  from: number;
  velocity: number;
  to: number;
  previous: SpringSegment | null;
};

/** A segment that is already at rest at `value`. */
export function restingSegment(value: number): SpringSegment {
  "worklet";
  return { start: 0, from: value, velocity: 0, to: value, previous: null };
}

/** The state of a chain of segments at `timeMs`. `speed` scales time (2 = twice as fast). */
export function segmentAt(
  segment: SpringSegment,
  timeMs: number,
  preset: SpringPreset,
  speed: number,
): SpringState {
  "worklet";
  let current = segment;
  while (current.previous && timeMs < current.start) current = current.previous;
  const state = springAt(
    current.from,
    current.to,
    current.velocity,
    (timeMs - current.start) * speed,
    preset,
  );
  return { value: state.value, velocity: state.velocity };
}

/**
 * Sends a chain towards `to`, starting at `nowMs + delayMs` from wherever it is then (position
 * and velocity carry over, so interrupting a motion never jumps).
 */
export function retarget(
  segment: SpringSegment,
  nowMs: number,
  delayMs: number,
  to: number,
  preset: SpringPreset,
  speed: number,
): SpringSegment {
  "worklet";
  const start = nowMs + Math.max(0, delayMs);
  const at = segmentAt(segment, start, preset, speed);
  // Legs that started before now are never needed for times before their own start again.
  const kept = segment.start <= nowMs ? { ...segment, previous: null } : segment;
  return { start, from: at.value, velocity: at.velocity, to, previous: kept };
}

/** True when the chain has arrived and stopped (within a small tolerance) by `timeMs`. */
export function segmentSettled(
  segment: SpringSegment,
  timeMs: number,
  preset: SpringPreset,
  speed: number,
): boolean {
  "worklet";
  if (timeMs < segment.start) return false;
  const state = segmentAt(segment, timeMs, preset, speed);
  return Math.abs(state.value - segment.to) < 0.001 && Math.abs(state.velocity) < 0.01;
}
