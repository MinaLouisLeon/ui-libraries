import { ColorOrGradient, Radius, builtInEffects, defineEffect } from "@mihawksolutions/core";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { checkValue, describeFields, labelFor, stepFor } from "./fields";

const byId = (id: string) => {
  const definition = builtInEffects.find((effect) => effect.id === id);
  if (!definition) throw new Error(`missing ${id}`);
  return definition;
};
const field = (id: string, key: string) => describeFields(byId(id)).find((f) => f.key === key);

describe("describeFields", () => {
  it("gives every built-in setting a known control (no JSON fallback)", () => {
    for (const definition of builtInEffects) {
      for (const spec of describeFields(definition)) {
        expect(spec.control, `${definition.id}.${spec.key}`).not.toBe("json");
        expect(spec.description, `${definition.id}.${spec.key}`).not.toBe("");
      }
    }
  });

  it("maps each shape to its control", () => {
    expect(field("edge-light", "mode")).toMatchObject({
      control: "select",
      options: ["travel", "breathe", "focus"],
      defaultValue: "travel",
    });
    expect(field("edge-light", "width")).toMatchObject({ control: "slider", min: 0.5, max: 8 });
    expect(field("edge-light", "color")).toMatchObject({ control: "color", gradient: true });
    expect(field("edge-light", "radius")).toMatchObject({ control: "radius" });
    expect(field("thinking-indicator", "dots")).toMatchObject({ control: "slider", step: 1 });
    expect(field("thinking-indicator", "doneColor")).toMatchObject({
      control: "color",
      gradient: false,
      label: "Done color",
    });
  });

  it("covers settings added later without Studio changes", () => {
    const future = defineEffect({
      id: "future-effect",
      name: "Future",
      description: "Made up for this test.",
      kind: "standalone",
      platforms: ["web"],
      params: {
        sparkle: z.boolean().default(true).describe("Sparkles."),
        count: z.number().default(3),
        fill: ColorOrGradient.default("$color.primary"),
        corner: Radius.default(4),
        shape: z.object({ points: z.array(z.number()) }).default({ points: [1, 2] }),
      },
    });
    expect(describeFields(future).map((f) => f.control)).toEqual([
      "toggle",
      "number",
      "color",
      "radius",
      "json",
    ]);
  });
});

describe("checkValue", () => {
  it("returns an error for values the setting refuses", () => {
    const definition = byId("edge-light");
    expect(checkValue(definition, "width", 3)).toBeUndefined();
    expect(checkValue(definition, "width", 30)).toMatch(/</);
    expect(checkValue(definition, "color", "$color.primary")).toBeUndefined();
    expect(checkValue(definition, "color", "blue")).toMatch(/hex value/);
    expect(checkValue(definition, "radius", -1)).toMatch(/>=/);
    expect(checkValue(definition, "nope", 1)).toMatch(/Unknown/);
  });
});

describe("helpers", () => {
  it("labels and steps", () => {
    expect(labelFor("tintAmount")).toBe("Tint amount");
    expect(labelFor("mode")).toBe("Mode");
    expect(stepFor(0, 1, false)).toBe(0.01);
    expect(stepFor(0, 2000, false)).toBe(50);
    expect(stepFor(12, 256, true)).toBe(1);
  });
});
