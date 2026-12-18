import { describe, expect, it } from "vitest";
import type { ComponentDefinition, KitId, PartStyle } from "../index";
import {
  DEFAULT_TOKENS,
  KITS,
  KIT_TOKENS,
  Tokens,
  button,
  card,
  componentParts,
  fontFamilies,
  resolveComponent,
  resolveShadow,
  resolveSpacing,
  resolveTypography,
  textField,
} from "../index";
import desktopButton from "./fixtures/kit/desktop/cmp_button.json";
import desktopCard from "./fixtures/kit/desktop/cmp_card.json";
import desktopTextField from "./fixtures/kit/desktop/cmp_text_field.json";
import desktopTokens from "./fixtures/kit/desktop/tokens.json";
import iosButton from "./fixtures/kit/ios/cmp_button.json";
import iosCard from "./fixtures/kit/ios/cmp_card.json";
import iosTextField from "./fixtures/kit/ios/cmp_text_field.json";
import iosTokens from "./fixtures/kit/ios/tokens.json";
import materialButton from "./fixtures/kit/material/cmp_button.json";
import materialCard from "./fixtures/kit/material/cmp_card.json";
import materialTextField from "./fixtures/kit/material/cmp_text_field.json";
import materialTokens from "./fixtures/kit/material/tokens.json";

// The fixtures are the component and token files of mihawk-design's three starter kits, as
// mihawk-design's own kit code (src/project/kits) writes them. The Desktop / Web files are also
// what a new mihawk-design project made from that kit contains.

type KitNode = {
  id: string;
  type: string;
  color?: string;
  size?: number | { width?: unknown; height?: unknown };
  layout?: { padding?: unknown; gap?: unknown };
  style?: Record<string, unknown>;
  children?: KitNode[];
};
type KitComponent = {
  variants?: Record<string, string[]>;
  base: KitNode;
  variantOverrides?: { when: Record<string, string>; overrides: Record<string, object> }[];
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function deepMerge<T>(base: T, patch: unknown): T {
  if (!isObject(base) || !isObject(patch)) return patch as T;
  const merged: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(patch)) merged[key] = deepMerge(merged[key], value);
  return merged as T;
}

function nodes(node: KitNode): KitNode[] {
  return [node, ...(node.children ?? []).flatMap(nodes)];
}

/** A kit node's style in PartStyle terms (the fields base components use). */
function flatten(node: KitNode): PartStyle {
  const style = node.style ?? {};
  const size = isObject(node.size) ? node.size : undefined;
  const part: Record<string, unknown> = {
    fill: style["fill"],
    color: node.color ?? style["color"],
    radius: style["radius"],
    opacity: style["opacity"],
    typography: style["typography"],
    border: style["border"],
    shadow: style["shadow"],
    height: typeof size?.["height"] === "number" ? size["height"] : undefined,
    padding: node.layout?.padding,
    gap: node.layout?.gap,
    iconSize: node.type === "icon" ? node.size : undefined,
  };
  return Object.fromEntries(Object.entries(part).filter(([, value]) => value !== undefined));
}

/** The kit's styles per part for one variant: base, then matching overrides in order. */
function kitParts(kit: KitComponent, variant: Record<string, string>): Record<string, PartStyle> {
  const overrides: Record<string, object> = {};
  for (const { when, overrides: patch } of kit.variantOverrides ?? []) {
    if (Object.entries(when).every(([axis, value]) => variant[axis] === value)) {
      for (const [id, change] of Object.entries(patch)) {
        overrides[id] = deepMerge(overrides[id] ?? {}, change);
      }
    }
  }
  const parts: Record<string, PartStyle> = {};
  for (const node of nodes(kit.base)) {
    if (node.type === "slot") continue;
    parts[node.id.replace(/^c_/, "")] = flatten(deepMerge(node, overrides[node.id] ?? {}));
  }
  return parts;
}

/** Every combination of the axes' values. */
function combinations(axes: Readonly<Record<string, readonly string[]>>): Record<string, string>[] {
  return Object.entries(axes).reduce<Record<string, string>[]>(
    (all, [axis, values]) =>
      all.flatMap((combo) => values.map((value) => ({ ...combo, [axis]: value }))),
    [{}],
  );
}

const KIT_FILES: Record<KitId, { files: KitComponent[]; tokens: unknown }> = {
  desktop: {
    files: [desktopButton, desktopCard, desktopTextField] as KitComponent[],
    tokens: desktopTokens,
  },
  ios: { files: [iosButton, iosCard, iosTextField] as KitComponent[], tokens: iosTokens },
  material: {
    files: [materialButton, materialCard, materialTextField] as KitComponent[],
    tokens: materialTokens,
  },
};
const definitions = [button, card, textField] as unknown as ComponentDefinition[];

const cases = (Object.keys(KIT_FILES) as KitId[]).flatMap((kitId) =>
  definitions.map(
    (definition, index) =>
      [`${kitId} ${definition.id}`, kitId, definition, KIT_FILES[kitId].files[index]] as const,
  ),
);

describe("base components match mihawk-design's starter kits", () => {
  it.each(cases)("%s has the kit's variant axes", (_, __, definition, kit) => {
    expect(definition.axes).toEqual(kit?.variants ?? {});
  });

  it.each(cases)("%s styles every variant like the kit", (_, kitId, definition, kit) => {
    if (!kit) throw new Error("missing kit file");
    for (const variant of combinations(definition.axes)) {
      expect(componentParts(definition, variant, KITS[kitId]), JSON.stringify(variant)).toEqual(
        kitParts(kit, variant),
      );
    }
  });

  it.each(Object.keys(KIT_FILES) as KitId[])("%s tokens equal the kit's tokens.json", (kitId) => {
    const tokens = Tokens.parse(KIT_FILES[kitId].tokens);
    for (const group of ["color", "radius", "spacing", "typography", "shadow"] as const) {
      expect(KIT_TOKENS[kitId][group], group).toEqual(tokens[group]);
    }
  });
});

describe("component tokens", () => {
  it("defaults to the Desktop / Web kit", () => {
    expect(KIT_TOKENS.desktop).toBe(DEFAULT_TOKENS);
    expect(componentParts(button, {})).toEqual(componentParts(button, {}, KITS.desktop));
  });

  it("fills a definition in per kit", () => {
    const ios = resolveComponent(textField, {}, KIT_TOKENS.ios, "light", KITS.ios);
    expect(ios.box).toMatchObject({ height: 50, radius: 12 });
    expect(ios.box.background).toBe(ios.box.border?.color); // filled field
    const material = resolveComponent(
      button,
      { size: "sm" },
      KIT_TOKENS.material,
      "light",
      KITS.material,
    );
    expect(material.root).toMatchObject({ height: 32, radius: 9999 });
    expect(
      resolveComponent(button, {}, KIT_TOKENS.material, "light", KITS.material).icon.iconSize,
    ).toBe(22);
  });

  it("resolves spacing, typography and shadows", () => {
    expect(resolveSpacing("$spacing.lg", DEFAULT_TOKENS)).toBe(24);
    expect(resolveSpacing(5, DEFAULT_TOKENS)).toBe(5);
    expect(resolveSpacing("$spacing.nope", DEFAULT_TOKENS)).toBe(0);
    expect(resolveTypography("$typography.label.md", DEFAULT_TOKENS)).toMatchObject({
      fontSize: 14,
      fontWeight: 500,
    });
    expect(resolveTypography("$typography.nope", DEFAULT_TOKENS)).toBeUndefined();
    const shadowTokens = {
      ...DEFAULT_TOKENS,
      shadow: { glow: [{ x: 0, y: 0, blur: 4, color: "$color.primary" }] },
    };
    expect(resolveShadow("$shadow.glow", shadowTokens, "dark")[0]?.color).toBe("#3B82F6");
    expect(resolveShadow("$shadow.none", DEFAULT_TOKENS, "light")).toEqual([]);
  });

  it("resolves a whole variant to raw values", () => {
    const parts = resolveComponent(
      button,
      { kind: "secondary", size: "sm" },
      DEFAULT_TOKENS,
      "dark",
    );
    expect(parts.root).toEqual({
      background: "#1E3A8A",
      radius: 6,
      height: 29,
      padding: [0, 16, 0, 16],
      gap: 8,
    });
    expect(parts.label.color).toBe("#3B82F6");
    expect(parts.label.typography?.fontSize).toBe(12);
    expect(
      resolveComponent(card, { style: "outlined" }, DEFAULT_TOKENS, "light").root,
    ).toMatchObject({
      border: { width: 1, color: "#E2E8F0" },
      shadow: [],
      padding: [16, 16, 16, 16],
    });
  });

  it("names font fallbacks", () => {
    expect(fontFamilies("Inter")).toEqual(["Inter Variable", "Inter", "system-ui", "sans-serif"]);
    expect(fontFamilies(undefined)).toEqual(["system-ui", "sans-serif"]);
    expect(fontFamilies("Roboto")[0]).toBe("Roboto Variable");
    expect(fontFamilies("SF Pro")).toEqual(["SF Pro", "system-ui", "sans-serif"]);
  });
});
