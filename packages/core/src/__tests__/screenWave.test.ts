import { describe, expect, it } from "vitest";
import type { ScreenWaveFrame } from "../index";
import {
  builtInEffects,
  SCREEN_WAVE_EASINGS,
  screenWave,
  screenWaveEase,
  screenWaveFrame,
  screenWaveOrigin,
} from "../index";

const W = 360;
const H = 640;
const settings = (direction: "forward" | "back" = "forward") => ({
  ...screenWave.defaults,
  direction,
});

/** Even-odd point-in-polygon. */
function inside(polygon: [number, number][], x: number, y: number): boolean {
  let hit = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i] ?? [0, 0];
    const [xj, yj] = polygon[j] ?? [0, 0];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/** Whether the wave covers a point of the area. */
function covers(frame: ScreenWaveFrame, x: number, y: number): boolean {
  if (frame.mode === "none") return false;
  if (frame.mode === "fill") return frame.opacity > 0;
  return inside(frame.outer, x, y) && !(frame.inner.length > 0 && inside(frame.inner, x, y));
}

/** Share of a grid of sample points the wave covers. */
function coverage(frame: ScreenWaveFrame): number {
  let hits = 0;
  let total = 0;
  for (let x = 0; x <= W; x += 20) {
    for (let y = 0; y <= H; y += 20) {
      total++;
      if (covers(frame, x, y)) hits++;
    }
  }
  return hits / total;
}

const ORIGINS = [
  { x: 0, y: 0 },
  { x: W, y: 0 },
  { x: 0, y: H },
  { x: W, y: H },
  { x: W / 2, y: H / 2 },
  { x: 40, y: 600 },
];

describe("screenWave definition", () => {
  it("is a built-in wrapper with a point input, off components", () => {
    expect(builtInEffects).toContain(screenWave);
    expect(screenWave.kind).toBe("wrapper");
    expect(screenWave.inputs).toEqual(["point"]);
    expect(screenWave.onComponents).toBe(false);
  });
});

describe("screenWaveEase", () => {
  it("runs from 0 to 1 and keeps rising", () => {
    for (const easing of SCREEN_WAVE_EASINGS) {
      expect(screenWaveEase(easing, 0), easing).toBeCloseTo(0, 5);
      expect(screenWaveEase(easing, 1), easing).toBeCloseTo(1, 5);
      let last = 0;
      for (let t = 0.05; t <= 1; t += 0.05) {
        const value = screenWaveEase(easing, t);
        expect(value, easing).toBeGreaterThanOrEqual(last - 1e-9);
        last = value;
      }
    }
    expect(screenWaveEase("standard", 0.3)).toBeGreaterThan(0.3);
  });
});

describe("screenWaveOrigin", () => {
  it("uses the app's point, else the setting (start and end follow the text direction)", () => {
    expect(screenWaveOrigin("center", W, H, false, { x: 5, y: 6 })).toEqual({ x: 5, y: 6 });
    expect(screenWaveOrigin("center", W, H, false)).toEqual({ x: W / 2, y: H / 2 });
    expect(screenWaveOrigin("bottom", W, H, false)).toEqual({ x: W / 2, y: H });
    expect(screenWaveOrigin("start", W, H, false)).toEqual({ x: 0, y: H / 2 });
    expect(screenWaveOrigin("start", W, H, true)).toEqual({ x: W, y: H / 2 });
  });
});

describe("screenWaveFrame", () => {
  it("forward: clear at the start, covers everything at the swap, clear at the end", () => {
    for (const origin of ORIGINS) {
      const at = (p: number) => screenWaveFrame(settings(), W, H, origin, p, false);
      expect(at(0).mode).toBe("none");
      expect(coverage(at(0.5)), JSON.stringify(origin)).toBe(1);
      expect(at(0.5).swapped).toBe(true);
      expect(at(0.49).swapped).toBe(false);
      expect(at(1).mode).toBe("none");
    }
  });

  it("forward grows from the point and clears from it", () => {
    const origin = { x: 40, y: 600 };
    const at = (p: number) => screenWaveFrame(settings(), W, H, origin, p, false);
    expect(covers(at(0.2), 40, 600)).toBe(true);
    expect(covers(at(0.2), W, 0)).toBe(false);
    expect(coverage(at(0.15))).toBeLessThan(coverage(at(0.35)));
    expect(covers(at(0.7), 40, 600)).toBe(false);
    expect(covers(at(0.7), W, 0)).toBe(true);
  });

  it("back closes in on the point, then shrinks into it", () => {
    for (const origin of ORIGINS) {
      expect(coverage(screenWaveFrame(settings("back"), W, H, origin, 0.5, false))).toBe(1);
    }
    const origin = { x: 40, y: 600 };
    const at = (p: number) => screenWaveFrame(settings("back"), W, H, origin, p, false);
    expect(at(0).mode).toBe("none");
    // First the far edges, then the point.
    expect(covers(at(0.2), W, 0)).toBe(true);
    expect(covers(at(0.2), 40, 600)).toBe(false);
    // Then it shrinks towards the point.
    expect(covers(at(0.8), 40, 600)).toBe(true);
    expect(covers(at(0.8), W, 0)).toBe(false);
    expect(at(1).mode).toBe("none");
  });

  it("with no wobble the edge is a circle", () => {
    const origin = { x: W / 2, y: H / 2 };
    const frame = screenWaveFrame({ ...settings(), wobble: 0 }, W, H, origin, 0.25, false);
    const radii = frame.outer.map(([x, y]) => Math.hypot(x - origin.x, y - origin.y));
    expect(Math.max(...radii) - Math.min(...radii)).toBeLessThan(1e-6);
  });

  it("with reduced motion fades the colour in, then out, over the whole area", () => {
    const at = (p: number) =>
      screenWaveFrame(settings(), W, H, ORIGINS[0] ?? { x: 0, y: 0 }, p, true);
    expect(at(0).mode).toBe("none");
    expect(at(0.25)).toMatchObject({ mode: "fill", opacity: 0.5, swapped: false });
    expect(at(0.5)).toMatchObject({ mode: "fill", opacity: 1, swapped: true });
    expect(at(0.75).opacity).toBeCloseTo(0.5, 5);
    expect(at(1).mode).toBe("none");
  });
});
