import type {
  ComponentDefinition,
  ResolvedPart,
  Variant,
  VariantAxes,
} from "@mihawksolutions/core";
import { resolveComponent } from "@mihawksolutions/core";
import { useMihawkTheme } from "./theme";

/**
 * A base component's parts for one variant, resolved with the theme's tokens, mode and kit, and
 * restyled by the theme's look. Every base component reads its styles through this.
 */
export function useComponentParts<A extends VariantAxes, P extends string>(
  definition: ComponentDefinition<A, P>,
  variant: Partial<Variant<A>>,
): Record<P, ResolvedPart> {
  const { tokens, mode, kit, look } = useMihawkTheme();
  return resolveComponent(definition, variant, tokens, mode, kit, look);
}
