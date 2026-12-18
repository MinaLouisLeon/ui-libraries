/**
 * Look format 1 → 2: a component's `variants` map (one name per variant, with a `style` for the
 * whole component and `effects`) becomes a list of `overrides`, each with a `when` of axis values
 * and styles per part.
 *
 * The table below is frozen as the components were when format 2 came out, so this migration
 * gives the same result forever, whatever later definitions rename.
 */

type Json = Record<string, unknown>;

/** Per base component: each variant name's axis, and the part that holds its text. */
const V1_COMPONENTS: Readonly<Record<string, { axes: Record<string, string>; text: string }>> = {
  button: {
    axes: {
      primary: "kind",
      secondary: "kind",
      ghost: "kind",
      danger: "kind",
      md: "size",
      sm: "size",
      default: "state",
      disabled: "state",
    },
    text: "label",
  },
  "icon-button": { axes: { standard: "kind", filled: "kind" }, text: "icon" },
  "text-field": {
    axes: { default: "state", error: "state", disabled: "state" },
    text: "input",
  },
  "search-field": { axes: {}, text: "input" },
  checkbox: { axes: { off: "checked", on: "checked" }, text: "label" },
  switch: { axes: { off: "checked", on: "checked" }, text: "label" },
  radio: { axes: { off: "checked", on: "checked" }, text: "label" },
  chip: { axes: { off: "selected", on: "selected" }, text: "label" },
  card: { axes: { raised: "style", outlined: "style" }, text: "root" },
  "list-item": { axes: {}, text: "title" },
  badge: {
    axes: { neutral: "tone", primary: "tone", success: "tone", danger: "tone" },
    text: "label",
  },
  avatar: { axes: { md: "size", sm: "size", lg: "size" }, text: "initials" },
  toast: { axes: { neutral: "tone", success: "tone", error: "tone" }, text: "message" },
  "top-bar": { axes: { back: "leading", none: "leading" }, text: "title" },
  "tab-bar": { axes: { first: "active", second: "active", third: "active" }, text: "label1" },
  sidebar: { axes: {}, text: "title" },
  "sidebar-item": { axes: { default: "state", active: "state" }, text: "label" },
  dialog: { axes: {}, text: "title" },
};

/** A migration step can't carry a file over: the exact place and why. */
export class LookMigrationError extends Error {
  constructor(
    readonly path: readonly (string | number)[],
    message: string,
  ) {
    super(message);
  }
}

const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function override(componentKey: string, name: string, variant: unknown): Json {
  const path = ["components", componentKey, "variants", name];
  const component = V1_COMPONENTS[componentKey];
  const axis = component?.axes[name];
  if (!component || axis === undefined) {
    throw new LookMigrationError(
      path,
      component
        ? `"${name}" is not a variant of "${componentKey}", so it can't be carried over to format 2`
        : `"${componentKey}" is not a base component, so its variants can't be carried over to format 2`,
    );
  }
  const { style, effects, ...rest } = isObject(variant) ? variant : {};
  const parts: Record<string, Json> = {};
  if (isObject(style)) {
    const { color, ...root } = style;
    if (Object.keys(root).length > 0) parts["root"] = root;
    // Colour on the whole component meant its text: each part sets its own colour.
    if (color !== undefined) {
      parts[component.text] = { ...(parts[component.text] ?? {}), color };
    }
  }
  return {
    ...rest,
    when: { [axis]: name },
    ...(Object.keys(parts).length > 0 ? { parts } : {}),
    ...(effects !== undefined ? { effects } : {}),
  };
}

export function migrateV1(look: Json): Json {
  if (!isObject(look["components"])) return look;
  const components: Json = {};
  for (const [key, value] of Object.entries(look["components"])) {
    if (!isObject(value) || !isObject(value["variants"])) {
      components[key] = value;
      continue;
    }
    const { variants, ...rest } = value;
    components[key] = {
      ...rest,
      overrides: Object.entries(variants).map(([name, variant]) => override(key, name, variant)),
    };
  }
  return { ...look, components };
}
