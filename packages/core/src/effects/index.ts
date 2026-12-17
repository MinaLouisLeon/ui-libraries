import type { EffectDefinition } from "../effect";
import { edgeLight } from "./edgeLight";

export * from "./edgeLight";

/** Every effect Mihawk UI ships, in the order the Studio shows them. */
export const builtInEffects: readonly EffectDefinition[] = [edgeLight];
