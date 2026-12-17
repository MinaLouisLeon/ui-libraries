import { describe, expect, it } from "vitest";
import {
  DEFAULT_TOKENS,
  MISSING_COLOR,
  Tokens,
  resolveColor,
  resolveRadius,
  resolveStops,
} from "../index";

describe("tokens", () => {
  it("resolves colour tokens per mode and passes raw colours through", () => {
    expect(resolveColor("$color.primary", DEFAULT_TOKENS, "light")).toBe("#2563EB");
    expect(resolveColor("$color.primary", DEFAULT_TOKENS, "dark")).toBe("#3B82F6");
    expect(resolveColor("$color.clear", DEFAULT_TOKENS, "dark")).toBe("#00000000");
    expect(resolveColor("#123456", DEFAULT_TOKENS, "dark")).toBe("#123456");
  });

  it("shows a missing token as magenta", () => {
    expect(resolveColor("$color.nope", DEFAULT_TOKENS, "light")).toBe(MISSING_COLOR);
  });

  it("falls back to the first mode when a mode is missing", () => {
    const tokens: Tokens = { color: { brand: { light: "#111111" } } };
    expect(resolveColor("$color.brand", tokens, "dark")).toBe("#111111");
  });

  it("resolves radii", () => {
    expect(resolveRadius("$radius.md", DEFAULT_TOKENS)).toBe(6);
    expect(resolveRadius(12, DEFAULT_TOKENS)).toBe(12);
    expect(resolveRadius("$radius.nope", DEFAULT_TOKENS)).toBe(0);
  });

  it("resolves gradient stops", () => {
    expect(
      resolveStops(
        {
          type: "conic",
          stops: [
            { color: "$color.primary", position: 0 },
            { color: "#FFFFFF", position: 1 },
          ],
        },
        DEFAULT_TOKENS,
        "light",
      ),
    ).toEqual([
      { color: "#2563EB", position: 0 },
      { color: "#FFFFFF", position: 1 },
    ]);
  });

  it("accepts a mihawk-design tokens.json with extra groups", () => {
    const parsed = Tokens.safeParse({
      schemaVersion: 6,
      ...DEFAULT_TOKENS,
      typography: { "body.md": { fontSize: 14 } },
      spacing: { md: 16 },
    });
    expect(parsed.success).toBe(true);
  });
});
