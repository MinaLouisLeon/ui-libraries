import type { z } from "zod";
import type { EffectRegistry } from "../registry";
import { migrateLook } from "./migrations";
import type { LookFile } from "./schema";
import { LookFile as LookFileSchema } from "./schema";

export type LookPath = readonly (string | number)[];

export type LookIssueCode =
  | "invalid-structure"
  | "unsupported-version"
  | "unknown-effect"
  | "invalid-param"
  | "presets-on-non-effect";

export type LookIssue = {
  code: LookIssueCode;
  /** Exact location in the file, e.g. ["components", "button", "variants", "primary", "effects", 0, "params", "speed"]. */
  path: LookPath;
  message: string;
};

export type LookValidation =
  | {
      ok: true;
      /** The look with every effect's settings complete (defaults filled in). */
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

/**
 * Checks a parsed look file (plain JSON) against the format and the registered effects.
 * Older files are migrated first. On success, every effect's settings have their defaults filled.
 */
export function validateLook(raw: unknown, registry: EffectRegistry): LookValidation {
  const migrated = migrateLook(raw);
  if (!migrated.ok) {
    return {
      ok: false,
      issues: [{ code: "unsupported-version", path: ["lookVersion"], message: migrated.message }],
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

    if (component.variants) {
      const variants: NonNullable<typeof component.variants> = {};
      for (const [variantKey, variant] of Object.entries(component.variants)) {
        const variantPath = [...componentPath, "variants", variantKey];
        const effects = variant.effects?.map((use, index) => {
          const usePath = [...variantPath, "effects", index];
          if (!registry.has(use.effect)) {
            issues.push({
              code: "unknown-effect",
              path: [...usePath, "effect"],
              message: `Unknown effect "${use.effect}"`,
            });
            return use;
          }
          const params = checkParams(use.effect, use.params, [...usePath, "params"]);
          return params ? { ...use, params } : use;
        });
        variants[variantKey] = effects ? { ...variant, effects } : variant;
      }
      next.variants = variants;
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
