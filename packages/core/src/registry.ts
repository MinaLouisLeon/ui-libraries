import type { EffectDefinition } from "./effect";
import { EffectDefinitionError } from "./effect";

/** The set of effects a look is checked against. */
export type EffectRegistry = {
  get(id: string): EffectDefinition | undefined;
  has(id: string): boolean;
  list(): readonly EffectDefinition[];
};

export function createRegistry(definitions: readonly EffectDefinition[]): EffectRegistry {
  const byId = new Map<string, EffectDefinition>();
  for (const definition of definitions) {
    if (byId.has(definition.id)) {
      throw new EffectDefinitionError(`Effect "${definition.id}" is registered twice`);
    }
    byId.set(definition.id, definition);
  }
  const all = Object.freeze([...byId.values()]);
  return {
    get: (id) => byId.get(id),
    has: (id) => byId.has(id),
    list: () => all,
  };
}
