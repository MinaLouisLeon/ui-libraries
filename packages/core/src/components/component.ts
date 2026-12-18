import type { Platform } from "../effect";
import type { EffectUse, LookFile } from "../look/schema";
import type { IconRole } from "./icons";
import type { KitId, KitMetrics } from "./kit";
import { DEFAULT_KIT } from "./kit";
import type { ColorMode, ShadowLayer, Tokens, TypographyValue } from "../tokens";
import {
  resolveColor,
  resolveRadius,
  resolveShadow,
  resolveSpacing,
  resolveTypography,
} from "../tokens";

/**
 * Base components (concept §3.1): plain UI pieces that match mihawk-design's starter kit. Each is
 * described once here, as data with token references, and drawn by @mihawksolutions/react and
 * @mihawksolutions/native from that same data, so both look like mihawk-design's canvas.
 *
 * A definition mirrors the kit's component file: the same variant axes and values, a base style
 * per part (the kit's named nodes) and overrides that apply when variants match, in order.
 */

type Spacing = string | number;

/** One part's style, with token references, in the kit's own terms. */
export type PartStyle = {
  /** Background (`style.fill`). */
  fill?: string;
  /** Text or icon colour. */
  color?: string;
  radius?: string | number;
  opacity?: number;
  /** A `$typography.*` token. */
  typography?: string;
  border?: { width: number; color: string };
  /** A `$shadow.*` token. */
  shadow?: string;
  /** Fixed height in pixels. */
  height?: number;
  /** One value for every side, or [top, end, bottom, start] (logical, so it mirrors in RTL). */
  padding?: Spacing | readonly [Spacing, Spacing, Spacing, Spacing];
  /** Space between children. */
  gap?: Spacing;
  /** Icon size in pixels. */
  iconSize?: number;
  /** Fixed width in pixels. */
  width?: number;
  minHeight?: number;
  /** False hides the part (a checkbox's check mark until checked). */
  visible?: boolean;
  /** Offset from the parent's top start corner, for parts placed freely (a switch's knob). */
  x?: number;
  y?: number;
  /** The glyph a built-in icon draws, by role (see icons.ts). */
  icon?: IconRole;
  /** Text alignment. */
  align?: "start" | "center" | "end";
  /** Flip the icon in right-to-left layouts (arrows and chevrons that point "forward"). */
  mirrorInRtl?: boolean;
};

/** Options as components receive them: each may also be passed as undefined. */
export type Loose<T> = { [K in keyof T]?: T[K] | undefined };

export type VariantAxes = Readonly<Record<string, readonly string[]>>;
export type Variant<A extends VariantAxes> = { [K in keyof A]: A[K][number] };

export type ComponentDefinition<A extends VariantAxes = VariantAxes, P extends string = string> = {
  /** Kebab-case, the same key a look file uses under `components`. */
  readonly id: string;
  readonly name: string;
  readonly description: string;
  /** The mihawk-design kit component this matches, e.g. "cmp_button". */
  readonly kitId: string;
  /** The kits that have this component (all three when absent). It still draws in any kit. */
  readonly kits?: readonly KitId[];
  readonly axes: A;
  readonly defaults: Variant<A>;
  /** The styles for a kit: kits share token names and differ only in a few measurements. */
  readonly build: (kit: KitMetrics) => ComponentStyles<A, P>;
  readonly platforms: readonly Platform[];
  /**
   * The part a look's effects go around (`"root"` when absent): the visible control, where the
   * root also holds a label, e.g. a text field's box or a switch's track.
   */
  readonly effectPart?: NoInfer<P>;
};

/** A base style per part, and overrides applied when the variant matches, in order. */
export type ComponentStyles<A extends VariantAxes, P extends string> = {
  parts: Readonly<Record<P, PartStyle>>;
  overrides: readonly {
    when: Partial<Variant<A>>;
    parts: Partial<Record<P, PartStyle>>;
  }[];
};

export function defineComponent<const A extends VariantAxes, P extends string>(
  definition: ComponentDefinition<A, P>,
): ComponentDefinition<A, P> {
  for (const [axis, value] of Object.entries(definition.defaults)) {
    if (!definition.axes[axis]?.includes(value as string)) {
      throw new Error(`${definition.id}: default "${String(value)}" is not a value of "${axis}"`);
    }
  }
  return Object.freeze(definition);
}

/**
 * The parts' styles for one variant in one kit: the base, then every override whose `when`
 * matches, merged the way mihawk-design merges a kit file's `variantOverrides`. A look's
 * overrides for the component (`components[id].overrides`) follow, in the same way. Pass a
 * look that `validateLook` accepted: unknown parts and axes are ignored here.
 */
export function componentParts<A extends VariantAxes, P extends string>(
  definition: ComponentDefinition<A, P>,
  variant: Partial<Variant<A>> = {},
  kit: KitMetrics = DEFAULT_KIT,
  look?: LookFile,
): Record<P, PartStyle> {
  const styles = definition.build(kit);
  const full = { ...definition.defaults, ...variant } as Record<string, string>;
  const parts = { ...styles.parts } as Record<P, PartStyle>;
  const apply = (
    when: Readonly<Record<string, string | undefined>>,
    patch: Readonly<Record<string, Loose<PartStyle> | undefined>>,
  ) => {
    if (!Object.entries(when).every(([axis, value]) => full[axis] === value)) return;
    for (const [part, style = {}] of Object.entries(patch)) {
      // Only the definition's own parts (in this kit): a look can't add parts.
      if (!(part in parts)) continue;
      const set = Object.entries(style).filter(([, value]) => value !== undefined);
      parts[part as P] = { ...parts[part as P], ...Object.fromEntries(set) };
    }
  };
  for (const override of styles.overrides) apply(override.when, override.parts);
  for (const override of look?.components[definition.id]?.overrides ?? []) {
    apply(override.when ?? {}, override.parts ?? {});
  }
  return parts;
}

/**
 * The effects a look puts on one variant of a base component: those of every override whose
 * `when` matches, in file order. An effect named by more than one matching override is drawn
 * once, where it first appears, with the later overrides' settings over the earlier ones (so a
 * narrower `when` listed later can tune it). Pass a look that `validateLook` accepted.
 */
export function componentEffects<A extends VariantAxes, P extends string>(
  definition: ComponentDefinition<A, P>,
  variant: Partial<Variant<A>> = {},
  look?: LookFile,
): EffectUse[] {
  const full = { ...definition.defaults, ...variant } as Record<string, string>;
  const byId = new Map<string, Record<string, unknown>>();
  for (const override of look?.components[definition.id]?.overrides ?? []) {
    const when = override.when ?? {};
    if (!Object.entries(when).every(([axis, value]) => full[axis] === value)) continue;
    for (const use of override.effects ?? []) {
      byId.set(use.effect, { ...byId.get(use.effect), ...use.params });
    }
  }
  return [...byId].map(([effect, params]) => ({ effect, params }));
}

/** A part's style with every token resolved: raw colours and pixels, ready for CSS or RN. */
export type ResolvedPart = {
  background?: string;
  color?: string;
  radius?: number;
  opacity?: number;
  typography?: TypographyValue;
  border?: { width: number; color: string };
  shadow?: ShadowLayer[];
  height?: number;
  /** [top, end, bottom, start] in pixels. */
  padding?: [number, number, number, number];
  gap?: number;
  iconSize?: number;
  width?: number;
  minHeight?: number;
  visible?: boolean;
  x?: number;
  y?: number;
  icon?: IconRole;
  align?: "start" | "center" | "end";
  mirrorInRtl?: boolean;
};

/** Fields copied as they are: plain numbers and names, no tokens. */
const PLAIN_FIELDS = [
  "width",
  "minHeight",
  "visible",
  "x",
  "y",
  "icon",
  "align",
  "mirrorInRtl",
] as const;

export function resolvePart(part: PartStyle, tokens: Tokens, mode: ColorMode): ResolvedPart {
  const resolved: ResolvedPart = {};
  const color = (ref: string) => resolveColor(ref, tokens, mode);
  if (part.fill !== undefined) resolved.background = color(part.fill);
  if (part.color !== undefined) resolved.color = color(part.color);
  if (part.radius !== undefined) resolved.radius = resolveRadius(part.radius, tokens);
  if (part.opacity !== undefined) resolved.opacity = part.opacity;
  if (part.typography !== undefined) {
    const typography = resolveTypography(part.typography, tokens);
    if (typography) resolved.typography = typography;
  }
  if (part.border) resolved.border = { width: part.border.width, color: color(part.border.color) };
  if (part.shadow !== undefined) resolved.shadow = resolveShadow(part.shadow, tokens, mode);
  if (part.height !== undefined) resolved.height = part.height;
  if (part.padding !== undefined) {
    const sides =
      typeof part.padding === "object"
        ? part.padding
        : [0, 0, 0, 0].map(() => part.padding as Spacing);
    resolved.padding = sides.map((side) =>
      resolveSpacing(side, tokens),
    ) as ResolvedPart["padding"] & object;
  }
  if (part.gap !== undefined) resolved.gap = resolveSpacing(part.gap, tokens);
  if (part.iconSize !== undefined) resolved.iconSize = part.iconSize;
  for (const field of PLAIN_FIELDS) {
    if (part[field] !== undefined) Object.assign(resolved, { [field]: part[field] });
  }
  return resolved;
}

/** Every part of one variant, resolved against the tokens for a colour mode. */
export function resolveComponent<A extends VariantAxes, P extends string>(
  definition: ComponentDefinition<A, P>,
  variant: Partial<Variant<A>>,
  tokens: Tokens,
  mode: ColorMode,
  kit: KitMetrics = DEFAULT_KIT,
  look?: LookFile,
): Record<P, ResolvedPart> {
  const parts = componentParts(definition, variant, kit, look);
  return Object.fromEntries(
    Object.entries(parts).map(([name, part]) => [
      name,
      resolvePart(part as PartStyle, tokens, mode),
    ]),
  ) as Record<P, ResolvedPart>;
}

/** mihawk-design bundles these families under their variable-font names. */
const BUNDLED_FAMILIES: Readonly<Record<string, string>> = {
  Inter: "Inter Variable",
  Roboto: "Roboto Variable",
};

/**
 * Font families for a typography token's family, ending in generic fallbacks. mihawk-design's
 * bundled name comes first (e.g. "Inter Variable"), then the family itself; apps that load
 * neither get the system UI font. No font files are bundled here.
 */
export function fontFamilies(family: string | undefined): string[] {
  if (family === undefined) return ["system-ui", "sans-serif"];
  const bundled = BUNDLED_FAMILIES[family];
  return [...(bundled ? [bundled] : []), family, "system-ui", "sans-serif"];
}

/** Opacity of controls whose kit file has no disabled state (checkbox, switch, chip, …). */
export const DISABLED_OPACITY = 0.4;

/**
 * True when a component's props take exactly the given options (same names, same types), so a
 * platform can't drop or change one. Used in each platform's parity.typetest.ts.
 */
export type ImplementsOptions<Options, Props> = keyof Options extends keyof Props
  ? [Required<Options>] extends [Required<Pick<Props, keyof Options>>]
    ? [Required<Pick<Props, keyof Options>>] extends [Required<Options>]
      ? true
      : false
    : false
  : false;
