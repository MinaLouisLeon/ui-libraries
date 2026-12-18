import type { EffectDefinition, LookFile } from "@mihawksolutions/core";
import { LOOK_VERSION, resolveParams } from "@mihawksolutions/core";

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
