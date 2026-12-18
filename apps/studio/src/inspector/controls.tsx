import type { Gradient, Tokens } from "@mihawksolutions/core";
import { resolveColor } from "@mihawksolutions/core";
import type { ColorMode } from "@mihawksolutions/core";
import { useState } from "react";
import type { FieldSpec } from "./fields";

/** Props of one control. `onChange` gets a candidate value; the inspector checks it. */
export type ControlProps<T = unknown> = {
  id: string;
  value: T;
  onChange: (value: unknown) => void;
  tokens: Tokens;
  mode: ColorMode;
};

const input =
  "ms:rounded ms:border ms:border-neutral-300 ms:bg-white ms:px-2 ms:py-1 ms:text-[13px] ms:text-neutral-900";

const round = (value: number, step: number) => {
  const digits = Math.max(0, -Math.floor(Math.log10(step)));
  return Number(value.toFixed(digits));
};

function Slider({
  id,
  value,
  onChange,
  min,
  max,
  step,
}: ControlProps<number> & { min: number; max: number; step: number }) {
  return (
    <div className="ms:flex ms:items-center ms:gap-2">
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(round(Number(event.target.value), step))}
        className="ms:min-w-0 ms:flex-1 ms:accent-blue-600"
      />
      <NumberInput value={value} onChange={onChange} step={step} label={`${id} value`} />
    </div>
  );
}

/** A number box that keeps what is typed until it is a number, so typing "0." works. */
function NumberInput({
  value,
  onChange,
  step,
  label,
  id,
}: {
  value: number;
  onChange: (value: unknown) => void;
  step?: number;
  label?: string;
  id?: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      id={id}
      aria-label={label}
      type="number"
      step={step ?? "any"}
      value={draft ?? String(value)}
      onChange={(event) => {
        setDraft(event.target.value);
        const number = Number(event.target.value);
        if (event.target.value !== "" && Number.isFinite(number)) onChange(number);
      }}
      onBlur={() => setDraft(null)}
      className={`${input} ms:w-16 ms:tabular-nums`}
    />
  );
}

function Select({
  id,
  value,
  onChange,
  options,
}: ControlProps<string> & { options: readonly string[] }) {
  if (options.length <= 4) {
    return (
      <div id={id} role="radiogroup" className="ms:flex ms:rounded ms:bg-neutral-100 ms:p-0.5">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={option === value}
            onClick={() => onChange(option)}
            className={`ms:flex-1 ms:rounded ms:px-2 ms:py-1 ms:text-[12px] ${
              option === value
                ? "ms:bg-white ms:font-medium ms:text-neutral-900 ms:shadow-sm"
                : "ms:text-neutral-600"
            }`}
          >
            {option}
          </button>
        ))}
      </div>
    );
  }
  return (
    <select
      id={id}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={input}
    >
      {options.map((option) => (
        <option key={option}>{option}</option>
      ))}
    </select>
  );
}

const CUSTOM = "__custom";

/** Token first: a list of the project's colours, then a raw colour. */
function ColorRefInput({ id, value, onChange, tokens, mode }: ControlProps<string>) {
  const isToken = value.startsWith("$color.");
  const raw = resolveColor(value, tokens, mode);
  const hex = /^#[0-9a-fA-F]{6}/.test(raw) ? raw.slice(0, 7) : "#000000";
  return (
    <div className="ms:flex ms:items-center ms:gap-1.5">
      <span
        aria-hidden
        className="ms:size-6 ms:shrink-0 ms:rounded ms:border ms:border-neutral-300"
        style={{ background: raw }}
      />
      <select
        id={id}
        aria-label={`${id} token`}
        value={isToken ? value : CUSTOM}
        onChange={(event) => onChange(event.target.value === CUSTOM ? hex : event.target.value)}
        className={`${input} ms:min-w-0 ms:flex-1`}
      >
        {Object.keys(tokens.color).map((name) => (
          <option key={name} value={`$color.${name}`}>
            {name}
          </option>
        ))}
        <option value={CUSTOM}>Custom colour</option>
      </select>
      {!isToken && (
        <>
          <input
            aria-label={`${id} colour`}
            type="color"
            value={hex}
            onChange={(event) => onChange(event.target.value.toUpperCase())}
            className="ms:size-6 ms:shrink-0 ms:cursor-pointer ms:border-0 ms:bg-transparent ms:p-0"
          />
          <TextInput label={`${id} hex`} value={value} onChange={onChange} width="ms:w-24" />
        </>
      )}
    </div>
  );
}

/** A text box that only reports when it loses focus or on Enter. */
function TextInput({
  value,
  onChange,
  label,
  width = "ms:w-full",
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  width?: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft !== null && draft !== value) onChange(draft.trim());
    setDraft(null);
  };
  return (
    <input
      aria-label={label}
      value={draft ?? value}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === "Enter") commit();
      }}
      className={`${input} ${width} ms:font-mono`}
    />
  );
}

const isGradient = (value: unknown): value is Gradient =>
  typeof value === "object" && value !== null && "stops" in value;

function GradientInput({ id, value, onChange, tokens, mode }: ControlProps<Gradient>) {
  const update = (next: Partial<Gradient>) => onChange({ ...value, ...next });
  const setStop = (index: number, stop: Partial<Gradient["stops"][number]>) =>
    update({ stops: value.stops.map((s, i) => (i === index ? { ...s, ...stop } : s)) });
  return (
    <div className="ms:flex ms:flex-col ms:gap-2">
      <div className="ms:flex ms:items-center ms:gap-2">
        <Select
          id={`${id}-type`}
          value={value.type}
          options={["linear", "radial", "conic"]}
          onChange={(type) => update({ type: type as Gradient["type"] })}
          tokens={tokens}
          mode={mode}
        />
        {value.type !== "radial" && (
          <NumberInput
            label={`${id} angle`}
            value={value.angle ?? 180}
            step={15}
            onChange={(angle) => update({ angle: angle as number })}
          />
        )}
      </div>
      {value.stops.map((stop, index) => (
        <div key={index} className="ms:flex ms:items-center ms:gap-1.5">
          <div className="ms:min-w-0 ms:flex-1">
            <ColorRefInput
              id={`${id}-stop-${index}`}
              value={stop.color}
              onChange={(color) => setStop(index, { color: color as string })}
              tokens={tokens}
              mode={mode}
            />
          </div>
          <NumberInput
            label={`${id} stop ${index + 1} position`}
            value={stop.position}
            step={0.05}
            onChange={(position) => setStop(index, { position: position as number })}
          />
          <button
            type="button"
            aria-label={`Remove stop ${index + 1}`}
            disabled={value.stops.length <= 2}
            onClick={() => update({ stops: value.stops.filter((_, i) => i !== index) })}
            className="ms:px-1 ms:text-neutral-500 ms:disabled:opacity-30"
          >
            ×
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() =>
          update({
            stops: [...value.stops, { color: value.stops.at(-1)?.color ?? "#FFFFFF", position: 1 }],
          })
        }
        className="ms:self-start ms:text-[12px] ms:text-blue-700"
      >
        + Add stop
      </button>
    </div>
  );
}

function ColorInput(props: ControlProps & { gradient: boolean }) {
  const { value, onChange, gradient, tokens, mode } = props;
  if (!gradient) return <ColorRefInput {...props} value={String(value)} />;
  const kind = isGradient(value) ? "Gradient" : "Colour";
  return (
    <div className="ms:flex ms:flex-col ms:gap-2">
      <Select
        id={`${props.id}-kind`}
        value={kind}
        options={["Colour", "Gradient"]}
        tokens={tokens}
        mode={mode}
        onChange={(next) => {
          if (next === kind) return;
          if (isGradient(value)) onChange(value.stops[0]?.color ?? "$color.primary");
          else
            onChange({
              type: "conic",
              stops: [
                { color: String(value), position: 0 },
                { color: "$color.primaryContainer", position: 1 },
              ],
            });
        }}
      />
      {isGradient(value) ? (
        <GradientInput {...props} value={value} />
      ) : (
        <ColorRefInput {...props} value={String(value)} />
      )}
    </div>
  );
}

function RadiusInput({ id, value, onChange, tokens }: ControlProps<string | number>) {
  const names = Object.keys(tokens.radius ?? {});
  const isToken = typeof value === "string";
  return (
    <div className="ms:flex ms:items-center ms:gap-1.5">
      <select
        id={id}
        value={isToken ? value : CUSTOM}
        onChange={(event) => onChange(event.target.value === CUSTOM ? 8 : event.target.value)}
        className={`${input} ms:min-w-0 ms:flex-1`}
      >
        {names.map((name) => (
          <option key={name} value={`$radius.${name}`}>
            {name} ({tokens.radius?.[name]}px)
          </option>
        ))}
        <option value={CUSTOM}>Custom</option>
      </select>
      {!isToken && (
        <NumberInput label={`${id} pixels`} value={value} step={1} onChange={onChange} />
      )}
    </div>
  );
}

function JsonInput({ id, value, onChange }: ControlProps) {
  const text = JSON.stringify(value);
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <textarea
        id={id}
        rows={2}
        value={draft ?? text}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => {
          if (draft === null) return;
          try {
            onChange(JSON.parse(draft));
            setDraft(null);
            setError(null);
          } catch {
            setError("Not valid JSON");
          }
        }}
        className={`${input} ms:w-full ms:font-mono`}
      />
      {error && <p className="ms:m-0 ms:text-[12px] ms:text-red-700">{error}</p>}
    </>
  );
}

/** The control for one field. */
export function Control({ field, ...props }: ControlProps & { field: FieldSpec }) {
  switch (field.control) {
    case "slider":
      return (
        <Slider
          {...props}
          value={Number(props.value)}
          min={field.min}
          max={field.max}
          step={field.step}
        />
      );
    case "number":
      return <NumberInput id={props.id} value={Number(props.value)} onChange={props.onChange} />;
    case "select":
      return <Select {...props} value={String(props.value)} options={field.options} />;
    case "toggle":
      return (
        <input
          id={props.id}
          type="checkbox"
          checked={props.value === true}
          onChange={(event) => props.onChange(event.target.checked)}
          className="ms:size-4 ms:accent-blue-600"
        />
      );
    case "color":
      return <ColorInput {...props} gradient={field.gradient} />;
    case "radius":
      return <RadiusInput {...props} value={props.value as string | number} />;
    case "json":
      return <JsonInput {...props} />;
  }
}
