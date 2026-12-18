import type {
  ComponentDefinition,
  ResolvedPart,
  Variant,
  VariantAxes,
} from "@mihawksolutions/core";
import { componentEffects, edgeLight, resolveParams } from "@mihawksolutions/core";
import type { ReactNode } from "react";
import { useMemo } from "react";
import type { EdgeLightLayersProps } from "./EdgeLight";
import { EdgeLightLayers } from "./EdgeLight";
import type { MaterialSurfaceLayerProps } from "./MaterialSurface";
import { MaterialSurfaceLayer } from "./MaterialSurface";
import { useMihawkTheme } from "./theme";

export type ComponentEffects = {
  /** Goes first inside the effect part's view: drawn behind its content (material surfaces). */
  under: ReactNode;
  /**
   * Goes last inside that view: drawn over its content (edge lights). A pressable component
   * passes whether it is pressed, for edge lights with the "press" trigger.
   */
  over: (state?: { pressed?: boolean }) => ReactNode;
};

const NONE: ComponentEffects = { under: null, over: () => null };

/**
 * The wrapper effects the theme's look puts on this variant of a base component, drawn as layers
 * inside the view of its `effectPart` (the root unless the definition names another), so the
 * component keeps its views and its size. Each effect takes that part's corner radius. Only the
 * built-in wrapper effects (Edge light, Material surface) are drawn; others are skipped.
 *
 * Triggers: an edge light with "always" is always lit and one with "press" follows the press on
 * pressable components; phones have no hover or focus ring, so those stay unlit.
 */
export function useComponentEffects<A extends VariantAxes, P extends string>(
  definition: ComponentDefinition<A, P>,
  variant: Partial<Variant<A>>,
  parts: Readonly<Partial<Record<P, ResolvedPart>>>,
): ComponentEffects {
  const { look } = useMihawkTheme();
  const key = JSON.stringify(variant);
  const effects = useMemo(
    () => componentEffects(definition, JSON.parse(key) as Partial<Variant<A>>, look),
    [definition, key, look],
  );
  if (effects.length === 0) return NONE;
  const radius = parts[definition.effectPart ?? ("root" as P)]?.radius ?? 0;
  const surfaces = effects.filter(({ effect }) => effect === "material-surface");
  const lights = effects.filter(({ effect }) => effect === "edge-light");
  return {
    under: surfaces.map(({ effect, params }) => (
      <MaterialSurfaceLayer
        key={effect}
        {...(params as MaterialSurfaceLayerProps)}
        cornerRadius={radius}
      />
    )),
    over: (state) =>
      lights.map(({ effect, params }) => {
        const trigger = resolveParams(edgeLight, params ?? {}).trigger;
        return (
          <EdgeLightLayers
            key={effect}
            {...(params as EdgeLightLayersProps)}
            engaged={trigger === "press" ? state?.pressed === true : undefined}
            cornerRadius={radius}
          />
        );
      }),
  };
}
