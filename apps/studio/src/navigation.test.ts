import { describe, expect, it } from "vitest";
import type { StudioPlace } from "./navigation";
import { parsePlace, placePath } from "./navigation";

describe("navigation", () => {
  it("round-trips every place", () => {
    const places: StudioPlace[] = [
      { screen: "gallery" },
      { screen: "editor", effectId: "edge-light" },
      { screen: "editor", effectId: "a b/c" },
      { screen: "looks" },
      { screen: "compare", effectId: undefined },
      { screen: "compare", effectId: "liquid-group" },
      { screen: "components" },
      { screen: "component", componentId: "tab-bar" },
    ];
    for (const place of places) expect(parsePlace(placePath(place))).toEqual(place);
  });

  it("falls back to the gallery", () => {
    expect(parsePlace("")).toEqual({ screen: "gallery" });
    expect(parsePlace("/nope")).toEqual({ screen: "gallery" });
    expect(parsePlace("/effect/")).toEqual({ screen: "gallery" });
    expect(parsePlace("/component/")).toEqual({ screen: "gallery" });
  });
});
