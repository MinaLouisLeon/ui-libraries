import type { EffectDefinition, EffectParams } from "@mihawksolutions/core";
import { resolveParams } from "@mihawksolutions/core";
import { useMemo } from "react";

/**
 * Complete settings for an effect component: its props over the effect's defaults.
 * The result only changes when a setting's value changes, not when other props (children) do.
 * Settings are plain JSON values (numbers, strings, gradients), so a JSON key is enough.
 */
export function useEffectParams<D extends EffectDefinition>(
  definition: D,
  props: Record<string, unknown>,
): EffectParams<D> {
  const settings: Record<string, unknown> = {};
  for (const key of Object.keys(definition.params.shape)) settings[key] = props[key];
  const key = JSON.stringify(settings);
  return useMemo(
    () => resolveParams(definition, JSON.parse(key) as Record<string, unknown>),
    [definition, key],
  );
}
