import type { EffectDefinition } from "@mihawksolutions/core";

/**
 * What the inspector needs to know about one setting, read from the setting's zod schema (via its
 * JSON Schema, which is zod's stable public description). New settings get a control without any
 * Studio change; a setting of a shape the Studio doesn't know gets a JSON text field.
 */
export type FieldSpec = {
  key: string;
  label: string;
  description: string;
  defaultValue: unknown;
} & FieldControl;

export type FieldControl =
  | { control: "slider"; min: number; max: number; step: number }
  | { control: "number" }
  | { control: "select"; options: readonly string[] }
  | { control: "toggle" }
  | { control: "color"; gradient: boolean }
  | { control: "radius" }
  | { control: "json" };

type JsonSchema = {
  type?: string | string[];
  enum?: unknown[];
  minimum?: number;
  maximum?: number;
  pattern?: string;
  anyOf?: JsonSchema[];
  oneOf?: JsonSchema[];
  properties?: Record<string, JsonSchema>;
  default?: unknown;
  description?: string;
};

/** "tintAmount" → "Tint amount". */
export function labelFor(key: string): string {
  const words = key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** A round slider step: about a hundred steps across the range. */
export function stepFor(min: number, max: number, integer: boolean): number {
  if (integer) return 1;
  const raw = (max - min) / 100;
  for (const step of [0.01, 0.05, 0.1, 0.5, 1, 5, 10, 50, 100]) if (step >= raw) return step;
  return 100;
}

/** Every alternative of a union, nested unions flattened. */
function alternatives(schema: JsonSchema): JsonSchema[] {
  const options = schema.anyOf ?? schema.oneOf;
  return options ? options.flatMap(alternatives) : [schema];
}

const hasPattern = (options: JsonSchema[], group: string) =>
  options.some((option) => option.pattern?.startsWith(`^\\$${group}\\.`));

function controlFor(schema: JsonSchema): FieldControl {
  const options = alternatives(schema);
  if (options.length > 1) {
    if (hasPattern(options, "color")) {
      return { control: "color", gradient: options.some((o) => o.properties?.["stops"]) };
    }
    if (hasPattern(options, "radius")) return { control: "radius" };
    return { control: "json" };
  }
  if (hasPattern(options, "color")) return { control: "color", gradient: false };
  if (schema.enum?.every((value) => typeof value === "string")) {
    return { control: "select", options: schema.enum as string[] };
  }
  if (schema.type === "boolean") return { control: "toggle" };
  if (schema.type === "number" || schema.type === "integer") {
    const { minimum: min, maximum: max } = schema;
    if (min === undefined || max === undefined) return { control: "number" };
    return { control: "slider", min, max, step: stepFor(min, max, schema.type === "integer") };
  }
  return { control: "json" };
}

/** The inspector fields of an effect, in the order the definition lists its settings. */
export function describeFields(definition: EffectDefinition): FieldSpec[] {
  return Object.entries(definition.params.shape).map(([key, field]) => {
    let schema: JsonSchema = {};
    try {
      schema = field.toJSONSchema({ unrepresentable: "any" }) as JsonSchema;
    } catch {
      // Shapes JSON Schema can't describe still get the JSON text field.
    }
    return {
      key,
      label: labelFor(key),
      description: schema.description ?? field.description ?? "",
      defaultValue: (definition.defaults as Record<string, unknown>)[key],
      ...controlFor(schema),
    };
  });
}

/** Checks one value against its setting. Returns an error message, or undefined when valid. */
export function checkValue(
  definition: EffectDefinition,
  key: string,
  value: unknown,
): string | undefined {
  const field = definition.params.shape[key];
  if (!field) return `Unknown setting "${key}"`;
  const result = field.safeParse(value);
  if (result.success) return undefined;
  const [issue] = result.error.issues;
  return issue ? clearestMessage(issue) : "Invalid value";
}

export type Issue = { code: string; message: string; errors?: Issue[][] };

/**
 * A union reports only "Invalid input". Look inside: the alternatives of the right type say what
 * is wrong (for a colour, "Colors must be a hex value…"), so use the last of those.
 */
export function clearestMessage(issue: Issue): string {
  if (issue.code !== "invalid_union" || !issue.errors) return issue.message;
  const leaves = issue.errors.flat().map(clearestMessage);
  const typed = issue.errors.flat().filter((leaf) => leaf.code !== "invalid_type");
  return typed.length > 0
    ? clearestMessage(typed[typed.length - 1] as Issue)
    : (leaves[0] ?? issue.message);
}

/**
 * Settings that the Studio previews elsewhere instead of storing: `state` belongs to the state
 * bar, because the app decides an effect's state at run time, not the look.
 */
export function inspectorFields(definition: EffectDefinition) {
  return describeFields(definition).filter(
    (field) => !(field.key === "state" && definition.states.length > 0),
  );
}
