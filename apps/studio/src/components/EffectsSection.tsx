import type {
  ColorMode,
  ComponentDefinition,
  EffectDefinition,
  EffectRegistry,
  LookFile,
  Tokens,
} from "@mihawksolutions/core";
import { resolveParams } from "@mihawksolutions/core";
import type { ReactNode } from "react";
import { useState } from "react";
import { Control } from "../inspector/controls";
import { inspectorFields } from "../inspector/fields";
import type { When } from "../looks/ops";
import {
  addComponentEffect,
  overrideEffects,
  removeComponentEffect,
  resetComponentEffectParam,
  setComponentEffectParam,
} from "../looks/ops";

export type EffectsSectionProps = {
  definition: ComponentDefinition;
  when: When;
  look: LookFile;
  onLookChange: (look: LookFile) => void;
  registry: EffectRegistry;
  tokens: Tokens;
  mode: ColorMode;
};

const select =
  "ms:rounded ms:border ms:border-neutral-300 ms:bg-white ms:px-2 ms:py-1 ms:text-[12px] ms:text-neutral-800";

/** The corner radius follows the component's own, so the effect's setting isn't offered. */
const fieldsFor = (effect: EffectDefinition) =>
  inspectorFields(effect).filter((field) => field.key !== "radius");

/** Wrapper effects on the variants `when` matches: add, set up and remove them. */
export function EffectsSection(props: EffectsSectionProps) {
  const { definition, when, look, onLookChange, registry, tokens, mode } = props;
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const uses = overrideEffects(look, definition.id, when);
  const wrappers = registry.list().filter((effect) => effect.kind === "wrapper");
  const addable = wrappers.filter((effect) => !uses.some((use) => use.effect === effect.id));

  if (definition.id === "tab-bar" && "active" in when) {
    return (
      <Section>
        <p className="ms:m-0 ms:text-[12px] ms:leading-snug ms:text-neutral-500">
          Effects go round the whole tab bar: set “active” to any to add them.
        </p>
      </Section>
    );
  }

  return (
    <Section>
      {uses.length === 0 && <p className="ms:m-0 ms:text-[12px] ms:text-neutral-500">None.</p>}
      {uses.map((use) => {
        const effect = registry.get(use.effect);
        if (!effect) return null;
        const stored = use.params ?? {};
        const params = resolveParams(effect, stored) as Record<string, unknown>;
        return (
          <section
            key={use.effect}
            aria-label={effect.name}
            className="ms:flex ms:flex-col ms:rounded ms:border ms:border-neutral-200"
          >
            <div className="ms:flex ms:items-center ms:justify-between ms:px-3 ms:py-2">
              <h4 className="ms:m-0 ms:text-[12px] ms:font-semibold ms:text-neutral-900">
                {effect.name}
              </h4>
              <button
                type="button"
                aria-label={`Remove ${effect.name}`}
                onClick={() =>
                  onLookChange(removeComponentEffect(look, definition.id, when, effect.id))
                }
                className="ms:text-[11px] ms:text-neutral-500 ms:hover:text-neutral-900"
              >
                Remove
              </button>
            </div>
            {fieldsFor(effect).map((field) => {
              const id = `ms-effect-${definition.id}-${effect.id}-${field.key}`;
              const errorKey = `${effect.id}.${field.key}`;
              const isChanged = field.key in stored;
              return (
                <div key={field.key} className="ms:flex ms:flex-col ms:gap-1.5 ms:px-3 ms:py-2">
                  <div className="ms:flex ms:items-center ms:gap-1.5">
                    <label htmlFor={id} className="ms:text-[12px] ms:text-neutral-800">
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
                        aria-label={`Reset ${effect.name} ${field.label}`}
                        onClick={() => {
                          setErrors((current) => ({ ...current, [errorKey]: undefined }));
                          onLookChange(
                            resetComponentEffectParam(
                              look,
                              definition.id,
                              when,
                              effect.id,
                              field.key,
                            ),
                          );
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
                      try {
                        onLookChange(
                          setComponentEffectParam(
                            look,
                            definition.id,
                            when,
                            effect,
                            field.key,
                            value,
                          ),
                        );
                        setErrors((current) => ({ ...current, [errorKey]: undefined }));
                      } catch (error) {
                        setErrors((current) => ({
                          ...current,
                          [errorKey]: (error as Error).message,
                        }));
                      }
                    }}
                  />
                  {errors[errorKey] && (
                    <p role="alert" className="ms:m-0 ms:text-[12px] ms:text-red-700">
                      {errors[errorKey]}
                    </p>
                  )}
                </div>
              );
            })}
          </section>
        );
      })}
      {addable.length > 0 && (
        <label className="ms:flex ms:items-center ms:justify-between ms:gap-2 ms:text-[12px] ms:text-neutral-600">
          Add an effect
          <select
            value=""
            onChange={(event) => {
              const effect = registry.get(event.target.value);
              if (effect) onLookChange(addComponentEffect(look, definition.id, when, effect));
            }}
            className={select}
          >
            <option value="" disabled>
              Choose…
            </option>
            {addable.map((effect) => (
              <option key={effect.id} value={effect.id}>
                {effect.name}
              </option>
            ))}
          </select>
        </label>
      )}
    </Section>
  );
}

function Section({ children }: { children: ReactNode }) {
  return (
    <div className="ms:flex ms:flex-col ms:gap-2 ms:border-t ms:border-neutral-200 ms:px-4 ms:py-3">
      <h3 className="ms:m-0 ms:text-[12px] ms:font-medium ms:text-neutral-800">Effects</h3>
      <p className="ms:m-0 ms:text-[11px] ms:leading-snug ms:text-neutral-500">
        Drawn on the variants chosen above, with the component’s own corners.
      </p>
      {children}
    </div>
  );
}
