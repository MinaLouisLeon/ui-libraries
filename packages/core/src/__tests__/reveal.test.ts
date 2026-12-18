import { describe, expect, it } from "vitest";
import {
  builtInEffects,
  createRegistry,
  LOOK_VERSION,
  REVEAL_MAX_CELLS,
  REVEAL_PATTERNS,
  revealCellSize,
  revealFrame,
  revealHash,
  revealLoader,
  revealProgress,
  validateLook,
} from "../index";

const params = (pattern: (typeof REVEAL_PATTERNS)[number], direction = "right" as const) => ({
  ...revealLoader.defaults,
  pattern,
  direction,
});
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

describe("revealLoader definition", () => {
  it("is a built-in wrapper with two states that can't go on components", () => {
    expect(builtInEffects).toContain(revealLoader);
    expect(revealLoader.kind).toBe("wrapper");
    expect(revealLoader.states).toEqual(["loading", "revealed"]);
    expect(revealLoader.onComponents).toBe(false);
    expect(revealLoader.defaults.state).toBe("loading");
  });

  it("validates in a look preset", () => {
    const result = validateLook(
      {
        lookVersion: LOOK_VERSION,
        name: "Reveal",
        components: {
          "reveal-loader": {
            presets: { default: { params: { pattern: "sweep", direction: "up" } } },
          },
        },
      },
      createRegistry(builtInEffects),
    );
    expect(result.ok).toBe(true);
  });
});

describe("revealHash", () => {
  it("is fixed per cell, in [0, 1), and spread out", () => {
    expect(revealHash(3, 7, 1)).toBe(revealHash(3, 7, 1));
    expect(revealHash(3, 7, 1)).not.toBe(revealHash(7, 3, 1));
    expect(revealHash(3, 7, 1)).not.toBe(revealHash(3, 7, 2));
    const values = Array.from({ length: 400 }, (_, i) => revealHash(i % 20, Math.floor(i / 20)));
    for (const value of values) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
    expect(mean(values)).toBeGreaterThan(0.4);
    expect(mean(values)).toBeLessThan(0.6);
  });
});

describe("revealProgress", () => {
  it("is 0 while loading and runs 0 → 1 over the duration once revealed", () => {
    expect(revealProgress("loading", 5000, 700)).toBe(0);
    expect(revealProgress("revealed", 0, 700)).toBe(0);
    expect(revealProgress("revealed", 350, 700)).toBeCloseTo(0.5, 5);
    expect(revealProgress("revealed", 700, 700)).toBe(1);
    expect(revealProgress("revealed", 9000, 700)).toBe(1);
  });
});

describe("revealFrame", () => {
  it("covers every cell at progress 0 and none at 1, for every pattern", () => {
    for (const pattern of REVEAL_PATTERNS) {
      const start = revealFrame(params(pattern), 120, 80, 500, 0, false);
      const end = revealFrame(params(pattern), 120, 80, 500, 1, false);
      expect(
        start.cover.every((c) => c === 1),
        pattern,
      ).toBe(true);
      expect(
        end.cover.every((c) => c === 0),
        pattern,
      ).toBe(true);
      expect(start.cover).toHaveLength(start.cols * start.rows);
    }
  });

  it("uncovers more as the reveal goes on", () => {
    for (const pattern of REVEAL_PATTERNS) {
      const at = (p: number) => mean(revealFrame(params(pattern), 120, 80, 0, p, false).cover);
      expect(at(0.25), pattern).toBeGreaterThan(at(0.5));
      expect(at(0.5), pattern).toBeGreaterThan(at(0.75));
    }
  });

  it("uses blocks for pixels and a finer grain for noise and sweep", () => {
    expect(revealCellSize(params("pixels"), 100, 50)).toBe(12);
    expect(revealCellSize(params("noise"), 100, 50)).toBe(4);
    const frame = revealFrame(params("pixels"), 100, 50, 0, 0, false);
    expect([frame.cols, frame.rows]).toEqual([9, 5]);
  });

  it("grows its cells on large areas, so a frame stays cheap", () => {
    for (const pattern of REVEAL_PATTERNS) {
      const frame = revealFrame(params(pattern), 1200, 800, 0, 0.5, false);
      expect(frame.cols * frame.rows, pattern).toBeLessThanOrEqual(REVEAL_MAX_CELLS * 1.1);
    }
  });

  it("sweeps in its direction", () => {
    const halfway = (direction: "right" | "left" | "down" | "up") => {
      const frame = revealFrame(params("sweep", direction as "right"), 120, 120, 0, 0.5, false);
      const at = (col: number, row: number) => frame.cover[row * frame.cols + col] ?? -1;
      const last = frame.cols - 1;
      return { topLeft: at(0, 0), bottomRight: at(last, last) };
    };
    // Right and down uncover the top left first; left and up the bottom right.
    expect(halfway("right").topLeft).toBeLessThan(halfway("right").bottomRight);
    expect(halfway("down").topLeft).toBeLessThan(halfway("down").bottomRight);
    expect(halfway("left").topLeft).toBeGreaterThan(halfway("left").bottomRight);
    expect(halfway("up").topLeft).toBeGreaterThan(halfway("up").bottomRight);
  });

  it("moves while loading", () => {
    for (const pattern of REVEAL_PATTERNS) {
      const a = revealFrame(params(pattern), 120, 80, 200, 0, false).glow;
      const b = revealFrame(params(pattern), 120, 80, 900, 0, false).glow;
      expect(a, pattern).not.toEqual(b);
      expect(Math.max(...a, ...b), pattern).toBeGreaterThan(0.3);
    }
  });

  it("with reduced motion: still while loading, and the reveal is a plain fade", () => {
    for (const pattern of REVEAL_PATTERNS) {
      const a = revealFrame(params(pattern), 120, 80, 200, 0, true);
      const b = revealFrame(params(pattern), 120, 80, 900, 0, true);
      expect(
        a.glow.every((g) => g === 0),
        pattern,
      ).toBe(true);
      expect(b).toEqual(a);
      const half = revealFrame(params(pattern), 120, 80, 0, 0.4, true);
      expect(
        half.cover.every((c) => c === 0.6),
        pattern,
      ).toBe(true);
    }
  });
});
