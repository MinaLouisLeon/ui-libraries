import type { z } from "zod";
import { COMPONENTS } from "../components/all";
import type { ComponentDefinition } from "../components/component";
import { componentParts } from "../components/component";
import { KITS } from "../components/kit";
import type { EffectRegistry } from "../registry";
import { migrateLook } from "./migrations";
import type { ComponentOverride, LookFile } from "./schema";
import { LookFile as LookFileSchema } from "./schema";

export type LookPath = readonly (string | number)[];

export type LookIssueCode =
  | "invalid-structure"
  | "unsupported-version"
  | "migration-failed"
  | "unknown-effect"
  | "not-a-wrapper"
  | "unknown-component"
  | "unknown-variant"
  | "unknown-part"
  | "invalid-param"
  | "presets-on-non-effect";

export type LookIssue = {
  code: LookIssueCode;
  /** Exact location in the file, e.g. ["components", "button", "overrides", 0, "effects", 0, "params", "speed"]. */
  path: LookPath;
  message: string;
};

export type LookValidation =
  | {
      ok: true;
      /**
       * The look with every preset's settings complete (defaults filled in). Effects on
       * components stay as written: they merge across overrides, and draw with the defaults.
       */
      look: LookFile;
      migratedFrom: number | null;
    }
  | { ok: false; issues: LookIssue[] };

const toPath = (path: readonly PropertyKey[]): (string | number)[] =>
  path.map((key) => (typeof key === "number" ? key : String(key)));

function zodIssues(error: z.ZodError, code: LookIssueCode, prefix: LookPath = []): LookIssue[] {
  return error.issues.map((issue) => ({
    code,
    path: [...prefix, ...toPath(issue.path)],
    message: issue.message,
  }));
}

const BASE_COMPONENTS = new Map<string, ComponentDefinition>(
  (COMPONENTS as readonly ComponentDefinition[]).map((definition) => [definition.id, definition]),
);

/** A component's part names in any kit (the tab bar's parts differ per kit). */
function partNames(definition: ComponentDefinition): Set<string> {
  const names = new Set<string>();
  for (const kit of Object.values(KITS)) {
    for (const name of Object.keys(componentParts(definition, {}, kit))) names.add(name);
  }
  return names;
}

/**
 * Parts that exist in the definition but that components never read: the kit numbers the tab
 * bar's three tabs, and every tab is drawn from the first (see resolveTabBar).
 */
const UNREAD_PART = /^(tab|label|line|indicator|icon)[23]$/;

function checkOverride(
  definition: ComponentDefinition,
  override: ComponentOverride,
  at: LookPath,
  issues: LookIssue[],
) {
  for (const [axis, value] of Object.entries(override.when ?? {})) {
    const values = definition.axes[axis];
    if (!values) {
      const axes = Object.keys(definition.axes);
      issues.push({
        code: "unknown-variant",
        path: [...at, "when", axis],
        message: `"${definition.id}" has no "${axis}" variants${axes.length > 0 ? ` (it has: ${axes.join(", ")})` : ""}`,
      });
    } else if (!values.includes(value)) {
      issues.push({
        code: "unknown-variant",
        path: [...at, "when", axis],
        message: `"${value}" is not a "${axis}" of "${definition.id}" (one of: ${values.join(", ")})`,
      });
    }
  }
  const names = partNames(definition);
  for (const part of Object.keys(override.parts ?? {})) {
    const unread = definition.id === "tab-bar" && UNREAD_PART.test(part);
    if (!names.has(part) || unread) {
      issues.push({
        code: "unknown-part",
        path: [...at, "parts", part],
        message: unread
          ? `Every tab is drawn from the first tab's parts: use "${part.slice(0, -1)}1" with "when": { "active": … }`
          : `"${definition.id}" has no part "${part}" (its parts: ${[...names].filter((name) => !UNREAD_PART.test(name) || definition.id !== "tab-bar").join(", ")})`,
      });
    }
  }
}

/**
 * Checks a parsed look file (plain JSON) against the format and the registered effects.
 * Older files are migrated first. On success, every preset's settings have their defaults filled
 * (effects on components keep only the settings written).
 */
export function validateLook(raw: unknown, registry: EffectRegistry): LookValidation {
  const migrated = migrateLook(raw);
  if (!migrated.ok) {
    return {
      ok: false,
      issues: [
        {
          code: migrated.reason === "newer" ? "unsupported-version" : "migration-failed",
          path: migrated.path,
          message: migrated.message,
        },
      ],
    };
  }

  const structure = LookFileSchema.safeParse(migrated.look);
  if (!structure.success) {
    return { ok: false, issues: zodIssues(structure.error, "invalid-structure") };
  }

  const issues: LookIssue[] = [];
  const checkParams = (effectId: string, params: unknown, at: LookPath) => {
    const definition = registry.get(effectId);
    if (!definition) return undefined;
    const result = definition.params.safeParse(params ?? {});
    if (!result.success) {
      issues.push(...zodIssues(result.error, "invalid-param", at));
      return undefined;
    }
    return result.data as Record<string, unknown>;
  };

  const look = structure.data;
  const components: LookFile["components"] = {};

  for (const [componentKey, component] of Object.entries(look.components)) {
    const componentPath = ["components", componentKey];
    const next: LookFile["components"][string] = { ...component };

    if (component.overrides) {
      const definition = BASE_COMPONENTS.get(componentKey);
      const overridesPath = [...componentPath, "overrides"];
      if (!definition) {
        issues.push({
          code: "unknown-component",
          path: overridesPath,
          message: `Overrides are only for base components, and "${componentKey}" is not one`,
        });
      }
      next.overrides = component.overrides.map((override, index) => {
        const at = [...overridesPath, index];
        if (definition) checkOverride(definition, override, at, issues);
        if (definition?.id === "tab-bar" && override.effects && override.when?.["active"]) {
          issues.push({
            code: "unknown-variant",
            path: [...at, "when", "active"],
            message:
              'Effects go round the whole tab bar, whichever tab is selected: leave "active" out of this "when"',
          });
        }
        const effects = override.effects?.map((use, effectIndex) => {
          const usePath = [...at, "effects", effectIndex];
          const effect = registry.get(use.effect);
          if (!effect) {
            issues.push({
              code: "unknown-effect",
              path: [...usePath, "effect"],
              message: `Unknown effect "${use.effect}"`,
            });
            return use;
          }
          if (effect.kind !== "wrapper") {
            const wrappers = registry
              .list()
              .filter((candidate) => candidate.kind === "wrapper")
              .map((candidate) => candidate.id);
            issues.push({
              code: "not-a-wrapper",
              path: [...usePath, "effect"],
              message: `"${use.effect}" can't go on a component: only wrapper effects can (${wrappers.join(", ")})`,
            });
            return use;
          }
          // Checked, but kept as written: defaults filled in here would override an earlier
          // matching entry's settings when they merge (see componentEffects).
          checkParams(use.effect, use.params, [...usePath, "params"]);
          return use;
        });
        return effects ? { ...override, effects } : override;
      });
    }

    if (component.presets) {
      if (!registry.has(componentKey)) {
        issues.push({
          code: "presets-on-non-effect",
          path: [...componentPath, "presets"],
          message: `Presets are only for effect components, and "${componentKey}" is not a registered effect`,
        });
      } else {
        const presets: NonNullable<typeof component.presets> = {};
        for (const [presetKey, preset] of Object.entries(component.presets)) {
          const params = checkParams(componentKey, preset.params, [
            ...componentPath,
            "presets",
            presetKey,
            "params",
          ]);
          presets[presetKey] = params ? { params } : preset;
        }
        next.presets = presets;
      }
    }

    components[componentKey] = next;
  }

  if (issues.length > 0) return { ok: false, issues };
  return { ok: true, look: { ...look, components }, migratedFrom: migrated.migratedFrom };
}
