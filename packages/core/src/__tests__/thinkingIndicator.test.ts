import { describe, expect, it } from "vitest";
import {
  THINKING_STATES,
  builtInEffects,
  createRegistry,
  easeInOutCubic,
  mixColors,
  thinkingFrame,
  thinkingIndicator,
  thinkingPose,
  validateLook,
} from "../index";

const params = thinkingIndicator.defaults;

describe("thinking indicator", () => {
  it("lists its states on the definition", () => {
    expect(thinkingIndicator.states).toEqual(THINKING_STATES);
    expect(params.state).toBe("thinking");
  });

  it.each(THINKING_STATES)("%s: one dot per setting, all inside the box", (state) => {
    for (const dots of [5, 8, 12]) {
      const pose = thinkingPose(state, dots, 1, 1.37);
      expect(pose).toHaveLength(dots);
      for (const dot of pose) {
        expect(Math.abs(dot.x) + dot.r).toBeLessThanOrEqual(1);
        expect(Math.abs(dot.y) + dot.r).toBeLessThanOrEqual(1);
        expect(dot.alpha).toBeGreaterThanOrEqual(0);
        expect(dot.alpha).toBeLessThanOrEqual(1);
      }
    }
  });

  it("is the same frame for the same time (screenshots)", () => {
    expect(thinkingFrame(params, 987, null, false)).toEqual(
      thinkingFrame(params, 987, null, false),
    );
  });

  it("moves over time while thinking, and speed 0 holds still", () => {
    expect(thinkingFrame(params, 0, null, false)).not.toEqual(
      thinkingFrame(params, 400, null, false),
    );
    const still = { ...params, speed: 0 };
    expect(thinkingFrame(still, 0, null, false)).toEqual(thinkingFrame(still, 400, null, false));
  });

  it("reduced motion: poses hold still", () => {
    expect(thinkingFrame(params, 0, null, true)).toEqual(thinkingFrame(params, 2500, null, true));
  });

  it("done and error use their own colours", () => {
    expect(thinkingPose("done", 8, 1, 0)[0]?.tone).toEqual([0, 1, 0]);
    expect(thinkingPose("error", 8, 1, 0)[0]?.tone).toEqual([0, 0, 1]);
    expect(thinkingPose("writing", 8, 1, 0)[0]?.tone).toEqual([1, 0, 0]);
  });

  it("done: the dots trace a check mark from its short arm to its long arm", () => {
    const pose = thinkingPose("done", 8, 1, 0);
    expect(pose[0]?.x).toBeCloseTo(-0.58);
    expect(pose.at(-1)?.x).toBeCloseTo(0.62);
    expect(pose.at(-1)?.y).toBeCloseTo(-0.42);
  });

  describe("morphing between states", () => {
    const done = { ...params, state: "done" as const };

    it("starts where the old state was and ends where the new one is", () => {
      expect(thinkingFrame(done, 300, { from: "thinking", progress: 0 }, false)).toEqual(
        thinkingFrame(params, 300, null, false),
      );
      expect(thinkingFrame(done, 300, { from: "thinking", progress: 1 }, false)).toEqual(
        thinkingFrame(done, 300, null, false),
      );
    });

    it("is in between halfway, including the colour", () => {
      const mid = thinkingFrame(done, 300, { from: "thinking", progress: 0.5 }, false);
      const a = thinkingFrame(params, 300, null, false);
      const b = thinkingFrame(done, 300, null, false);
      const dot = mid[2];
      expect(dot?.x).toBeCloseTo(((a[2]?.x ?? 0) + (b[2]?.x ?? 0)) / 2);
      expect(dot?.tone[0]).toBeCloseTo(0.5);
      expect(dot?.tone[1]).toBeCloseTo(0.5);
    });

    it("a paused mid-morph frame is repeatable", () => {
      const at = { from: "searching" as const, progress: 0.3 };
      expect(thinkingFrame(done, 1200, at, false)).toEqual(thinkingFrame(done, 1200, at, false));
    });
  });

  it("is registered and usable in a look with presets", () => {
    const result = validateLook(
      {
        lookVersion: 2,
        name: "t",
        components: {
          "thinking-indicator": {
            presets: { compact: { params: { size: 16, dots: 6 } }, big: { params: { size: 64 } } },
          },
        },
      },
      createRegistry(builtInEffects),
    );
    expect(result.ok).toBe(true);
  });
});

describe("easeInOutCubic", () => {
  it("goes from 0 to 1 through 0.5", () => {
    expect(easeInOutCubic(0)).toBe(0);
    expect(easeInOutCubic(0.5)).toBe(0.5);
    expect(easeInOutCubic(1)).toBe(1);
    expect(easeInOutCubic(2)).toBe(1);
  });
});

describe("mixColors", () => {
  it("mixes hex colours by weight", () => {
    expect(mixColors(["#000000", "#FFFFFF"], [1, 1], 1)).toBe("rgba(128, 128, 128, 1)");
    expect(mixColors(["#2563EB", "#16A34A", "#DC2626"], [0, 1, 0], 0.5)).toBe(
      "rgba(22, 163, 74, 0.5)",
    );
  });

  it("falls back to the heaviest colour when one isn't hex", () => {
    expect(mixColors(["rgb(1, 2, 3)", "#fff"], [1, 0], 1)).toBe("rgb(1, 2, 3)");
  });
});
