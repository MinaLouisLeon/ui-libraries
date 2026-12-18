import { describe, expect, it } from "vitest";
import {
  EDGE_LIGHT_PERIOD_S,
  builtInEffects,
  createRegistry,
  edgeLight,
  edgeLightFrame,
  edgeLightStops,
  validateLook,
  withAlpha,
} from "../index";

const params = edgeLight.defaults;
const lap = EDGE_LIGHT_PERIOD_S * 1000;

describe("edge light", () => {
  it("has a default for every setting", () => {
    expect(params).toMatchObject({ mode: "travel", color: "$color.primary", speed: 1 });
  });

  it("travel: the arc goes once round every period at speed 1", () => {
    expect(edgeLightFrame(params, 0, 1, false).angle).toBe(0);
    expect(edgeLightFrame(params, lap / 4, 1, false).angle).toBeCloseTo(90);
    expect(edgeLightFrame(params, lap, 1, false).angle).toBeCloseTo(0);
    expect(edgeLightFrame({ ...params, speed: 2 }, lap / 4, 1, false).angle).toBeCloseTo(180);
    expect(edgeLightFrame(params, 0, 1, false).arc).toBe(params.length);
  });

  it("is the same frame for the same time (screenshots)", () => {
    expect(edgeLightFrame(params, 1234, 1, false)).toEqual(edgeLightFrame(params, 1234, 1, false));
  });

  it("speed 0 holds still", () => {
    expect(edgeLightFrame({ ...params, speed: 0 }, 5000, 1, false).angle).toBe(0);
  });

  it("breathe: dimmest at the start of a breath, brightest halfway", () => {
    const breathe = { ...params, mode: "breathe" as const, intensity: 1 };
    expect(edgeLightFrame(breathe, 0, 1, false).opacity).toBeCloseTo(0.3);
    expect(edgeLightFrame(breathe, lap / 2, 1, false).opacity).toBeCloseTo(1);
    expect(edgeLightFrame(breathe, 0, 1, false).arc).toBe(1);
  });

  it("focus and triggers: opacity follows how engaged the trigger is", () => {
    const focus = { ...params, mode: "focus" as const, intensity: 1 };
    expect(edgeLightFrame(focus, 0, 0, false).opacity).toBe(0);
    expect(edgeLightFrame(focus, 0, 0.5, false).opacity).toBe(0.5);
    expect(edgeLightFrame(focus, 0, 1, false).opacity).toBe(1);
  });

  it("reduced motion: a steady full edge that doesn't move", () => {
    const a = edgeLightFrame({ ...params, intensity: 1 }, 0, 1, true);
    const b = edgeLightFrame({ ...params, intensity: 1 }, 1700, 1, true);
    expect(a).toEqual(b);
    expect(a).toEqual({ angle: 0, arc: 1, opacity: 0.7 });
  });

  it("gradient stops: a partial arc fades in to its head, then goes dark", () => {
    const stops = edgeLightStops({ angle: 0, arc: 0.4, opacity: 1 }, [
      { color: "#2563EB", position: 0 },
    ]);
    expect(stops[0]).toEqual({ color: "rgba(37, 99, 235, 0)", position: 0 });
    expect(stops[1]).toEqual({ color: "rgba(37, 99, 235, 1)", position: 0.4 });
    expect(stops.at(-2)?.color).toBe("rgba(37, 99, 235, 0)");
    expect(stops.at(-2)?.position).toBeCloseTo(0.42);
    expect(stops.at(-1)).toEqual({ color: "rgba(37, 99, 235, 0)", position: 1 });
    const positions = stops.map((stop) => stop.position);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });

  it("gradient stops: everything after a gradient's head is transparent", () => {
    const stops = edgeLightStops({ angle: 0, arc: 0.5, opacity: 1 }, [
      { color: "#22D3EE", position: 0 },
      { color: "#A855F7", position: 1 },
    ]);
    const afterHead = stops.filter((stop) => stop.position > 0.5);
    expect(afterHead.length).toBeGreaterThan(0);
    for (const stop of afterHead) expect(stop.color).toMatch(/, 0\)$/);
  });

  it("gradient stops: a full edge keeps the colour all the way round", () => {
    expect(
      edgeLightStops({ angle: 0, arc: 1, opacity: 1 }, [{ color: "#fff", position: 0 }]),
    ).toEqual([
      { color: "#fff", position: 0 },
      { color: "#fff", position: 1 },
    ]);
  });

  it("is registered and usable in a look", () => {
    const registry = createRegistry(builtInEffects);
    const result = validateLook(
      {
        lookVersion: 2,
        name: "t",
        components: {
          button: {
            overrides: [
              {
                when: { kind: "primary" },
                effects: [{ effect: "edge-light", params: { mode: "focus" } }],
              },
            ],
          },
        },
      },
      registry,
    );
    expect(result.ok).toBe(true);
  });
});

describe("withAlpha", () => {
  it("handles hex forms and transparent", () => {
    expect(withAlpha("#fff", 0.5)).toBe("rgba(255, 255, 255, 0.5)");
    expect(withAlpha("#00000080", 1)).toBe("rgba(0, 0, 0, 0.502)");
    expect(withAlpha("transparent", 1)).toBe("rgba(0, 0, 0, 0)");
    expect(withAlpha("rgb(1, 2, 3)", 0.5)).toBe("rgb(1, 2, 3)");
  });
});
