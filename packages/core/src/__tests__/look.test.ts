import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  EffectDefinitionError,
  createRegistry,
  defineEffect,
  resolveParams,
  validateLook,
} from "../index";
import { registry, testGlow, testSpinner } from "./fixtures/effects";

const sample = (): Record<string, unknown> =>
  JSON.parse(
    readFileSync(new URL("./fixtures/brand-default.look.json", import.meta.url), "utf8"),
  ) as Record<string, unknown>;

/** Deep-clones the sample and lets a test change it. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- tests poke at arbitrary JSON paths
const variant = (change: (look: any) => void): unknown => {
  const look = structuredClone(sample());
  change(look);
  return look;
};

describe("validateLook", () => {
  it("accepts the sample look file and fills in defaults", () => {
    const result = validateLook(sample(), registry);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const effect = result.look.components.button?.variants?.primary?.effects?.[0];
    expect(effect?.params).toEqual({ mode: "focus", color: "$color.primaryContainer", speed: 1 });

    const presets = result.look.components["test-spinner"]?.presets;
    expect(presets?.default?.params).toEqual({ state: "idle", size: 32, speed: 1 });
    expect(presets?.compact?.params).toEqual({ state: "idle", size: 16, speed: 1.4 });
    expect(result.migratedFrom).toBeNull();
  });

  it("accepts an effect with no params at all", () => {
    const look = variant((l) => {
      l.components.button.variants.primary.effects[0] = { effect: "test-glow" };
    });
    const result = validateLook(look, registry);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.look.components.button?.variants?.primary?.effects?.[0]?.params).toEqual(
      testGlow.defaults,
    );
  });

  it("rejects an unknown effect, with the exact path", () => {
    const look = variant((l) => {
      l.components.button.variants.primary.effects[0].effect = "sparkle-rain";
    });
    const result = validateLook(look, registry);
    expect(result).toEqual({
      ok: false,
      issues: [
        {
          code: "unknown-effect",
          path: ["components", "button", "variants", "primary", "effects", 0, "effect"],
          message: 'Unknown effect "sparkle-rain"',
        },
      ],
    });
  });

  it("rejects an out-of-range setting, with the exact path", () => {
    const look = variant((l) => {
      l.components.button.variants.primary.effects[0].params.speed = 9;
    });
    const result = validateLook(look, registry);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues).toHaveLength(1);
    expect(result.issues[0]).toMatchObject({
      code: "invalid-param",
      path: ["components", "button", "variants", "primary", "effects", 0, "params", "speed"],
    });
  });

  it("rejects a setting the effect doesn't have", () => {
    const look = variant((l) => {
      l.components["test-spinner"].presets.compact.params.glitter = true;
    });
    const result = validateLook(look, registry);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues[0]).toMatchObject({
      code: "invalid-param",
      path: ["components", "test-spinner", "presets", "compact", "params"],
    });
  });

  it("rejects presets on a component that isn't an effect", () => {
    const look = variant((l) => {
      l.components.button.presets = { big: { params: {} } };
    });
    const result = validateLook(look, registry);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues[0]).toMatchObject({
      code: "presets-on-non-effect",
      path: ["components", "button", "presets"],
    });
  });

  it("rejects a bad token reference in a style", () => {
    const look = variant((l) => {
      l.components.button.variants.primary.style.fill = "$colour.primary";
    });
    const result = validateLook(look, registry);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues[0]).toMatchObject({
      code: "invalid-structure",
      path: ["components", "button", "variants", "primary", "style", "fill"],
    });
  });

  it("rejects a file from a newer format version", () => {
    const look = variant((l) => {
      l.lookVersion = 99;
    });
    const result = validateLook(look, registry);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues[0]).toMatchObject({ code: "unsupported-version", path: ["lookVersion"] });
  });
});

describe("defineEffect", () => {
  it("collects defaults and freezes the definition", () => {
    expect(testSpinner.defaults).toEqual({ state: "idle", size: 32, speed: 1 });
    expect(Object.isFrozen(testSpinner)).toBe(true);
  });

  it("requires a default for every setting", () => {
    expect(() =>
      defineEffect({
        id: "no-default",
        name: "No default",
        description: "",
        kind: "wrapper",
        platforms: ["web"],
        params: { speed: z.number() },
      }),
    ).toThrow(EffectDefinitionError);
  });

  it("rejects IDs that aren't kebab-case", () => {
    expect(() =>
      defineEffect({
        id: "EdgeLight",
        name: "Edge light",
        description: "",
        kind: "wrapper",
        platforms: ["web"],
        params: {},
      }),
    ).toThrow(/kebab-case/);
  });

  it("rejects registering the same effect twice", () => {
    expect(() => createRegistry([testGlow, testGlow])).toThrow(/registered twice/);
  });
});

describe("resolveParams", () => {
  it("fills defaults, keeps valid props and ignores the rest", () => {
    expect(
      resolveParams(testGlow, { speed: 2, mode: "sparkle", children: "x", paused: true }),
    ).toEqual({ mode: "travel", color: "$color.primary", speed: 2 });
  });
});
