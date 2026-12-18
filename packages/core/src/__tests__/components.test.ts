import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import type { ComponentDefinition, IconRole, KitId, LookFile, PartStyle } from "../index";
import {
  COMPONENTS,
  DEFAULT_TOKENS,
  LOOK_VERSION,
  resolveColor,
  resolveTabBar,
  DIALOG_ACTIONS,
  GLYPHS,
  KITS,
  KIT_TOKENS,
  Tokens,
  builtInEffects,
  button,
  card,
  componentEffects,
  createRegistry,
  componentParts,
  fontFamilies,
  resolveComponent,
  resolveShadow,
  resolveSpacing,
  resolveTypography,
  textField,
  validateLook,
} from "../index";

// The fixtures are the component, token and icon files of mihawk-design's three starter kits,
// as mihawk-design's own kit code (src/project/kits) writes them. The Desktop / Web files are
// what a new mihawk-design project made from that kit contains.

type KitNode = {
  id: string;
  type: string;
  color?: string;
  icon?: string;
  visible?: boolean;
  x?: number;
  y?: number;
  align?: string;
  mirrorInRtl?: boolean;
  bind?: Record<string, string>;
  /** An instance of another kit component, in this variant. */
  component?: string;
  variant?: Record<string, string>;
  size?: number | { width?: unknown; height?: unknown; minHeight?: unknown };
  layout?: { padding?: unknown; gap?: unknown };
  style?: Record<string, unknown>;
  children?: KitNode[];
};
type KitComponent = {
  id: string;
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

const number = (value: unknown) => (typeof value === "number" ? value : undefined);

/** A kit node's style in PartStyle terms (the fields base components use). */
function flatten(node: KitNode, roles: Record<string, IconRole>): PartStyle {
  const style = node.style ?? {};
  const size = isObject(node.size) ? node.size : undefined;
  // An icon the app passes in (bound to a prop) is not a built-in one.
  const builtInIcon = node.type === "icon" && node.bind?.["icon"] === undefined;
  if (builtInIcon && node.icon !== undefined && roles[node.icon] === undefined) {
    throw new Error(`no icon role for ${node.icon}`);
  }
  const part: Record<string, unknown> = {
    fill: style["fill"],
    color: node.color ?? style["color"],
    radius: style["radius"],
    opacity: style["opacity"],
    typography: style["typography"],
    border: style["border"],
    shadow: style["shadow"],
    height: number(size?.["height"]),
    width: number(size?.["width"]),
    minHeight: number(size?.["minHeight"]),
    padding: node.layout?.padding,
    gap: node.layout?.gap,
    iconSize: node.type === "icon" ? node.size : undefined,
    icon: builtInIcon && node.icon !== undefined ? roles[node.icon] : undefined,
    visible: node.visible,
    x: node.x,
    y: node.y,
    align: node.align,
    mirrorInRtl: node.mirrorInRtl,
  };
  return Object.fromEntries(Object.entries(part).filter(([, value]) => value !== undefined));
}

/** The kit's styles per part for one variant: base, then matching overrides in order. */
function kitParts(
  kit: KitComponent,
  variant: Record<string, string>,
  roles: Record<string, IconRole>,
): Record<string, PartStyle> {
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
    // Slots hold the app's content; instances are other components (checked on their own).
    if (node.type === "slot" || node.type === "instance") continue;
    parts[node.id.replace(/^c_/, "")] = flatten(deepMerge(node, overrides[node.id] ?? {}), roles);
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

const FIXTURES = fileURLToPath(new URL("./fixtures/kit/", import.meta.url));
const readJson = (path: string): unknown => JSON.parse(readFileSync(path, "utf8"));

type KitFiles = {
  components: KitComponent[];
  tokens: unknown;
  /** Icon name (e.g. "lucide:check") → role. */
  roles: Record<string, IconRole>;
};

function kitFiles(kitId: KitId): KitFiles {
  const dir = `${FIXTURES}${kitId}/`;
  const icons = readJson(`${dir}icons.json`) as Record<IconRole, string>;
  return {
    components: readdirSync(dir)
      .filter((file) => file.startsWith("cmp_"))
      .map((file) => readJson(dir + file) as KitComponent),
    tokens: readJson(`${dir}tokens.json`),
    roles: Object.fromEntries(Object.entries(icons).map(([role, name]) => [name, role])) as Record<
      string,
      IconRole
    >,
  };
}

const KIT_IDS = Object.keys(KITS) as KitId[];
const KIT_FILES = Object.fromEntries(KIT_IDS.map((id) => [id, kitFiles(id)])) as Record<
  KitId,
  KitFiles
>;
const definitions = COMPONENTS as unknown as readonly ComponentDefinition[];

const inKit = (definition: ComponentDefinition, kitId: KitId) =>
  definition.kits === undefined || definition.kits.includes(kitId);

const cases = KIT_IDS.flatMap((kitId) =>
  definitions
    .filter((definition) => inKit(definition, kitId))
    .map((definition) => {
      const kit = KIT_FILES[kitId].components.find((file) => file.id === definition.kitId);
      return [`${kitId} ${definition.id}`, kitId, definition, kit] as const;
    }),
);

describe("base components match mihawk-design's starter kits", () => {
  it.each(KIT_IDS)("%s: every kit file has a definition", (kitId) => {
    const kitIds = definitions.filter((d) => inKit(d, kitId)).map((d) => d.kitId);
    for (const file of KIT_FILES[kitId].components) expect(kitIds).toContain(file.id);
  });

  it.each(KIT_IDS)("%s: components the kit leaves out have no kit file", (kitId) => {
    const files = KIT_FILES[kitId].components.map((file) => file.id);
    for (const definition of definitions.filter((d) => !inKit(d, kitId))) {
      expect(files).not.toContain(definition.kitId);
    }
  });

  it.each(KIT_IDS)("%s: the dialog's buttons are the kit's Button variants", (kitId) => {
    const file = KIT_FILES[kitId].components.find((c) => c.id === "cmp_dialog");
    const instances = file ? nodes(file.base).filter((node) => node.type === "instance") : [];
    expect(instances.map((node) => [node.id, node.component, node.variant])).toEqual([
      ["c_cancel", "cmp_button", DIALOG_ACTIONS.cancel],
      ["c_confirm", "cmp_button", DIALOG_ACTIONS.confirm],
    ]);
  });

  it.each(KIT_IDS)("%s: every built-in icon has a glyph", (kitId) => {
    for (const definition of definitions) {
      for (const variant of combinations(definition.axes)) {
        for (const [name, part] of Object.entries(
          componentParts(definition, variant, KITS[kitId]),
        )) {
          if (part.icon !== undefined)
            expect(GLYPHS[part.icon], `${definition.id} ${name}`).toBeDefined();
        }
      }
    }
  });

  it.each(cases)("%s has the kit's variant axes", (_, __, definition, kit) => {
    if (!kit) throw new Error("missing kit file");
    expect(definition.axes).toEqual(kit.variants ?? {});
  });

  it.each(cases)("%s styles every variant like the kit", (_, kitId, definition, kit) => {
    if (!kit) throw new Error("missing kit file");
    for (const variant of combinations(definition.axes)) {
      expect(componentParts(definition, variant, KITS[kitId]), JSON.stringify(variant)).toEqual(
        kitParts(kit, variant, KIT_FILES[kitId].roles),
      );
    }
  });

  it.each(KIT_IDS)("%s tokens equal the kit's tokens.json", (kitId) => {
    const tokens = Tokens.parse(KIT_FILES[kitId].tokens);
    for (const group of ["color", "radius", "spacing", "typography", "shadow"] as const) {
      expect(KIT_TOKENS[kitId][group], group).toEqual(tokens[group]);
    }
  });
});

describe("looks restyle components", () => {
  const look: LookFile = {
    lookVersion: LOOK_VERSION,
    name: "Test",
    components: {
      button: {
        overrides: [
          { parts: { root: { radius: "$radius.full" } } },
          { when: { kind: "primary" }, parts: { root: { fill: "$color.danger" } } },
          {
            when: { kind: "primary", size: "sm" },
            parts: { root: { fill: "$color.success" }, extra: { fill: "$color.text" } },
          },
        ],
      },
      "tab-bar": {
        overrides: [{ when: { active: "first" }, parts: { label1: { color: "$color.danger" } } }],
      },
    },
  };

  it("applies matching overrides after the component's own, in order", () => {
    const md = componentParts(button, { kind: "primary" }, KITS.desktop, look);
    expect(md.root).toMatchObject({ fill: "$color.danger", radius: "$radius.full" });
    expect(md.root.height).toBe(36); // the kit's own value stays
    expect(
      componentParts(button, { kind: "primary", size: "sm" }, KITS.desktop, look).root.fill,
    ).toBe("$color.success");
    expect(componentParts(button, { kind: "ghost" }, KITS.desktop, look).root).toMatchObject({
      fill: "$color.clear",
      radius: "$radius.full",
    });
    // A look can't add parts.
    expect(
      "extra" in componentParts(button, { kind: "primary", size: "sm" }, KITS.desktop, look),
    ).toBe(false);
  });

  it("styles the tab bar's active and inactive tabs through the first tab", () => {
    const bar = resolveTabBar(DEFAULT_TOKENS, "light", KITS.desktop, look);
    expect(bar.active.label.color).toBe(resolveColor("$color.danger", DEFAULT_TOKENS, "light"));
    expect(bar.inactive.label.color).toBe(
      resolveColor("$color.textMuted", DEFAULT_TOKENS, "light"),
    );
  });
});

describe("looks put effects on components", () => {
  const look: LookFile = {
    lookVersion: 2,
    name: "Effects",
    components: {
      button: {
        overrides: [
          { when: { kind: "primary" }, effects: [{ effect: "edge-light", params: { width: 2 } }] },
          { when: { kind: "ghost" }, effects: [{ effect: "material-surface" }] },
          {
            when: { kind: "primary", size: "sm" },
            effects: [
              { effect: "material-surface", params: { material: "glass" } },
              { effect: "edge-light", params: { glow: 0 } },
            ],
          },
        ],
      },
    },
  };

  it("collects the matching overrides' effects, once each, later settings winning", () => {
    expect(componentEffects(button, { kind: "primary" }, look)).toEqual([
      { effect: "edge-light", params: { width: 2 } },
    ]);
    expect(componentEffects(button, { kind: "primary", size: "sm" }, look)).toEqual([
      { effect: "edge-light", params: { width: 2, glow: 0 } },
      { effect: "material-surface", params: { material: "glass" } },
    ]);
    expect(componentEffects(button, { kind: "secondary" }, look)).toEqual([]);
    expect(componentEffects(button, { kind: "primary" })).toEqual([]);
  });

  it("merges the same way in a look that validateLook accepted", () => {
    const validated = validateLook(look, createRegistry(builtInEffects));
    if (!validated.ok) throw new Error(JSON.stringify(validated.issues));
    expect(componentEffects(button, { kind: "primary", size: "sm" }, validated.look)).toEqual(
      componentEffects(button, { kind: "primary", size: "sm" }, look),
    );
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
