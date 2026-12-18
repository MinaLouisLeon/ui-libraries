import type {
  ComponentOverride,
  EffectDefinition,
  EffectRegistry,
  EffectUse,
  LookFile,
  LookIssue,
  PartLook,
} from "@mihawksolutions/core";
import type { Issue } from "../inspector/fields";
import { checkValue, clearestMessage } from "../inspector/fields";
import {
  PartLook as PartLookSchema,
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
 * defaults. Base component styles live in `components[<component id>].overrides`, one entry per
 * `when` (see "Component overrides" below). All functions are pure: they return a new look and
 * never change the one given.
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

// ---------------------------------------------------------------------------
// Component overrides: components[<component id>].overrides[{ when, parts, effects }]
// ---------------------------------------------------------------------------

/** The axis values an override applies to; an axis left out means any value. */
export type When = Readonly<Record<string, string>>;
export type PartField = keyof PartLook;

/** Same axis values, whatever their order. */
export function sameWhen(a: When | undefined, b: When | undefined): boolean {
  const left = Object.entries(a ?? {});
  return left.length === Object.keys(b ?? {}).length && left.every(([k, v]) => b?.[k] === v);
}

export function componentOverrides(look: LookFile, componentId: string): ComponentOverride[] {
  return look.components[componentId]?.overrides ?? [];
}

/** The styles the look stores for one part, in the override with exactly this `when`. */
export function storedPart(
  look: LookFile,
  componentId: string,
  when: When,
  part: string,
): PartLook {
  const override = componentOverrides(look, componentId).find((o) => sameWhen(o.when, when));
  return override?.parts?.[part] ?? {};
}

const isEmptyOverride = (override: ComponentOverride) =>
  Object.keys(override.parts ?? {}).length === 0 &&
  (override.effects?.length ?? 0) === 0 &&
  Object.keys(override).every((key) => key === "when" || key === "parts" || key === "effects");

/**
 * Replaces the overrides of a component, dropping empty ones and the component once nothing is
 * left in it.
 */
function withOverrides(
  look: LookFile,
  componentId: string,
  overrides: ComponentOverride[],
): LookFile {
  const kept = overrides.filter((override) => !isEmptyOverride(override));
  const rest = without(look.components[componentId] ?? {}, "overrides");
  const component = kept.length > 0 ? { ...rest, overrides: kept } : rest;
  const components =
    Object.keys(component).length > 0
      ? { ...look.components, [componentId]: component }
      : without(look.components, componentId);
  return { ...look, components };
}

/**
 * Overrides apply in order, so a broad one must come before narrower ones. A new override goes
 * after the last one with as many axes or fewer (overrides the Studio didn't write keep their
 * place).
 */
function insertByScope(overrides: ComponentOverride[], added: ComponentOverride) {
  const size = Object.keys(added.when ?? {}).length;
  let at = 0;
  overrides.forEach((override, index) => {
    if (Object.keys(override.when ?? {}).length <= size) at = index + 1;
  });
  return [...overrides.slice(0, at), added, ...overrides.slice(at)];
}

/** Changes the parts of the override with this `when`, creating it in scope order if needed. */
function withPart(
  look: LookFile,
  componentId: string,
  when: When,
  part: string,
  change: (style: PartLook) => PartLook,
): LookFile {
  const overrides = componentOverrides(look, componentId);
  const index = overrides.findIndex((override) => sameWhen(override.when, when));
  const current = overrides[index] ?? (Object.keys(when).length > 0 ? { when: { ...when } } : {});
  const style = change(current.parts?.[part] ?? {});
  const parts =
    Object.keys(style).length > 0
      ? { ...current.parts, [part]: style }
      : without(current.parts ?? {}, part);
  const next: ComponentOverride = { ...current, parts };
  if (Object.keys(parts).length === 0) delete next.parts;
  const list =
    index === -1
      ? insertByScope(overrides, next)
      : overrides.map((override, at) => (at === index ? next : override));
  return withOverrides(look, componentId, list);
}

/**
 * Sets one style field of one part, for the variants `when` matches. The value is checked against
 * the look format first; an invalid one throws with the format's message, and nothing changes.
 */
export function setPartField(
  look: LookFile,
  componentId: string,
  when: When,
  part: string,
  field: PartField,
  value: unknown,
): LookFile {
  const checked = PartLookSchema.shape[field].safeParse(value);
  if (!checked.success) {
    const [issue] = checked.error.issues;
    throw new Error(issue ? clearestMessage(issue as Issue) : "Not a valid value");
  }
  if (checked.data === undefined) throw new Error("A value is needed");
  return withPart(look, componentId, when, part, (style) => ({ ...style, [field]: checked.data }));
}

/** Takes one style field of one part back out of the look. */
export function resetPartField(
  look: LookFile,
  componentId: string,
  when: When,
  part: string,
  field: PartField,
): LookFile {
  return withPart(look, componentId, when, part, (style) => without(style, field) as PartLook);
}

/** Takes the override with this `when`, its styles and its effects, out of the look. */
export function removeOverride(look: LookFile, componentId: string, when: When): LookFile {
  return withOverrides(
    look,
    componentId,
    componentOverrides(look, componentId).filter((override) => !sameWhen(override.when, when)),
  );
}

// Effects on a component: overrides[{ when, effects: [{ effect, params }] }]. As with presets,
// only the settings that differ from the effect's defaults are stored.

/** The effects of the override with exactly this `when`, in order. */
export function overrideEffects(look: LookFile, componentId: string, when: When): EffectUse[] {
  const override = componentOverrides(look, componentId).find((o) => sameWhen(o.when, when));
  return override?.effects ?? [];
}

/** Changes the effects of the override with this `when`, creating it in scope order if needed. */
function withEffects(
  look: LookFile,
  componentId: string,
  when: When,
  change: (effects: EffectUse[]) => EffectUse[],
): LookFile {
  const overrides = componentOverrides(look, componentId);
  const index = overrides.findIndex((override) => sameWhen(override.when, when));
  const current = overrides[index] ?? (Object.keys(when).length > 0 ? { when: { ...when } } : {});
  const effects = change(current.effects ?? []);
  const next: ComponentOverride = { ...current, effects };
  if (effects.length === 0) delete next.effects;
  const list =
    index === -1
      ? insertByScope(overrides, next)
      : overrides.map((override, at) => (at === index ? next : override));
  return withOverrides(look, componentId, list);
}

/** Adds a wrapper effect, with its default settings, to the variants `when` matches. */
export function addComponentEffect(
  look: LookFile,
  componentId: string,
  when: When,
  definition: EffectDefinition,
): LookFile {
  if (definition.kind !== "wrapper") {
    throw new Error(`"${definition.name}" can't go on a component: only wrapper effects can`);
  }
  return withEffects(look, componentId, when, (effects) => {
    if (effects.some((use) => use.effect === definition.id)) {
      throw new Error(`These variants already have "${definition.name}"`);
    }
    return [...effects, { effect: definition.id }];
  });
}

/** Takes an effect off the variants `when` matches. */
export function removeComponentEffect(
  look: LookFile,
  componentId: string,
  when: When,
  effectId: string,
): LookFile {
  return withEffects(look, componentId, when, (effects) =>
    effects.filter((use) => use.effect !== effectId),
  );
}

/** Changes the stored settings of one effect in the override with this `when`. */
function withEffectParams(
  look: LookFile,
  componentId: string,
  when: When,
  effectId: string,
  change: (params: Params) => Params,
): LookFile {
  return withEffects(look, componentId, when, (effects) =>
    effects.map((use) => {
      if (use.effect !== effectId) return use;
      const params = change(use.params ?? {});
      return Object.keys(params).length > 0 ? { ...use, params } : { effect: use.effect };
    }),
  );
}

/**
 * Sets one setting of an effect on a component. The value is checked first; an invalid one
 * throws with the setting's message, and nothing changes. A default value is removed instead.
 */
export function setComponentEffectParam(
  look: LookFile,
  componentId: string,
  when: When,
  definition: EffectDefinition,
  key: string,
  value: unknown,
): LookFile {
  const problem = checkValue(definition, key, value);
  if (problem) throw new Error(problem);
  return withEffectParams(look, componentId, when, definition.id, (params) =>
    same(value, (definition.defaults as Params)[key])
      ? without(params, key)
      : { ...params, [key]: value },
  );
}

/** Puts one setting of an effect on a component back to the effect's default. */
export function resetComponentEffectParam(
  look: LookFile,
  componentId: string,
  when: When,
  effectId: string,
  key: string,
): LookFile {
  return withEffectParams(look, componentId, when, effectId, (params) => without(params, key));
}
