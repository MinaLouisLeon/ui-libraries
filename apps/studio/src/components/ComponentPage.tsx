import type {
  ComponentDefinition,
  ComponentId,
  EffectRegistry,
  LookFile,
  Tokens,
} from "@mihawksolutions/core";
import { resolveColor } from "@mihawksolutions/core";
import { MihawkThemeProvider } from "@mihawksolutions/react";
import { Stage } from "../editor/Stage";
import { ComponentSample } from "./ComponentSample";
import type { ComponentStage } from "./componentStage";
import {
  kitNote,
  stageOptions,
  stageTokens,
  variantCombinations,
  variantLabel,
} from "./componentStage";
import { StageControls } from "./StageControls";
import { StylePanel } from "./StylePanel";

export type ComponentPageProps = {
  definition: ComponentDefinition & { id: ComponentId };
  stage: ComponentStage;
  onStage: (stage: ComponentStage) => void;
  projectTokens: Tokens | undefined;
  /** The open look: its overrides for this component show live, and the panel edits them. */
  look: LookFile;
  onLookChange: (look: LookFile) => void;
  /** The wrapper effects the panel offers. */
  registry: EffectRegistry;
};

/** One base component in every variant (each combination of the kit's axes), live. */
export function ComponentPage({
  definition,
  stage,
  onStage,
  projectTokens,
  look,
  onLookChange,
  registry,
}: ComponentPageProps) {
  const tokens = stageTokens(projectTokens, stage.kit);
  const muted = resolveColor("$color.textMuted", tokens, stage.mode);
  const variants = variantCombinations(definition.axes);
  const axes = Object.keys(definition.axes);
  const note = kitNote(definition, stage.kit);

  return (
    <div className="ms:flex ms:min-h-0 ms:flex-1">
      <section
        aria-label={`${definition.name} variants`}
        className="ms:flex ms:min-h-0 ms:min-w-0 ms:flex-1 ms:flex-col"
      >
        <div className="ms:flex ms:flex-wrap ms:items-center ms:gap-3 ms:border-b ms:border-neutral-200 ms:bg-white ms:px-4 ms:py-2">
          <div className="ms:mr-auto">
            <h2 className="ms:m-0 ms:text-[14px] ms:font-semibold ms:text-neutral-900">
              {definition.name}
            </h2>
            <p className="ms:m-0 ms:max-w-xl ms:text-[12px] ms:text-neutral-500">
              {definition.description}
              {axes.length > 0 && ` Variants: ${axes.join(" × ")}.`}
            </p>
            {note && <p className="ms:m-0 ms:text-[12px] ms:text-amber-800">{note}</p>}
          </div>
          <StageControls stage={stage} onStage={onStage} />
        </div>
        <MihawkThemeProvider
          {...(projectTokens ? { tokens: projectTokens } : {})}
          kit={stage.kit}
          mode={stage.mode}
          look={look}
        >
          <Stage options={stageOptions(stage)} tokens={tokens}>
            <ul
              aria-label="Variants"
              className="ms:m-0 ms:flex ms:list-none ms:flex-wrap ms:items-start ms:justify-center ms:gap-x-10 ms:gap-y-8 ms:p-0"
            >
              {variants.map((variant) => {
                const label = variantLabel(variant);
                return (
                  <li
                    key={label}
                    aria-label={label}
                    className="ms:flex ms:max-w-full ms:flex-col ms:items-center ms:gap-2"
                  >
                    <ComponentSample id={definition.id} variant={variant} />
                    <span
                      className="ms:font-mono ms:text-[11px]"
                      style={{ color: muted }}
                      data-testid="variant-label"
                    >
                      {label}
                    </span>
                  </li>
                );
              })}
            </ul>
          </Stage>
        </MihawkThemeProvider>
      </section>
      <StylePanel
        key={definition.id}
        definition={definition}
        kit={stage.kit}
        look={look}
        onLookChange={onLookChange}
        registry={registry}
        tokens={tokens}
        mode={stage.mode}
      />
    </div>
  );
}
