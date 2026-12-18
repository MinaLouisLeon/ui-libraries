import { z } from "zod";
import { EffectId, KeyName } from "./primitives";

/** How an effect attaches to the UI (concept §3.1). */
export const EffectKind = z.enum(["wrapper", "standalone", "group", "transition"]);
export type EffectKind = z.infer<typeof EffectKind>;

/** Where an implementation exists: "web" = @mihawksolutions/react, "native" = @mihawksolutions/native. */
export const Platform = z.enum(["web", "native"]);
export type Platform = z.infer<typeof Platform>;

/**
 * Inputs an effect reads at run time, from the app, never from a look file:
 * - "level": a sound level from 0 to 1 (voice effects), see `LevelInput`.
 * - "point": where something starts, in pixels inside the effect (Screen wave), see `PointProps`.
 */
export const EffectInput = z.enum(["level", "point"]);
export type EffectInput = z.infer<typeof EffectInput>;

/**
 * A sound level from 0 (silence) to 1 (loud): a number, or something read every frame without
 * re-rendering (a getter on web, a Reanimated shared value on native, which both have `get`).
 */
export type LevelInput = number | { get(): number };

/** The run-time input of effects with the "level" input. */
export type LevelProps = {
  /** Sound level, 0–1. A number, or `{ get() }` read every frame (a mic hook, a shared value). */
  level?: LevelInput;
};

/** A point in pixels from the effect's top-left corner. */
export type Point = { x: number; y: number };

/** The run-time input of effects with the "point" input. */
export type PointProps = {
  /** Where it starts, in pixels inside the effect. Unset uses the effect's own fallback. */
  point?: Point;
};

/** The settings of one effect, as a zod object shape. Every setting must have a default. */
export type ParamsShape = Record<string, z.ZodType>;

export type EffectDefinitionInput<Shape extends ParamsShape> = {
  /** Kebab-case, unique, never changes once published. */
  id: string;
  name: string;
  /** Plain-language description. Also shown to AI tools (MCP) later, so write it well. */
  description: string;
  kind: EffectKind;
  params: Shape;
  /** Named states for effects that have them (e.g. "thinking", "done"). */
  states?: readonly string[];
  /** Run-time inputs the app passes as props (never stored in looks). */
  inputs?: readonly EffectInput[];
  /**
   * A wrapper effect that looks can put on base components (an override's `effects`), drawn
   * inside the component. Default false.
   */
  onComponents?: boolean;
  platforms: readonly Platform[];
};

export type EffectDefinition<Shape extends ParamsShape = ParamsShape> = Readonly<
  Omit<EffectDefinitionInput<Shape>, "params" | "states" | "inputs" | "onComponents"> & {
    states: readonly string[];
    inputs: readonly EffectInput[];
    onComponents: boolean;
    /** Strict object: unknown settings are errors. */
    params: z.ZodObject<Shape, z.core.$strict>;
    /** The default value of every setting. */
    defaults: z.output<z.ZodObject<Shape, z.core.$strict>>;
  }
>;

/** Settings as written in a look file or passed as props: every setting is optional. */
export type EffectParamsInput<D extends EffectDefinition> = Partial<z.input<D["params"]>>;
/** Settings after defaults are filled in. */
export type EffectParams<D extends EffectDefinition> = z.output<D["params"]>;

/** Props shared by every animated component, on web and native. */
export type AnimationControlProps = {
  /** Stop the animation (it stays on its current frame, or on `time` if given). */
  paused?: boolean;
  /** Show the frame at this time in milliseconds. Used for screenshots and the Studio scrubber. */
  time?: number;
};

/** Props of a component that implements effect D. */
export type EffectProps<D extends EffectDefinition> = EffectParamsInput<D> & AnimationControlProps;

/**
 * Turns component props into complete settings: drops props that aren't settings (children,
 * paused, time, …), then fills in defaults. Invalid values fall back to the default for that
 * setting, so a bad prop never breaks rendering; validation errors belong to look files.
 */
export function resolveParams<D extends EffectDefinition>(
  definition: D,
  props: Record<string, unknown>,
): EffectParams<D> {
  const resolved: Record<string, unknown> = { ...definition.defaults };
  for (const key of Object.keys(definition.params.shape)) {
    const value = props[key];
    if (value === undefined) continue;
    const field = definition.params.shape[key];
    if (field?.safeParse(value).success) resolved[key] = value;
  }
  return resolved as EffectParams<D>;
}

/**
 * Type-level parity check (concept §3.3): `true` when a component's props accept every setting of
 * effect D with the definition's own types, plus `paused` and `time`. Each platform package has a
 * `parity.typetest.ts` that fails typecheck when a component falls out of step with its definition.
 */
export type ImplementsEffect<D extends EffectDefinition, Props> = [
  Required<EffectProps<D>>,
] extends [Required<Pick<Props, Extract<keyof EffectProps<D>, keyof Props>>>]
  ? keyof EffectProps<D> extends keyof Props
    ? true
    : false
  : false;

export class EffectDefinitionError extends Error {
  override name = "EffectDefinitionError";
}

/**
 * Define an effect. Pure data: the React and React Native packages implement it.
 * Throws if the definition is invalid (bad ID, a setting without a default, duplicate states).
 */
export function defineEffect<const Shape extends ParamsShape>(
  input: EffectDefinitionInput<Shape>,
): EffectDefinition<Shape> {
  const id = EffectId.safeParse(input.id);
  if (!id.success) {
    throw new EffectDefinitionError(`Effect "${input.id}": ${id.error.issues[0]?.message}`);
  }
  if (input.platforms.length === 0) {
    throw new EffectDefinitionError(`Effect "${input.id}": needs at least one platform`);
  }

  const states = input.states ?? [];
  for (const state of states) {
    if (!KeyName.safeParse(state).success) {
      throw new EffectDefinitionError(`Effect "${input.id}": invalid state name "${state}"`);
    }
  }
  if (new Set(states).size !== states.length) {
    throw new EffectDefinitionError(`Effect "${input.id}": duplicate state names`);
  }

  if (input.onComponents && input.kind !== "wrapper") {
    throw new EffectDefinitionError(
      `Effect "${input.id}": only wrapper effects can go on components`,
    );
  }

  const params = z.strictObject(input.params);
  const defaults = params.safeParse({});
  if (!defaults.success) {
    const missing = defaults.error.issues.map((issue) => issue.path.join(".")).join(", ");
    throw new EffectDefinitionError(
      `Effect "${input.id}": every setting needs a default (missing: ${missing})`,
    );
  }

  return Object.freeze({
    id: input.id,
    name: input.name,
    description: input.description,
    kind: input.kind,
    platforms: Object.freeze([...input.platforms]),
    states: Object.freeze([...states]),
    inputs: Object.freeze([...(input.inputs ?? [])]),
    onComponents: input.onComponents ?? false,
    params,
    defaults: defaults.data,
  });
}
