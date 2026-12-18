import type { EffectDefinition } from "../effect";
import { edgeLight } from "./edgeLight";
import { liquidGroup } from "./liquidGroup";
import { materialSurface } from "./materialSurface";
import { revealLoader } from "./reveal";
import { screenWave } from "./screenWave";
import { thinkingIndicator } from "./thinkingIndicator";
import { voiceGlow, voiceRing } from "./voice";

export * from "./edgeLight";
export * from "./thinkingIndicator";
export * from "./materialSurface";
export * from "./liquidGroup";
export * from "./voice";
export * from "./reveal";
export * from "./screenWave";

/** Every effect Mihawk UI ships, in the order the Studio shows them. */
export const builtInEffects: readonly EffectDefinition[] = [
  edgeLight,
  thinkingIndicator,
  materialSurface,
  liquidGroup,
  voiceGlow,
  voiceRing,
  revealLoader,
  screenWave,
];
