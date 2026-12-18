import { describe, expect, it } from "vitest";
import {
  LIQUID_ALPHA_MATRIX,
  SPRING_PRESETS,
  builtInEffects,
  createRegistry,
  liquidBlur,
  liquidDelay,
  liquidGroup,
  liquidItemFrame,
  liquidSigma,
  restingSegment,
  retarget,
  segmentAt,
  segmentSettled,
  springAt,
  validateLook,
} from "../index";

const presets = Object.entries(SPRING_PRESETS);

describe("springAt", () => {
  it.each(presets)("%s: starts at `from` with the given velocity", (_, preset) => {
    const s = springAt(0, 1, 3, 0, preset);
    expect(s.value).toBeCloseTo(0);
    expect(s.velocity).toBeCloseTo(3);
  });

  it.each(presets)("%s: arrives and stops", (_, preset) => {
    const s = springAt(0, 1, 0, 3000, preset);
    expect(s.value).toBeCloseTo(1, 3);
    expect(s.velocity).toBeCloseTo(0, 2);
  });

  it("bouncy overshoots, smooth doesn't", () => {
    const peak = (preset: (typeof SPRING_PRESETS)[keyof typeof SPRING_PRESETS]) => {
      let max = 0;
      for (let t = 0; t < 2000; t += 5) max = Math.max(max, springAt(0, 1, 0, t, preset).value);
      return max;
    };
    expect(peak(SPRING_PRESETS.bouncy)).toBeGreaterThan(1.05);
    expect(peak(SPRING_PRESETS.smooth)).toBeLessThanOrEqual(1.0001);
  });

  it("handles a critically damped spring", () => {
    const critical = { stiffness: 100, damping: 20 };
    expect(springAt(0, 1, 0, 0, critical).value).toBeCloseTo(0);
    expect(springAt(0, 1, 0, 3000, critical).value).toBeCloseTo(1, 3);
  });

  it("velocity is the slope of the value", () => {
    const preset = SPRING_PRESETS.bouncy;
    for (const t of [30, 120, 400]) {
      const a = springAt(0, 1, 0, t, preset).value;
      const b = springAt(0, 1, 0, t + 1, preset).value;
      expect(springAt(0, 1, 0, t + 0.5, preset).velocity).toBeCloseTo((b - a) * 1000, 1);
    }
  });
});

describe("spring segments", () => {
  const preset = SPRING_PRESETS.bouncy;

  it("a resting segment stays put", () => {
    expect(segmentAt(restingSegment(1), 5000, preset, 1)).toEqual({ value: 1, velocity: 0 });
    expect(segmentSettled(restingSegment(1), 0, preset, 1)).toBe(true);
  });

  it("is the same state for the same time", () => {
    const leg = retarget(restingSegment(0), 0, 0, 1, preset, 1);
    expect(segmentAt(leg, 137, preset, 1)).toEqual(segmentAt(leg, 137, preset, 1));
  });

  it("interrupting keeps position and velocity continuous", () => {
    const opening = retarget(restingSegment(0), 0, 0, 1, preset, 1);
    const before = segmentAt(opening, 150, preset, 1);
    const closing = retarget(opening, 150, 0, 0, preset, 1);
    const after = segmentAt(closing, 150, preset, 1);
    expect(after.value).toBeCloseTo(before.value, 10);
    expect(after.velocity).toBeCloseTo(before.velocity, 10);
    expect(segmentAt(closing, 3000, preset, 1).value).toBeCloseTo(0, 3);
  });

  it("a delayed leg keeps playing the previous one until its start", () => {
    const opening = retarget(restingSegment(0), 0, 0, 1, preset, 1);
    const closing = retarget(opening, 100, 200, 0, preset, 1);
    // Between the call (100 ms) and the delayed start (300 ms), the item is still opening.
    expect(segmentAt(closing, 250, preset, 1)).toEqual(segmentAt(opening, 250, preset, 1));
    expect(segmentSettled(closing, 250, preset, 1)).toBe(false);
  });

  it("speed 2 gets there in half the time", () => {
    const leg = retarget(restingSegment(0), 0, 0, 1, preset, 2);
    const slow = retarget(restingSegment(0), 0, 0, 1, preset, 1);
    expect(segmentAt(leg, 100, preset, 2).value).toBeCloseTo(segmentAt(slow, 200, preset, 1).value);
  });
});

describe("liquid group", () => {
  const item = { x: 0, y: -80, width: 48, height: 48 };

  it("has closed and open states and a default for every setting", () => {
    expect(liquidGroup.states).toEqual(["closed", "open"]);
    expect(liquidGroup.defaults).toMatchObject({ state: "closed", motion: "bouncy" });
  });

  it("items pinch off at the centre when closed and reach their place when open", () => {
    const closed = liquidItemFrame(item, 0);
    expect(closed).toMatchObject({ x: 0, y: 0, contentOpacity: 0 });
    expect(closed.width).toBeCloseTo(48 * 0.55);
    const open = liquidItemFrame(item, 1);
    expect(open).toMatchObject({
      x: 0,
      y: -80,
      width: 48,
      height: 48,
      radius: 24,
      contentOpacity: 1,
    });
  });

  it("an item that doesn't move (the main button) keeps its size and content when closed", () => {
    const main = { x: 0, y: 0, width: 64, height: 64 };
    expect(liquidItemFrame(main, 0)).toMatchObject({ width: 64, contentOpacity: 1 });
  });

  it("overshoot moves the item past its place without growing it", () => {
    const frame = liquidItemFrame(item, 1.1);
    expect(frame.y).toBeCloseTo(-88);
    expect(frame.width).toBe(48);
  });

  it("staggers opening first to last and closing last to first", () => {
    expect([0, 1, 2].map((i) => liquidDelay(i, 3, true, 40))).toEqual([0, 40, 80]);
    expect([0, 1, 2].map((i) => liquidDelay(i, 3, false, 40))).toEqual([80, 40, 0]);
  });

  it("limits the blur to a third of the smallest item", () => {
    expect(liquidBlur(24, [item, { ...item, width: 30, height: 30 }])).toBe(10);
    expect(liquidBlur(6, [item])).toBe(6);
  });

  it("puts the merged edge at 50% alpha", () => {
    const k = LIQUID_ALPHA_MATRIX[18] ?? 0;
    const o = LIQUID_ALPHA_MATRIX[19] ?? 0;
    expect(k * 0.5 + o).toBeCloseTo(0.5);
  });

  it("is registered; geometry isn't a setting", () => {
    expect(Object.keys(liquidGroup.params.shape)).not.toContain("x");
    const result = validateLook(
      {
        lookVersion: 2,
        name: "t",
        components: { "liquid-group": { presets: { calm: { params: { motion: "smooth" } } } } },
      },
      createRegistry(builtInEffects),
    );
    expect(result.ok).toBe(true);
  });
});

// The native version draws items into a Skia layer whose paint has a blur image filter and the
// alpha matrix as a colour filter. This draws the same thing with CanvasKit (the Skia that React
// Native Skia ships for web) and checks it melts and keeps edges where the web version does.
describe("liquid group in Skia (CanvasKit)", () => {
  it("melts close items, keeps apart items apart, keeps a lone item's size", async () => {
    const { default: CanvasKitInit } = await import("canvaskit-wasm");
    const CanvasKit = await CanvasKitInit();
    const row = (gap: number) => {
      const surface = CanvasKit.MakeSurface(200, 80);
      if (!surface) throw new Error("CanvasKit surface");
      const canvas = surface.getCanvas();
      canvas.clear(CanvasKit.WHITE);
      const layer = new CanvasKit.Paint();
      layer.setImageFilter(
        CanvasKit.ImageFilter.MakeBlur(
          liquidSigma(12),
          liquidSigma(12),
          CanvasKit.TileMode.Decal,
          null,
        ),
      );
      layer.setColorFilter(CanvasKit.ColorFilter.MakeMatrix([...LIQUID_ALPHA_MATRIX]));
      canvas.saveLayer(layer);
      const fill = new CanvasKit.Paint();
      fill.setColor(CanvasKit.Color(37, 99, 235, 1));
      fill.setAntiAlias(true);
      canvas.drawCircle(100 - 24 - gap / 2, 40, 24, fill);
      canvas.drawCircle(100 + 24 + gap / 2, 40, 24, fill);
      canvas.restore();
      const pixels = surface.makeImageSnapshot().readPixels(0, 40, {
        width: 200,
        height: 1,
        colorType: CanvasKit.ColorType.RGBA_8888,
        alphaType: CanvasKit.AlphaType.Unpremul,
        colorSpace: CanvasKit.ColorSpace.SRGB,
      });
      const data = Array.from(pixels ?? []);
      layer.delete();
      fill.delete();
      surface.delete();
      return Array.from(
        { length: 200 },
        (_, x) => (data[x * 4 + 2] ?? 0) > 200 && (data[x * 4] ?? 255) < 120,
      );
    };

    expect(row(6)[100]).toBe(true);
    const apart = row(40);
    expect(apart[100]).toBe(false);
    const width = apart.slice(0, 100).filter(Boolean).length;
    expect(width).toBeGreaterThanOrEqual(44);
    expect(width).toBeLessThanOrEqual(50);
  }, 20_000);
});
