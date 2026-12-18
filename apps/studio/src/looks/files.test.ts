import { builtInEffects, createRegistry } from "@mihawksolutions/core";
import { describe, expect, it } from "vitest";
import starterKit from "./starter-kit.tokens.json?raw";
import { formatPath, lookFileName, lookFileText, readLookText, readTokensText } from "./files";
import { MIXED_LOOK } from "./fixtures";
import { emptyLook, setParam } from "./ops";

const registry = createRegistry(builtInEffects);

describe("look files", () => {
  it("names the file after the look", () => {
    expect(lookFileName(emptyLook("Brand default"))).toBe("brand-default.look.json");
    expect(lookFileName(emptyLook("Café · Dark!"))).toBe("cafe-dark.look.json");
    expect(lookFileName(emptyLook("✨"))).toBe("look.look.json");
  });

  it("exports only stored values, and reads back what it wrote", () => {
    const edgeLight = registry.get("edge-light");
    if (!edgeLight) throw new Error("missing edge-light");
    const look = setParam(emptyLook("Brand"), edgeLight, "width", 3);
    const text = lookFileText(look);
    expect(text.endsWith("}\n")).toBe(true);
    expect(text).toContain('\n  "name": "Brand"');
    expect(JSON.parse(text)).toEqual(look);
    expect(readLookText(text, registry)).toEqual({ ok: true, look, migratedFrom: null });
  });

  it("keeps the parts the Studio doesn't edit through import and export", () => {
    const first = readLookText(JSON.stringify(MIXED_LOOK), registry);
    if (!first.ok) throw new Error("import failed");
    const again = readLookText(lookFileText(first.look), registry);
    expect(again).toEqual(first);
    if (again.ok) {
      expect(again.look.components["button"]).toEqual(MIXED_LOOK.components.button);
      expect(again.look.components["thinking-indicator"]?.presets?.["compact"]).toEqual(
        MIXED_LOOK.components["thinking-indicator"].presets.compact,
      );
    }
  });

  it("explains files it can't read", () => {
    const notJson = readLookText("{ nope", registry);
    expect(notJson.ok).toBe(false);
    if (!notJson.ok) expect(notJson.issues[0]?.message).toMatch(/^Not valid JSON/);

    const unknown = readLookText(
      JSON.stringify({
        ...emptyLook(),
        components: { glow: { presets: { default: { params: {} } } } },
      }),
      registry,
    );
    expect(unknown).toMatchObject({ ok: false, issues: [{ code: "presets-on-non-effect" }] });

    const newer = readLookText(JSON.stringify({ ...emptyLook(), lookVersion: 99 }), registry);
    expect(newer).toMatchObject({ ok: false, issues: [{ path: ["lookVersion"] }] });
  });
});

describe("tokens files", () => {
  it("reads a real mihawk-design tokens.json (Desktop / Web starter kit)", () => {
    const read = readTokensText(starterKit);
    expect(read.ok).toBe(true);
    if (read.ok) {
      expect(read.tokens.color["primary"]).toEqual({ light: "#2563EB", dark: "#3B82F6" });
      expect(read.tokens.radius).toEqual({ sm: 4, md: 6, lg: 10, full: 9999 });
      expect(read.tokens).toHaveProperty("typography");
    }
  });

  it("reads a mihawk-design tokens.json and keeps groups it doesn't use", () => {
    const read = readTokensText(
      JSON.stringify({
        color: { primary: { light: "#FF0000", dark: "#AA0000" } },
        spacing: { md: 8 },
      }),
    );
    expect(read).toMatchObject({ ok: true, tokens: { spacing: { md: 8 } } });
  });

  it("gives the path of a bad value", () => {
    const read = readTokensText(JSON.stringify({ color: { primary: "red" } }));
    expect(read.ok).toBe(false);
    if (!read.ok) expect(formatPath(read.issues[0]?.path ?? [])).toBe("color › primary");
    expect(readTokensText("[]")).toMatchObject({ ok: false });
  });
});
