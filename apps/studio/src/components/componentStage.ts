import type {
  ColorMode,
  ComponentDefinition,
  KitId,
  Tokens,
  VariantAxes,
} from "@mihawksolutions/core";
import { KIT_TOKENS, KITS } from "@mihawksolutions/core";
import type { StageOptions } from "../editor/stageOptions";
import type { BACKGROUNDS } from "../editor/stageOptions";

/** How base components are shown: the gallery and the component page share it. */
export type ComponentStage = {
  kit: KitId;
  mode: ColorMode;
  rtl: boolean;
  background: (typeof BACKGROUNDS)[number];
};

export const DEFAULT_COMPONENT_STAGE: ComponentStage = {
  kit: "desktop",
  mode: "light",
  rtl: false,
  background: "plain",
};

export const KIT_IDS = Object.keys(KITS) as KitId[];

/**
 * The tokens components are drawn with: the project's when the user imported a tokens.json (or
 * the host passed some), otherwise the chosen kit's own, so switching kit switches colours too.
 */
export function stageTokens(projectTokens: Tokens | undefined, kit: KitId): Tokens {
  return projectTokens ?? KIT_TOKENS[kit];
}

/** The editor's Stage options for a component stage. */
export function stageOptions(stage: ComponentStage): StageOptions {
  return {
    mode: stage.mode,
    background: stage.background,
    rtl: stage.rtl,
    width: "fill",
    placement: "alone",
  };
}

/** Every combination of a definition's axis values (one empty variant when it has none). */
export function variantCombinations(axes: VariantAxes): Record<string, string>[] {
  return Object.entries(axes).reduce<Record<string, string>[]>(
    (all, [axis, values]) =>
      all.flatMap((combo) => values.map((value) => ({ ...combo, [axis]: value }))),
    [{}],
  );
}

/** A variant as a short label, e.g. "primary · sm · disabled". */
export function variantLabel(variant: Record<string, string>): string {
  const values = Object.values(variant);
  return values.length === 0 ? "default" : values.join(" · ");
}

/** The kits a definition is part of, for a "Desktop / Web kit only" note. */
export function kitNote(definition: ComponentDefinition, kit: KitId): string | undefined {
  if (definition.kits === undefined || definition.kits.includes(kit)) return undefined;
  const names = definition.kits.map((id) => KITS[id].name).join(", ");
  return `Only in mihawk-design's ${names} kit. Shown here with the ${KITS[kit].name} kit's sizes.`;
}
