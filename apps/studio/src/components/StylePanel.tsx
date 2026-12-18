import type {
  ColorMode,
  ComponentDefinition,
  EffectRegistry,
  KitId,
  LookFile,
  PartStyle,
  Tokens,
} from "@mihawksolutions/core";
import { KITS, PART_LOOK_FIELDS, componentParts } from "@mihawksolutions/core";
import { useState } from "react";
import type { FieldControl } from "../inspector/fields";
import { Control } from "../inspector/controls";
import { EffectsSection } from "./EffectsSection";
import type { PartField, When } from "../looks/ops";
import {
  componentOverrides,
  removeOverride,
  resetPartField,
  setPartField,
  storedPart,
} from "../looks/ops";

export type StylePanelProps = {
  definition: ComponentDefinition;
  kit: KitId;
  look: LookFile;
  onLookChange: (look: LookFile) => void;
  /** The wrapper effects offered come from here. */
  registry: EffectRegistry;
  tokens: Tokens;
  mode: ColorMode;
};

const select =
  "ms:rounded ms:border ms:border-neutral-300 ms:bg-white ms:px-2 ms:py-1 ms:text-[12px] ms:text-neutral-800";
const ANY = "";

/** The kit numbers the tab bar's tabs, but every tab is drawn from tab 1 (see resolveTabBar). */
const UNREAD_TAB_PART = /^(tab|label|line|indicator|icon)[23]$/;

const FIELD_LABELS: Record<PartField, string> = {
  fill: "Background",
  color: "Text / icon colour",
  radius: "Corner radius",
  opacity: "Opacity",
  typography: "Text style",
  border: "Border",
  shadow: "Shadow",
  padding: "Padding",
  gap: "Gap",
  height: "Height",
  width: "Width",
  minHeight: "Minimum height",
  iconSize: "Icon size",
};

/** "kind: primary, size: sm", or "every variant". */
function whenLabel(when: When | undefined): string {
  const entries = Object.entries(when ?? {});
  return entries.length === 0
    ? "every variant"
    : entries.map(([axis, value]) => `${axis}: ${value}`).join(", ");
}

/** A value to start from when a style is added to a part that doesn't have it. */
function startValue(field: PartField, tokens: Tokens): unknown {
  const first = (group: Record<string, unknown> | undefined, prefix: string) =>
    group && Object.keys(group)[0] !== undefined ? `${prefix}${Object.keys(group)[0]}` : undefined;
  switch (field) {
    case "fill":
    case "color":
      return "$color.primary";
    case "border":
      return { width: 1, color: "$color.border" };
    case "radius":
      return first(tokens.radius, "$radius.") ?? 0;
    case "opacity":
      return 1;
    case "typography":
      return first(tokens.typography, "$typography.");
    case "shadow":
      return first(tokens.shadow, "$shadow.");
    case "padding":
    case "gap":
      return first(tokens.spacing, "$spacing.") ?? 0;
    default:
      return 0;
  }
}

/** Style changes to one base component in the open look: pick the variants, then a part. */
export function StylePanel(props: StylePanelProps) {
  const { definition, kit, look, onLookChange, registry, tokens, mode } = props;
  const [whenDraft, setWhen] = useState<Record<string, string>>({});
  const when: When = Object.fromEntries(
    Object.entries(whenDraft).filter(([axis, value]) => value !== ANY && axis in definition.axes),
  );
  const parts = Object.keys(componentParts(definition, {}, KITS[kit])).filter(
    (name) => definition.id !== "tab-bar" || !UNREAD_TAB_PART.test(name),
  );
  const [partDraft, setPart] = useState<string>("root");
  const part = parts.includes(partDraft) ? partDraft : (parts[0] ?? "root");
  const [added, setAdded] = useState<PartField[]>([]);
  const [errors, setErrors] = useState<Partial<Record<PartField, string>>>({});

  // The part as drawn for the first variant `when` matches, look included.
  const shown: PartStyle =
    componentParts(definition, { ...definition.defaults, ...when }, KITS[kit], look)[part] ?? {};
  const stored = storedPart(look, definition.id, when, part);
  // Shadows and text styles are token names: offer them only when the tokens have some.
  const usable = (field: PartField) =>
    (field !== "shadow" || tokens.shadow !== undefined) &&
    (field !== "typography" || tokens.typography !== undefined);
  const fields = PART_LOOK_FIELDS.filter(
    (field) => field in shown || field in stored || added.includes(field),
  ).filter(usable);
  const addable = PART_LOOK_FIELDS.filter((field) => !fields.includes(field) && usable(field));
  const overrides = componentOverrides(look, definition.id).filter((o) => o.parts ?? o.effects);

  function change(field: PartField, value: unknown) {
    try {
      onLookChange(setPartField(look, definition.id, when, part, field, value));
      setErrors((current) => ({ ...current, [field]: undefined }));
    } catch (error) {
      setErrors((current) => ({ ...current, [field]: (error as Error).message }));
    }
  }

  return (
    <aside
      aria-label="Component styles"
      className="ms:flex ms:w-80 ms:shrink-0 ms:flex-col ms:overflow-y-auto ms:border-l ms:border-neutral-200 ms:bg-white"
    >
      <h2 className="ms:m-0 ms:px-4 ms:pt-4 ms:pb-1 ms:text-[13px] ms:font-semibold ms:text-neutral-900">
        Styles in this look
      </h2>
      <p className="ms:m-0 ms:px-4 ms:text-[11px] ms:leading-snug ms:text-neutral-500">
        Changes apply over the kit’s own styles, in every kit, to the variants chosen here.
      </p>

      <fieldset className="ms:m-0 ms:flex ms:flex-col ms:gap-1.5 ms:border-0 ms:px-4 ms:py-3">
        <legend className="ms:mb-1.5 ms:p-0 ms:text-[12px] ms:font-medium ms:text-neutral-800">
          Applies to
        </legend>
        {Object.keys(definition.axes).length === 0 && (
          <p className="ms:m-0 ms:text-[12px] ms:text-neutral-500">Every variant (it has one).</p>
        )}
        {Object.entries(definition.axes).map(([axis, values]) => (
          <label
            key={axis}
            className="ms:flex ms:items-center ms:justify-between ms:gap-2 ms:text-[12px] ms:text-neutral-600"
          >
            {axis}
            <select
              value={whenDraft[axis] ?? ANY}
              onChange={(event) => setWhen({ ...whenDraft, [axis]: event.target.value })}
              className={select}
            >
              <option value={ANY}>any</option>
              {values.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
        ))}
        <label className="ms:mt-1 ms:flex ms:items-center ms:justify-between ms:gap-2 ms:text-[12px] ms:text-neutral-600">
          Part
          <select value={part} onChange={(event) => setPart(event.target.value)} className={select}>
            {parts.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
        {definition.id === "tab-bar" && (
          <p className="ms:m-0 ms:text-[11px] ms:leading-snug ms:text-neutral-500">
            Every tab is drawn from tab 1: “active: first” styles the selected tab, “active: second”
            the others.
          </p>
        )}
      </fieldset>

      <div className="ms:border-t ms:border-neutral-200">
        {fields.map((field) => {
          const id = `ms-style-${definition.id}-${part}-${field}`;
          const isStored = field in stored;
          const value = stored[field] ?? shown[field] ?? startValue(field, tokens);
          return (
            <div key={field} className="ms:flex ms:flex-col ms:gap-1.5 ms:px-4 ms:py-2.5">
              <div className="ms:flex ms:items-center ms:gap-1.5">
                <label htmlFor={id} className="ms:text-[12px] ms:font-medium ms:text-neutral-800">
                  {FIELD_LABELS[field]}
                </label>
                {isStored && (
                  <span
                    title="Set in this look"
                    aria-label="changed"
                    className="ms:size-1.5 ms:rounded-full ms:bg-blue-600"
                  />
                )}
                <span className="ms:flex-1" />
                {isStored && (
                  <button
                    type="button"
                    aria-label={`Reset ${FIELD_LABELS[field]}`}
                    onClick={() => {
                      setErrors((current) => ({ ...current, [field]: undefined }));
                      onLookChange(resetPartField(look, definition.id, when, part, field));
                    }}
                    className="ms:text-[11px] ms:text-neutral-500 ms:hover:text-neutral-900"
                  >
                    Reset
                  </button>
                )}
              </div>
              <FieldControl
                id={id}
                field={field}
                value={value}
                tokens={tokens}
                mode={mode}
                onChange={(next) => change(field, next)}
              />
              {errors[field] && (
                <p role="alert" className="ms:m-0 ms:text-[12px] ms:text-red-700">
                  {errors[field]}
                </p>
              )}
            </div>
          );
        })}
        {addable.length > 0 && (
          <label className="ms:flex ms:items-center ms:justify-between ms:gap-2 ms:px-4 ms:py-2.5 ms:text-[12px] ms:text-neutral-600">
            Add a style
            <select
              value=""
              onChange={(event) => {
                const field = event.target.value as PartField;
                setAdded([...added, field]);
                change(field, startValue(field, tokens));
              }}
              className={select}
            >
              <option value="" disabled>
                Choose…
              </option>
              {addable.map((field) => (
                <option key={field} value={field}>
                  {FIELD_LABELS[field]}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <EffectsSection
        definition={definition}
        when={when}
        look={look}
        onLookChange={onLookChange}
        registry={registry}
        tokens={tokens}
        mode={mode}
      />

      <div className="ms:border-t ms:border-neutral-200 ms:px-4 ms:py-3">
        <h3 className="ms:m-0 ms:mb-1.5 ms:text-[12px] ms:font-medium ms:text-neutral-800">
          Changes in this look
        </h3>
        {overrides.length === 0 ? (
          <p className="ms:m-0 ms:text-[12px] ms:text-neutral-500">None yet.</p>
        ) : (
          <ul
            aria-label="Changes in this look"
            className="ms:m-0 ms:flex ms:list-none ms:flex-col ms:gap-1 ms:p-0"
          >
            {overrides.map((override) => {
              const label = whenLabel(override.when);
              return (
                <li key={label} className="ms:flex ms:items-center ms:gap-2 ms:text-[12px]">
                  <button
                    type="button"
                    onClick={() => setWhen({ ...override.when })}
                    className="ms:min-w-0 ms:flex-1 ms:truncate ms:text-left ms:text-blue-700"
                  >
                    {label}
                  </button>
                  <span className="ms:text-neutral-500">
                    {[
                      ...Object.keys(override.parts ?? {}),
                      ...(override.effects ?? []).map(
                        (use) => registry.get(use.effect)?.name ?? use.effect,
                      ),
                    ].join(", ")}
                  </span>
                  <button
                    type="button"
                    aria-label={`Reset ${label}`}
                    onClick={() =>
                      onLookChange(removeOverride(look, definition.id, override.when ?? {}))
                    }
                    className="ms:text-[11px] ms:text-neutral-500 ms:hover:text-neutral-900"
                  >
                    Reset
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}

/** The inspector's controls, for the look format's part fields. */
function FieldControl({
  id,
  field,
  value,
  tokens,
  mode,
  onChange,
}: {
  id: string;
  field: PartField;
  value: unknown;
  tokens: Tokens;
  mode: ColorMode;
  onChange: (value: unknown) => void;
}) {
  const props = { id, tokens, mode, onChange };
  const tokenNames = (group: Record<string, unknown> | undefined, prefix: string) =>
    Object.keys(group ?? {}).map((name) => `${prefix}${name}`);
  const as = (control: FieldControl, shownValue: unknown = value) => (
    <Control
      {...props}
      field={{ key: field, label: field, description: "", defaultValue: undefined, ...control }}
      value={shownValue}
    />
  );
  switch (field) {
    case "fill":
    case "color":
      return as({ control: "color", gradient: false });
    case "radius":
      return as({ control: "radius" });
    case "opacity":
      return as({ control: "slider", min: 0, max: 1, step: 0.05 });
    case "typography":
      return as({ control: "select", options: tokenNames(tokens.typography, "$typography.") });
    case "shadow":
      return as({ control: "select", options: tokenNames(tokens.shadow, "$shadow.") });
    case "padding":
    case "gap":
      return (
        <SpacingSelect
          id={id}
          value={value}
          options={tokenNames(tokens.spacing, "$spacing.")}
          onChange={onChange}
        />
      );
    case "border": {
      const border = (value ?? {}) as { width?: number; color?: string };
      const width = border.width ?? 1;
      const color = border.color ?? "$color.border";
      return (
        <div className="ms:flex ms:flex-col ms:gap-1.5">
          <Control
            {...props}
            id={`${id}-width`}
            field={{
              key: "width",
              label: "width",
              description: "",
              defaultValue: 1,
              control: "number",
            }}
            value={width}
            onChange={(next) => onChange({ width: next, color })}
          />
          <Control
            {...props}
            id={id}
            field={{
              key: "color",
              label: "color",
              description: "",
              defaultValue: undefined,
              control: "color",
              gradient: false,
            }}
            value={color}
            onChange={(next) => onChange({ width, color: next })}
          />
        </div>
      );
    }
    default:
      return as({ control: "number" });
  }
}

/** Spacing tokens. A value set per side (or in pixels) shows as it is until one is picked. */
function SpacingSelect({
  id,
  value,
  options,
  onChange,
}: {
  id: string;
  value: unknown;
  options: string[];
  onChange: (value: unknown) => void;
}) {
  const current = typeof value === "string" && options.includes(value) ? value : "";
  return (
    <select
      id={id}
      value={current}
      onChange={(event) => onChange(event.target.value)}
      className={select}
    >
      {current === "" && (
        <option value="" disabled>
          {JSON.stringify(value)}
        </option>
      )}
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  );
}
