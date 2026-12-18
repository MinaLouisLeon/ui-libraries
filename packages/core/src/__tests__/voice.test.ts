import { describe, expect, it } from "vitest";
import {
  builtInEffects,
  createRegistry,
  followLevel,
  levelFromDb,
  LOOK_VERSION,
  readLevel,
  respondToLevel,
  samplesToDb,
  simulatedLevel,
  validateLook,
  voiceGlow,
  voiceGlowFrame,
  voiceRing,
  voiceRingFrame,
} from "../index";

const radii = (points: [number, number][]) => points.map(([x, y]) => Math.hypot(x, y));
const spread = (values: number[]) => Math.max(...values) - Math.min(...values);

describe("sound level", () => {
  it("maps loudness to 0–1, with sensitivity lowering the floor of silence", () => {
    expect(levelFromDb(0, 0.5)).toBe(1);
    expect(levelFromDb(-80, 0.5)).toBe(0);
    expect(levelFromDb(-Infinity, 0.5)).toBe(0);
    expect(levelFromDb(-40, 0)).toBe(0); // floor −30 dB
    expect(levelFromDb(-40, 1)).toBeGreaterThan(0); // floor −70 dB
    expect(levelFromDb(-20, 0.5)).toBeGreaterThan(levelFromDb(-35, 0.5));
  });

  it("measures samples in dBFS", () => {
    const sine = Array.from({ length: 1000 }, (_, i) => Math.sin((i / 1000) * Math.PI * 20));
    expect(samplesToDb(sine)).toBeCloseTo(-3.01, 1);
    expect(samplesToDb([0, 0, 0])).toBe(-Infinity);
  });

  it("reads numbers and getters, clamped", () => {
    expect(readLevel(undefined)).toBe(0);
    expect(readLevel(1.4)).toBe(1);
    expect(readLevel({ get: () => 0.25 })).toBe(0.25);
    expect(readLevel(Number.NaN)).toBe(0);
  });

  it("follows quickly up and slowly down, or jumps with no time", () => {
    const up = followLevel(0, 1, 16, 60, 280);
    const down = 1 - followLevel(1, 0, 16, 60, 280);
    expect(up).toBeGreaterThan(down);
    expect(followLevel(0.2, 0.9, 16, 0, 0)).toBe(0.9);
    expect(followLevel(0, 1, 60, 60, 280)).toBeCloseTo(1 - Math.exp(-1), 5);
  });

  it("answers by sensitivity: as given at 0.5, quiet sounds lifted above it", () => {
    expect(respondToLevel(0.3, 0.5)).toBeCloseTo(0.3, 10);
    expect(respondToLevel(0.1, 1)).toBeGreaterThan(0.3);
    expect(respondToLevel(0.1, 0)).toBeLessThan(0.1);
    expect(respondToLevel(0, 1)).toBe(0);
    expect(respondToLevel(1, 0)).toBe(1);
  });

  it("makes up a voice with loud parts and pauses for previews", () => {
    const samples = Array.from({ length: 400 }, (_, i) => simulatedLevel(i * 10));
    expect(Math.max(...samples)).toBeGreaterThan(0.6);
    expect(samples.filter((value) => value < 0.05).length).toBeGreaterThan(40);
    expect(samples.every((value) => value >= 0 && value <= 1)).toBe(true);
    expect(simulatedLevel(1234)).toBe(simulatedLevel(5234)); // repeats every 4 s
  });
});

describe("voice glow", () => {
  const params = voiceGlow.defaults;

  it("grows and brightens with the level, keeping a faint glow at silence", () => {
    const quiet = voiceGlowFrame(params, 0, false);
    const loud = voiceGlowFrame(params, 1, false);
    expect(quiet.opacity).toBeCloseTo(params.intensity * params.idle, 10);
    expect(loud.opacity).toBeCloseTo(params.intensity, 10);
    expect(loud.blur).toBeGreaterThan(quiet.blur);
    expect(loud.blur).toBeCloseTo(params.spread, 10);
  });

  it("only brightens with reduced motion", () => {
    const quiet = voiceGlowFrame(params, 0, true);
    const loud = voiceGlowFrame(params, 1, true);
    expect(loud.blur).toBe(quiet.blur);
    expect(loud.opacity).toBeGreaterThan(quiet.opacity);
  });

  it("is a run-time input effect that looks can't put on components", () => {
    expect(voiceGlow.inputs).toEqual(["level"]);
    expect(voiceGlow.onComponents).toBe(false);
    const result = validateLook(
      {
        lookVersion: LOOK_VERSION,
        name: "x",
        components: { button: { overrides: [{ effects: [{ effect: "voice-glow" }] }] } },
      },
      createRegistry(builtInEffects),
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues[0]?.message).toBe(
      `"voice-glow" can't go on a component: only these effects can (edge-light, material-surface)`,
    );
  });
});

describe("voice ring", () => {
  const params = voiceRing.defaults;
  const frame = (state: (typeof params)["state"], level: number, time = 700, reduced = false) =>
    voiceRingFrame({ ...params, state }, level, time, reduced);

  it("is a still circle at silence, and moves with the level when listening or speaking", () => {
    expect(spread(radii(frame("listening", 0).points))).toBeLessThan(1e-9);
    expect(spread(radii(frame("listening", 1).points))).toBeGreaterThan(0.1);
    expect(spread(radii(frame("speaking", 1).points))).toBeGreaterThan(0.1);
    expect(frame("listening", 1).points).not.toEqual(frame("listening", 1, 900).points);
  });

  it("ignores the level when idle or muted, and mutes its colour", () => {
    expect(frame("idle", 1).points).toEqual(frame("idle", 0).points);
    expect(spread(radii(frame("muted", 1).points))).toBeLessThan(1e-9);
    expect(frame("muted", 1).muted).toBe(1);
    expect(frame("speaking", 1).muted).toBe(0);
  });

  it("only swells evenly with reduced motion, whatever the time", () => {
    const still = frame("listening", 1, 0, true);
    expect(spread(radii(still.points))).toBeLessThan(1e-9);
    expect(radii(still.points)[0]).toBeGreaterThan(
      radii(frame("listening", 0, 0, true).points)[0] ?? 0,
    );
    expect(frame("listening", 1, 5000, true)).toEqual(still);
  });
});
