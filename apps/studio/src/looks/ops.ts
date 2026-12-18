import type { EffectDefinition, EffectRegistry, LookFile, LookIssue } from "@mihawksolutions/core";
import {
  LookFile as LookFileSchema,
  LOOK_VERSION,
  migrateLook,
  resolveParams,
  validateLook,
} from "@mihawksolutions/core";

/**
 * Every change the Studio makes to a look goes through this module (concept §5.3), so saving,
 * loading, undo and the later mihawk-design merge all see the same, valid look file.
 *
 * Effect settings live in `components[<effect id>].presets[<preset>].params`. Only settings that
 * differ from the effect's defaults are stored, so a look file stays small and picks up improved
 * defaults. All functions are pure: they return a new look and never change the one given.
 */

export const DEFAULT_PRESET = "default";

type Params = Record<string, unknown>;

export function emptyLook(name = "Untitled look"): LookFile {
  return { lookVersion: LOOK_VERSION, name, components: {} };
}

/** A copy of `record` without `key`. */
function without<T>(record: Record<string, T>, key: string): Record<string, T> {
  return Object.fromEntries(Object.entries(record).filter(([name]) => name !== key));
}

/** Values are plain JSON, so comparing their JSON is enough. */
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** The settings a preset stores (only the ones changed from the defaults). */
export function storedParams(
  look: LookFile,
  effectId: string,
  preset: string = DEFAULT_PRESET,
): Params {
  return look.components[effectId]?.presets?.[preset]?.params ?? {};
}

/** Every setting of a preset: stored values over the effect's defaults. */
export function effectParams<D extends EffectDefinition>(
  look: LookFile,
  definition: D,
  preset: string = DEFAULT_PRESET,
) {
  return resolveParams(definition, storedParams(look, definition.id, preset));
}

/** True when the preset stores its own value for this setting. */
export function isChanged(
  look: LookFile,
  effectId: string,
  key: string,
  preset: string = DEFAULT_PRESET,
): boolean {
  return key in storedParams(look, effectId, preset);
}

/** Replaces a preset's stored settings; drops the preset and the component once they're empty. */
function withParams(look: LookFile, effectId: string, preset: string, params: Params): LookFile {
  const { presets: oldPresets = {}, ...rest } = look.components[effectId] ?? {};
  const presets =
    Object.keys(params).length > 0
      ? { ...oldPresets, [preset]: { params } }
      : without(oldPresets, preset);
  const component = Object.keys(presets).length > 0 ? { ...rest, presets } : rest;
  const components =
    Object.keys(component).length > 0
      ? { ...look.components, [effectId]: component }
      : without(look.components, effectId);
  return { ...look, components };
}

/** Sets one setting. A value equal to the default is removed instead of stored. */
export function setParam(
  look: LookFile,
  definition: EffectDefinition,
  key: string,
  value: unknown,
  preset: string = DEFAULT_PRESET,
): LookFile {
  if (!(key in definition.params.shape)) {
    throw new Error(`Effect "${definition.id}" has no setting "${key}"`);
  }
  const stored = storedParams(look, definition.id, preset);
  const params = same(value, (definition.defaults as Params)[key])
    ? without(stored, key)
    : { ...stored, [key]: value };
  return withParams(look, definition.id, preset, params);
}

/** Puts one setting back to the effect's default. */
export function resetParam(
  look: LookFile,
  definition: EffectDefinition,
  key: string,
  preset: string = DEFAULT_PRESET,
): LookFile {
  return withParams(
    look,
    definition.id,
    preset,
    without(storedParams(look, definition.id, preset), key),
  );
}

/** Puts every setting of a preset back to the defaults. */
export function resetEffect(
  look: LookFile,
  definition: EffectDefinition,
  preset: string = DEFAULT_PRESET,
): LookFile {
  return withParams(look, definition.id, preset, {});
}

/** Renames a look. The format needs a name, so an empty (or blank) one is refused. */
export function renameLook(look: LookFile, name: string): LookFile {
  const trimmed = name.trim();
  if (trimmed === "") throw new Error("A look needs a name");
  return { ...look, name: trimmed };
}

/** "Brand" → "Brand copy", then "Brand copy 2", … avoiding names already taken. */
export function copyName(name: string, taken: Iterable<string>): string {
  const names = new Set(taken);
  const base = `${name} copy`;
  if (!names.has(base)) return base;
  for (let n = 2; ; n++) if (!names.has(`${base} ${n}`)) return `${base} ${n}`;
}

/** A copy of `look` under a new name, for "Duplicate". */
export function duplicateLook(look: LookFile, taken: Iterable<string>): LookFile {
  return { ...structuredClone(look), name: copyName(look.name, taken) };
}

/** Takes one effect's default settings from `source` into `look` (Compare → "Use these"). */
export function copyEffectSettings(
  look: LookFile,
  source: LookFile,
  effectId: string,
  preset: string = DEFAULT_PRESET,
): LookFile {
  return withParams(
    look,
    effectId,
    preset,
    structuredClone(storedParams(source, effectId, preset)),
  );
}

export type LookImport =
  { ok: true; look: LookFile; migratedFrom: number | null } | { ok: false; issues: LookIssue[] };

/**
 * Reads a parsed look file (from an import or from storage) for editing. It's checked with
 * `validateLook`, but the look kept is the file itself, not the validated copy: that copy has
 * every default filled in, which would mark every setting as changed and bloat the export.
 * Settings equal to their defaults are dropped, like `setParam` does. Everything the Studio
 * doesn't edit (variants, other presets, unknown keys' order) is kept as it was.
 */
export function readLook(raw: unknown, registry: EffectRegistry): LookImport {
  const validation = validateLook(raw, registry);
  if (!validation.ok) return validation;
  const migrated = migrateLook(raw);
  const look = LookFileSchema.parse(migrated.ok ? migrated.look : raw);

  let compact: LookFile = look;
  for (const [componentKey, component] of Object.entries(look.components)) {
    const definition = registry.get(componentKey);
    if (!definition || !component.presets) continue;
    for (const [preset, { params }] of Object.entries(component.presets)) {
      const defaults = definition.defaults as Params;
      const kept = Object.fromEntries(
        Object.entries(params).filter(([key, value]) => !same(value, defaults[key])),
      );
      if (Object.keys(kept).length === Object.keys(params).length) continue;
      const presets = { ...compact.components[componentKey]?.presets, [preset]: { params: kept } };
      compact = {
        ...compact,
        components: {
          ...compact.components,
          [componentKey]: { ...compact.components[componentKey], presets },
        },
      };
    }
  }
  return { ok: true, look: compact, migratedFrom: validation.migratedFrom };
}
