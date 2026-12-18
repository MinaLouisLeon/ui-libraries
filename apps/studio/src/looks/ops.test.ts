import { builtInEffects, createRegistry, validateLook } from "@mihawksolutions/core";
import { describe, expect, it } from "vitest";
import { MIXED_LOOK } from "./fixtures";
import {
  copyEffectSettings,
  copyName,
  duplicateLook,
  effectParams,
  emptyLook,
  readLook,
  renameLook,
  isChanged,
  resetEffect,
  resetParam,
  setParam,
  storedParams,
} from "./ops";

const registry = createRegistry(builtInEffects);
const edgeLight = registry.get("edge-light");
const thinking = registry.get("thinking-indicator");
if (!edgeLight || !thinking) throw new Error("missing built-in effects");

describe("look ops", () => {
  it("stores only settings that differ from the defaults", () => {
    let look = setParam(emptyLook(), edgeLight, "width", 3);
    look = setParam(look, edgeLight, "mode", "travel"); // the default
    expect(look.components["edge-light"]).toEqual({
      presets: { default: { params: { width: 3 } } },
    });
    expect(effectParams(look, edgeLight)).toMatchObject({ width: 3, mode: "travel" });
    expect(isChanged(look, "edge-light", "width")).toBe(true);
    expect(isChanged(look, "edge-light", "mode")).toBe(false);
  });

  it("never changes the look it is given", () => {
    const before = emptyLook();
    const after = setParam(before, edgeLight, "width", 3);
    expect(before.components).toEqual({});
    expect(after).not.toBe(before);
  });

  it("removes empty presets and components when settings are reset", () => {
    let look = setParam(emptyLook(), edgeLight, "width", 3);
    look = setParam(look, edgeLight, "glow", 12);
    look = resetParam(look, edgeLight, "width");
    expect(storedParams(look, "edge-light")).toEqual({ glow: 12 });
    look = resetEffect(look, edgeLight);
    expect(look.components).toEqual({});
    expect(setParam(look, edgeLight, "width", 3)).toMatchObject({ name: look.name });
    expect(
      resetParam(setParam(look, edgeLight, "width", 3), edgeLight, "width").components,
    ).toEqual({});
  });

  it("keeps other presets and effects", () => {
    let look = setParam(emptyLook(), edgeLight, "width", 3, "bold");
    look = setParam(look, edgeLight, "glow", 0);
    look = setParam(look, thinking, "dots", 10);
    look = resetEffect(look, edgeLight);
    expect(storedParams(look, "edge-light", "bold")).toEqual({ width: 3 });
    expect(storedParams(look, "thinking-indicator")).toEqual({ dots: 10 });
  });

  it("refuses settings the effect doesn't have", () => {
    expect(() => setParam(emptyLook(), edgeLight, "nope", 1)).toThrow(/no setting/);
  });

  it("produces look files that validateLook accepts", () => {
    let look = emptyLook("Brand");
    look = setParam(look, edgeLight, "color", {
      type: "conic",
      stops: [
        { color: "#22D3EE", position: 0 },
        { color: "$color.primary", position: 1 },
      ],
    });
    look = setParam(look, edgeLight, "radius", "$radius.lg");
    look = setParam(look, thinking, "dots", 10, "compact");
    const result = validateLook(JSON.parse(JSON.stringify(look)), registry);
    expect(result.ok).toBe(true);
  });
});

describe("look file ops", () => {
  it("renames, refusing an empty name", () => {
    expect(renameLook(emptyLook(), "  Brand ").name).toBe("Brand");
    expect(() => renameLook(emptyLook(), "   ")).toThrow(/needs a name/);
  });

  it("names copies without clashing", () => {
    expect(copyName("Brand", [])).toBe("Brand copy");
    expect(copyName("Brand", ["Brand copy", "Brand copy 2"])).toBe("Brand copy 3");
    const look = setParam(emptyLook("Brand"), edgeLight, "width", 3);
    const copy = duplicateLook(look, ["Brand"]);
    expect(copy).toMatchObject({ name: "Brand copy", components: look.components });
    expect(copy.components).not.toBe(look.components);
  });

  it("copies one effect's settings from another look", () => {
    const source = setParam(setParam(emptyLook(), edgeLight, "width", 3), thinking, "dots", 6);
    const target = setParam(emptyLook("Mine"), edgeLight, "glow", 0);
    const result = copyEffectSettings(target, source, "edge-light");
    expect(storedParams(result, "edge-light")).toEqual({ width: 3 });
    expect(storedParams(result, "thinking-indicator")).toEqual({});
    expect(copyEffectSettings(target, emptyLook(), "edge-light").components).toEqual({});
  });

  it("reads a look file as it was, without filling in defaults", () => {
    const read = readLook(structuredClone(MIXED_LOOK), registry);
    if (!read.ok) throw new Error(JSON.stringify(read.issues));
    expect(read.migratedFrom).toBeNull();
    // size 32 is the default, so it's dropped; everything else is kept as written.
    expect(storedParams(read.look, "thinking-indicator")).toEqual({ dots: 10 });
    expect(storedParams(read.look, "thinking-indicator", "compact")).toEqual({
      size: 16,
      speed: 1.4,
    });
    expect(read.look.components["button"]).toEqual(MIXED_LOOK.components.button);
    expect(read.look.tokens).toBe("./tokens.json");
  });

  it("reports problems with their paths", () => {
    const bad = structuredClone(MIXED_LOOK);
    bad.components["thinking-indicator"].presets.compact.params.size = 4;
    const read = readLook(bad, registry);
    expect(read.ok).toBe(false);
    if (!read.ok) {
      expect(read.issues[0]?.path).toEqual([
        "components",
        "thinking-indicator",
        "presets",
        "compact",
        "params",
        "size",
      ]);
    }
  });
});
