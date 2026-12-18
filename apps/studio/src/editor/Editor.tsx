import type { EffectDefinition, LookFile, Tokens } from "@mihawksolutions/core";
import { MihawkMotionProvider, MihawkThemeProvider } from "@mihawksolutions/react";
import { useState } from "react";
import { Inspector } from "../inspector/Inspector";
import { effectParams, resetEffect, resetParam, setParam, storedParams } from "../looks/ops";
import { EffectPreview } from "../previews/EffectPreview";
import { useLevelInput } from "./LevelBar";
import { Playback, StateBar } from "./Playback";
import type { PlaybackState } from "./playbackState";
import { DEFAULT_PLAYBACK } from "./playbackState";
import { Stage } from "./Stage";
import type { StageOptions } from "./stageOptions";
import { BACKGROUNDS, DEFAULT_STAGE, PLACEMENTS, WIDTHS } from "./stageOptions";

export type EditorProps = {
  definition: EffectDefinition;
  look: LookFile;
  onLookChange: (look: LookFile) => void;
  tokens: Tokens;
};

const select =
  "ms:rounded ms:border ms:border-neutral-300 ms:bg-white ms:px-2 ms:py-1 ms:text-[12px] ms:text-neutral-800";

function Option<K extends keyof StageOptions>({
  label,
  name,
  options,
  stage,
  onStage,
}: {
  label: string;
  name: K;
  options: readonly StageOptions[K][];
  stage: StageOptions;
  onStage: (stage: StageOptions) => void;
}) {
  return (
    <label className="ms:flex ms:items-center ms:gap-1.5 ms:text-[12px] ms:text-neutral-600">
      {label}
      <select
        value={String(stage[name])}
        onChange={(event) =>
          onStage({
            ...stage,
            [name]: options.find((option) => String(option) === event.target.value),
          })
        }
        className={select}
      >
        {options.map((option) => (
          <option key={String(option)} value={String(option)}>
            {String(option)}
          </option>
        ))}
      </select>
    </label>
  );
}

/** One effect, large: stage in the middle, state and playback below, settings on the right. */
export function Editor({ definition, look, onLookChange, tokens }: EditorProps) {
  const [stage, setStage] = useState<StageOptions>(DEFAULT_STAGE);
  const [playback, setPlayback] = useState<PlaybackState>(DEFAULT_PLAYBACK);
  const [state, setState] = useState<string | undefined>(() => {
    const initial = (definition.defaults as Record<string, unknown>)["state"];
    return typeof initial === "string" ? initial : definition.states[0];
  });
  const [engaged, setEngaged] = useState<boolean | undefined>(undefined);
  const levelInput = useLevelInput();
  const hasLevel = definition.inputs.includes("level");

  const params: Record<string, unknown> = effectParams(look, definition);
  const changed = new Set(Object.keys(storedParams(look, definition.id)));
  // The state bar's choice wins over the stored state: states are previewed, not saved.
  const previewParams = state !== undefined && "state" in params ? { ...params, state } : params;
  const hasTrigger = "trigger" in params && params["trigger"] !== "always";

  return (
    <div className="ms:flex ms:min-h-0 ms:flex-1">
      <section
        aria-label={`${definition.name} editor`}
        className="ms:flex ms:min-w-0 ms:flex-1 ms:flex-col"
      >
        <div className="ms:flex ms:flex-wrap ms:items-center ms:gap-3 ms:border-b ms:border-neutral-200 ms:bg-white ms:px-4 ms:py-2">
          <div className="ms:mr-auto">
            <h2 className="ms:m-0 ms:text-[14px] ms:font-semibold ms:text-neutral-900">
              {definition.name}
            </h2>
            <p className="ms:m-0 ms:max-w-xl ms:text-[12px] ms:text-neutral-500">
              {definition.description}
            </p>
          </div>
          <Option
            label="Mode"
            name="mode"
            options={["light", "dark"]}
            stage={stage}
            onStage={setStage}
          />
          <Option
            label="Background"
            name="background"
            options={BACKGROUNDS}
            stage={stage}
            onStage={setStage}
          />
          <Option
            label="Width"
            name="width"
            options={Object.keys(WIDTHS) as StageOptions["width"][]}
            stage={stage}
            onStage={setStage}
          />
          <Option
            label="Place"
            name="placement"
            options={PLACEMENTS}
            stage={stage}
            onStage={setStage}
          />
          <label className="ms:flex ms:items-center ms:gap-1.5 ms:text-[12px] ms:text-neutral-600">
            <input
              type="checkbox"
              checked={stage.rtl}
              onChange={(event) => setStage({ ...stage, rtl: event.target.checked })}
              className="ms:accent-blue-600"
            />
            RTL
          </label>
        </div>
        <MihawkThemeProvider tokens={tokens} mode={stage.mode}>
          <MihawkMotionProvider
            timeScale={playback.timeScale}
            reducedMotion={playback.reducedMotion || undefined}
          >
            <Stage options={stage} tokens={tokens}>
              <EffectPreview
                effectId={definition.id}
                params={previewParams}
                paused={!playback.playing}
                time={playback.time}
                engaged={engaged}
                size="stage"
                level={hasLevel ? levelInput.level : undefined}
              />
            </Stage>
          </MihawkMotionProvider>
        </MihawkThemeProvider>
        <div className="ms:flex ms:flex-col ms:gap-2 ms:border-t ms:border-neutral-200 ms:bg-white ms:px-4 ms:py-2.5">
          <StateBar
            definition={definition}
            state={state}
            onState={setState}
            engaged={engaged}
            onEngaged={setEngaged}
            hasTrigger={hasTrigger}
          />
          {hasLevel && levelInput.bar}
          <Playback playback={playback} onChange={setPlayback} />
        </div>
      </section>
      <Inspector
        definition={definition}
        params={params}
        changed={changed}
        tokens={tokens}
        mode={stage.mode}
        onSet={(key, value) => onLookChange(setParam(look, definition, key, value))}
        onReset={(key) => onLookChange(resetParam(look, definition, key))}
        onResetAll={() => onLookChange(resetEffect(look, definition))}
      />
    </div>
  );
}
