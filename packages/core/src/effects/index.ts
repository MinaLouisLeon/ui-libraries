import type { EffectDefinition } from "../effect";
import { edgeLight } from "./edgeLight";
import { materialSurface } from "./materialSurface";
import { thinkingIndicator } from "./thinkingIndicator";

export * from "./edgeLight";
export * from "./thinkingIndicator";
export * from "./materialSurface";

/** Every effect Mihawk UI ships, in the order the Studio shows them. */
export const builtInEffects: readonly EffectDefinition[] = [
  edgeLight,
  thinkingIndicator,
  materialSurface,
];
