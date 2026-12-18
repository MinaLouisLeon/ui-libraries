import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  COMPONENTS,
  EffectDefinitionError,
  createRegistry,
  defineEffect,
  resolveParams,
  validateLook,
} from "../index";
import { registry, testGlow, testSpinner } from "./fixtures/effects";

const fixture = (name: string): Record<string, unknown> =>
  JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8")) as Record<
    string,
    unknown
  >;
const sample = () => fixture("brand-default.look.json");

/** Deep-clones the sample and lets a test change it. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- tests poke at arbitrary JSON paths
const variant = (change: (look: any) => void): unknown => {
  const look = structuredClone(sample());
  change(look);
  return look;
};

describe("validateLook", () => {
  it("accepts the sample look file, filling in presets' defaults", () => {
    const result = validateLook(sample(), registry);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    // An override's effects stay as written, so they merge (see componentEffects).
    const effect = result.look.components.button?.overrides?.[0]?.effects?.[0];
    expect(effect?.params).toEqual({ mode: "focus", color: "$color.primaryContainer" });

    const presets = result.look.components["test-spinner"]?.presets;
    expect(presets?.default?.params).toEqual({ state: "idle", size: 32, speed: 1 });
    expect(presets?.compact?.params).toEqual({ state: "idle", size: 16, speed: 1.4 });
    expect(result.migratedFrom).toBeNull();
  });

  it("accepts an effect with no params at all", () => {
    const look = variant((l) => {
      l.components.button.overrides[0].effects[0] = { effect: "test-glow" };
    });
    const result = validateLook(look, registry);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.look.components.button?.overrides?.[0]?.effects?.[0]).toEqual({
      effect: "test-glow",
    });
  });

  it("rejects an unknown effect, with the exact path", () => {
    const look = variant((l) => {
      l.components.button.overrides[0].effects[0].effect = "sparkle-rain";
    });
    const result = validateLook(look, registry);
    expect(result).toEqual({
      ok: false,
      issues: [
        {
          code: "unknown-effect",
          path: ["components", "button", "overrides", 0, "effects", 0, "effect"],
          message: 'Unknown effect "sparkle-rain"',
        },
      ],
    });
  });

  it("rejects an out-of-range setting, with the exact path", () => {
    const look = variant((l) => {
      l.components.button.overrides[0].effects[0].params.speed = 9;
    });
    const result = validateLook(look, registry);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues).toHaveLength(1);
    expect(result.issues[0]).toMatchObject({
      code: "invalid-param",
      path: ["components", "button", "overrides", 0, "effects", 0, "params", "speed"],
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
      l.components.button.overrides[0].parts.root.fill = "$colour.primary";
    });
    const result = validateLook(look, registry);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues[0]).toMatchObject({
      code: "invalid-structure",
      path: ["components", "button", "overrides", 0, "parts", "root", "fill"],
    });
  });

  it("checks overrides against the base component", () => {
    const look = variant((l) => {
      l.components.button.overrides.push(
        { when: { kind: "huge" }, parts: { label: { color: "$color.text" } } },
        { when: { tone: "primary" } },
        { parts: { sparkle: { color: "$color.text" } } },
      );
      l.components.card = { overrides: [{ parts: { root: { opacity: 2 } } }] };
      l.components.nope = { overrides: [] };
      l.components["tab-bar"] = { overrides: [{ parts: { label2: { color: "$color.text" } } }] };
    });
    const result = validateLook(look, registry);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues.map(({ code, path }) => [code, path.join(".")])).toEqual([
      ["invalid-structure", "components.card.overrides.0.parts.root.opacity"],
    ]);
    const fixed = variant((l) => {
      l.components.button.overrides.push(
        { when: { kind: "huge" }, parts: { label: { color: "$color.text" } } },
        { when: { tone: "primary" } },
        { parts: { sparkle: { color: "$color.text" } } },
      );
      l.components.nope = { overrides: [] };
      l.components["tab-bar"] = { overrides: [{ parts: { label2: { color: "$color.text" } } }] };
    });
    const checked = validateLook(fixed, registry);
    expect(checked.ok).toBe(false);
    if (checked.ok) return;
    expect(checked.issues.map(({ code, path }) => [code, path.join(".")])).toEqual([
      ["unknown-variant", "components.button.overrides.2.when.kind"],
      ["unknown-variant", "components.button.overrides.3.when.tone"],
      ["unknown-part", "components.button.overrides.4.parts.sparkle"],
      ["unknown-component", "components.nope.overrides"],
      ["unknown-part", "components.tab-bar.overrides.0.parts.label2"],
    ]);
    expect(checked.issues[4]?.message).toMatch(/label1/);
  });

  it("puts only wrapper effects on components", () => {
    const look = variant((l) => {
      l.components.button.overrides.push({ effects: [{ effect: "test-spinner" }] });
    });
    const result = validateLook(look, registry);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues).toEqual([
      {
        code: "not-a-wrapper",
        path: ["components", "button", "overrides", 2, "effects", 0, "effect"],
        message: `"test-spinner" can't go on a component: only wrapper effects can (test-glow)`,
      },
    ]);
  });

  it("puts effects on the whole tab bar, not per selected tab", () => {
    const look = variant((l) => {
      l.components["tab-bar"] = {
        overrides: [{ when: { active: "second" }, effects: [{ effect: "test-glow" }] }],
      };
    });
    const result = validateLook(look, registry);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues.map(({ path }) => path.join("."))).toEqual([
      "components.tab-bar.overrides.0.when.active",
    ]);
    expect(result.issues[0]?.message).toMatch(/whole tab bar/);
  });

  it("needs both a border's width and colour", () => {
    const look = variant((l) => {
      l.components.button.overrides[1].parts.root.border = { color: "$color.border" };
    });
    const result = validateLook(look, registry);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues[0]?.path).toEqual([
      "components",
      "button",
      "overrides",
      1,
      "parts",
      "root",
      "border",
      "width",
    ]);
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

describe("look format 1", () => {
  it("migrates to format 2: a `when` per variant, styles per part", () => {
    const result = validateLook(fixture("brand-default.v1.look.json"), registry);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.migratedFrom).toBe(1);
    const expected = validateLook(sample(), registry);
    expect(expected.ok && result.look).toEqual(expected.ok && expected.look);
  });

  it.each(COMPONENTS.map((definition) => [definition.id, definition] as const))(
    "carries every %s variant name over to its axis value",
    (_, definition) => {
      for (const [axis, values] of Object.entries(definition.axes)) {
        for (const name of values) {
          const result = validateLook(
            {
              lookVersion: 1,
              name: "v1",
              components: {
                [definition.id]: { variants: { [name]: { style: { opacity: 0.5 } } } },
              },
            },
            registry,
          );
          expect(result.ok, `${definition.id} ${name}`).toBe(true);
          if (!result.ok) return;
          expect(result.look.components[definition.id]?.overrides).toEqual([
            { when: { [axis]: name }, parts: { root: { opacity: 0.5 } } },
          ]);
        }
      }
    },
  );

  it("can't carry over a variant name the component doesn't have", () => {
    const v1 = fixture("brand-default.v1.look.json");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- tests poke at arbitrary JSON paths
    (v1 as any).components.button.variants.huge = { style: { fill: "$color.primary" } };
    const result = validateLook(v1, registry);
    expect(result).toEqual({
      ok: false,
      issues: [
        {
          code: "migration-failed",
          path: ["components", "button", "variants", "huge"],
          message: '"huge" is not a variant of "button", so it can\'t be carried over to format 2',
        },
      ],
    });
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
