import type { ColorMode, EffectDefinition, Tokens } from "@mihawksolutions/core";
import { useMemo, useState } from "react";
import { Control } from "./controls";
import { checkValue, inspectorFields } from "./fields";

export type InspectorProps = {
  definition: EffectDefinition;
  /** Every setting, defaults filled in. */
  params: Record<string, unknown>;
  /** Keys the look stores its own value for. */
  changed: ReadonlySet<string>;
  onSet: (key: string, value: unknown) => void;
  onReset: (key: string) => void;
  onResetAll: () => void;
  tokens: Tokens;
  mode: ColorMode;
};

/** Controls for every setting of an effect, built from its definition. */
export function Inspector(props: InspectorProps) {
  const { definition, params, changed, onSet, onReset, onResetAll, tokens, mode } = props;
  const fields = useMemo(() => inspectorFields(definition), [definition]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const setError = (key: string, message: string | undefined) =>
    setErrors((current) => {
      const rest = Object.fromEntries(Object.entries(current).filter(([name]) => name !== key));
      return message ? { ...rest, [key]: message } : rest;
    });

  return (
    <aside
      aria-label="Inspector"
      className="ms:flex ms:w-80 ms:shrink-0 ms:flex-col ms:overflow-y-auto ms:border-l ms:border-neutral-200 ms:bg-white"
    >
      <div className="ms:flex ms:items-center ms:justify-between ms:px-4 ms:pt-4 ms:pb-2">
        <h2 className="ms:m-0 ms:text-[13px] ms:font-semibold ms:text-neutral-900">Settings</h2>
        <button
          type="button"
          disabled={changed.size === 0}
          onClick={() => {
            setErrors({});
            onResetAll();
          }}
          className="ms:text-[12px] ms:text-blue-700 ms:disabled:text-neutral-400"
        >
          Reset all
        </button>
      </div>
      {fields.map((field) => {
        const id = `ms-field-${definition.id}-${field.key}`;
        const error = errors[field.key];
        const isChanged = changed.has(field.key);
        return (
          <div key={field.key} className="ms:flex ms:flex-col ms:gap-1.5 ms:px-4 ms:py-2.5">
            <div className="ms:flex ms:items-center ms:gap-1.5">
              <label htmlFor={id} className="ms:text-[12px] ms:font-medium ms:text-neutral-800">
                {field.label}
              </label>
              {isChanged && (
                <span
                  title="Changed from the default"
                  aria-label="changed"
                  className="ms:size-1.5 ms:rounded-full ms:bg-blue-600"
                />
              )}
              <span className="ms:flex-1" />
              {isChanged && (
                <button
                  type="button"
                  aria-label={`Reset ${field.label}`}
                  onClick={() => {
                    setError(field.key, undefined);
                    onReset(field.key);
                  }}
                  className="ms:text-[11px] ms:text-neutral-500 ms:hover:text-neutral-900"
                >
                  Reset
                </button>
              )}
            </div>
            <Control
              id={id}
              field={field}
              value={params[field.key]}
              tokens={tokens}
              mode={mode}
              onChange={(value) => {
                const message = checkValue(definition, field.key, value);
                setError(field.key, message);
                if (!message) onSet(field.key, value);
              }}
            />
            {error ? (
              <p role="alert" className="ms:m-0 ms:text-[12px] ms:text-red-700">
                {error}
              </p>
            ) : (
              <p className="ms:m-0 ms:text-[11px] ms:leading-snug ms:text-neutral-500">
                {field.description}
              </p>
            )}
          </div>
        );
      })}
    </aside>
  );
}
