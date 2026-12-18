import { builtInEffects, createRegistry, validateLook } from "@mihawksolutions/core";
import { describe, expect, it } from "vitest";
import { MIXED_LOOK, MIXED_LOOK_V1 } from "./fixtures";
import {
  componentOverrides,
  resetOverrideStyles,
  resetPartField,
  setPartField,
  storedPart,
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

describe("component overrides", () => {
  it("stores a part's style for the variants `when` matches, and keeps the look valid", () => {
    let look = setPartField(
      emptyLook(),
      "button",
      { kind: "primary" },
      "root",
      "fill",
      "$color.success",
    );
    look = setPartField(look, "button", { kind: "primary" }, "label", "color", "#FFFFFF");
    expect(componentOverrides(look, "button")).toEqual([
      {
        when: { kind: "primary" },
        parts: { root: { fill: "$color.success" }, label: { color: "#FFFFFF" } },
      },
    ]);
    expect(validateLook(look, registry).ok).toBe(true);
  });

  it("finds the same override whatever the order of its axes", () => {
    let look = setPartField(
      emptyLook(),
      "button",
      { kind: "ghost", size: "sm" },
      "root",
      "radius",
      4,
    );
    look = setPartField(look, "button", { size: "sm", kind: "ghost" }, "root", "opacity", 0.5);
    expect(componentOverrides(look, "button")).toHaveLength(1);
    expect(storedPart(look, "button", { size: "sm", kind: "ghost" }, "root")).toEqual({
      radius: 4,
      opacity: 0.5,
    });
  });

  it("keeps broad overrides before narrower ones, so narrower ones win", () => {
    let look = setPartField(
      emptyLook(),
      "button",
      { kind: "primary", size: "sm" },
      "root",
      "radius",
      2,
    );
    look = setPartField(look, "button", { kind: "primary" }, "root", "radius", 8);
    look = setPartField(look, "button", {}, "root", "radius", 12);
    expect(componentOverrides(look, "button").map((override) => override.when ?? {})).toEqual([
      {},
      { kind: "primary" },
      { kind: "primary", size: "sm" },
    ]);
  });

  it("refuses a value the look format doesn't allow, changing nothing", () => {
    const look = emptyLook();
    expect(() => setPartField(look, "button", {}, "root", "opacity", 3)).toThrow();
    expect(() => setPartField(look, "button", {}, "root", "fill", "$colour.x")).toThrow(
      /Colors must be/,
    );
    expect(look.components).toEqual({});
  });

  it("drops empty parts, overrides and components when styles are reset", () => {
    let look = setPartField(emptyLook(), "chip", { selected: "on" }, "label", "color", "#000000");
    look = setPartField(look, "chip", { selected: "on" }, "root", "radius", 0);
    look = resetPartField(look, "chip", { selected: "on" }, "label", "color");
    expect(storedPart(look, "chip", { selected: "on" }, "label")).toEqual({});
    expect(resetOverrideStyles(look, "chip", { selected: "on" }).components).toEqual({});
  });

  it("keeps an override's effects when its styles are reset", () => {
    const read = readLook(structuredClone(MIXED_LOOK), registry);
    if (!read.ok) throw new Error("bad fixture");
    const reset = resetOverrideStyles(read.look, "button", { kind: "primary" });
    expect(componentOverrides(reset, "button")).toEqual([
      { when: { kind: "primary" }, effects: [{ effect: "edge-light", params: { mode: "focus" } }] },
    ]);
  });

  it("reads a format 1 look as format 2", () => {
    const read = readLook(structuredClone(MIXED_LOOK_V1), registry);
    if (!read.ok) throw new Error(JSON.stringify(read.issues));
    expect(read.migratedFrom).toBe(1);
    expect(read.look.lookVersion).toBe(2);
    expect(read.look.components["button"]).toEqual(MIXED_LOOK.components.button);
  });
});
