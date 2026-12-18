import type {
  ComponentDefinition,
  ResolvedPart,
  Variant,
  VariantAxes,
} from "@mihawksolutions/core";
import { componentEffects } from "@mihawksolutions/core";
import type { CSSProperties, ReactNode } from "react";
import { useMemo } from "react";
import type { EdgeLightLayersProps } from "./EdgeLight";
import { EdgeLightLayers } from "./EdgeLight";
import type { MaterialSurfaceLayerProps } from "./MaterialSurface";
import { MaterialSurfaceLayer } from "./MaterialSurface";
import { useMihawkTheme } from "./theme";

export type ComponentEffects = {
  /** Goes on the effect part's element: positions and isolates it while it has effects. */
  hostStyle: CSSProperties;
  /** Goes inside that element, after its content. */
  layers: ReactNode;
};

const NONE: ComponentEffects = { hostStyle: {}, layers: null };

/**
 * The wrapper effects the theme's look puts on this variant of a base component, drawn as layers
 * inside the element of its `effectPart` (the root unless the definition names another), so the
 * component keeps its elements and its box. Each effect takes that part's corner radius. Only the built-in wrapper effects (Edge light, Material
 * surface) are drawn; others in the look are skipped.
 *
 * `positioned`: the element is already positioned (a `<dialog>`), so only isolate it.
 */
export function useComponentEffects<A extends VariantAxes, P extends string>(
  definition: ComponentDefinition<A, P>,
  variant: Partial<Variant<A>>,
  parts: Readonly<Partial<Record<P, ResolvedPart>>>,
  { positioned = false }: { positioned?: boolean } = {},
): ComponentEffects {
  const { look } = useMihawkTheme();
  const key = JSON.stringify(variant);
  const effects = useMemo(
    () => componentEffects(definition, JSON.parse(key) as Partial<Variant<A>>, look),
    [definition, key, look],
  );
  if (effects.length === 0) return NONE;
  const radius = parts[definition.effectPart ?? ("root" as P)]?.radius;
  const layers = effects.map(({ effect, params }) => {
    if (effect === "edge-light") {
      return (
        <EdgeLightLayers
          key={effect}
          {...(params as EdgeLightLayersProps)}
          cornerRadius={radius ?? 0}
        />
      );
    }
    if (effect === "material-surface") {
      return (
        <MaterialSurfaceLayer
          key={effect}
          {...(params as MaterialSurfaceLayerProps)}
          cornerRadius={radius ?? 0}
        />
      );
    }
    return null;
  });
  return {
    hostStyle: positioned
      ? { isolation: "isolate" }
      : { position: "relative", isolation: "isolate" },
    layers,
  };
}
