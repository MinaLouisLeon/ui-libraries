import type {
  ColorMode,
  EffectDefinition,
  EffectRegistry,
  LookFile,
  Tokens,
} from "@mihawksolutions/core";
import { resolveColor } from "@mihawksolutions/core";
import { MihawkMotionProvider, MihawkThemeProvider } from "@mihawksolutions/react";
import { useState } from "react";
import { Playback } from "../editor/Playback";
import type { PlaybackState } from "../editor/playbackState";
import { DEFAULT_PLAYBACK } from "../editor/playbackState";
import { labelFor } from "../inspector/fields";
import { copyEffectSettings, effectParams, emptyLook, storedParams } from "../looks/ops";
import type { SavedLook } from "../looks/useLookLibrary";
import { EffectPreview } from "../previews/EffectPreview";

export const MIN_VERSIONS = 2;
export const MAX_VERSIONS = 4;

/** A version is the open look, a saved look (by id), or the effect's plain defaults. */
type VersionKey = "open" | "defaults" | `saved:${string}`;
type Version = { key: VersionKey; label: string; look: LookFile };

const select =
  "ms:rounded ms:border ms:border-neutral-300 ms:bg-white ms:px-2 ms:py-1 ms:text-[12px] ms:text-neutral-800";
const button =
  "ms:rounded ms:border ms:border-neutral-300 ms:bg-white ms:px-2.5 ms:py-1 ms:text-[12px] ms:text-neutral-800 ms:hover:bg-neutral-50 ms:disabled:opacity-50";

const showValue = (value: unknown) =>
  typeof value === "string" || typeof value === "number" || typeof value === "boolean"
    ? String(value)
    : JSON.stringify(value);

export type CompareProps = {
  registry: EffectRegistry;
  definition: EffectDefinition;
  onEffect: (effectId: string) => void;
  look: LookFile;
  saved: readonly SavedLook[];
  tokens: Tokens;
  onLookChange: (look: LookFile) => void;
};

/**
 * Two to four versions of one effect side by side, playing in step, to choose between. A
 * version's settings can be taken into the open look.
 */
export function Compare({
  registry,
  definition,
  onEffect,
  look,
  saved,
  tokens,
  onLookChange,
}: CompareProps) {
  const versions: Version[] = [
    { key: "open", label: `Open look (${look.name})`, look },
    ...saved.flatMap((entry): Version[] =>
      entry.look ? [{ key: `saved:${entry.id}`, label: entry.look.name, look: entry.look }] : [],
    ),
    { key: "defaults", label: "Defaults", look: emptyLook("Defaults") },
  ];
  const [chosen, setChosen] = useState<VersionKey[]>(() => [
    "open",
    versions[1]?.key ?? "defaults",
  ]);
  const [mode, setMode] = useState<ColorMode>("light");
  const [playback, setPlayback] = useState<PlaybackState>(DEFAULT_PLAYBACK);

  // A saved look deleted elsewhere falls back to the defaults.
  const columns = chosen.map(
    (key) => versions.find((version) => version.key === key) ?? versions.at(-1),
  ) as Version[];
  const stored = columns.map((column) => storedParams(column.look, definition.id));
  const keys = [...new Set(stored.flatMap((params) => Object.keys(params)))];
  const differs = (key: string) =>
    new Set(columns.map((column) => JSON.stringify(effectParams(column.look, definition)[key])))
      .size > 1;
  const background = resolveColor("$color.background", tokens, mode);

  const setColumn = (index: number, key: VersionKey) =>
    setChosen(chosen.map((other, at) => (at === index ? key : other)));

  return (
    <div className="ms:flex ms:min-h-0 ms:flex-1 ms:flex-col">
      <div className="ms:flex ms:flex-wrap ms:items-center ms:gap-3 ms:border-b ms:border-neutral-200 ms:bg-white ms:px-4 ms:py-2">
        <label className="ms:flex ms:items-center ms:gap-1.5 ms:text-[12px] ms:text-neutral-600">
          Effect
          <select
            value={definition.id}
            onChange={(event) => onEffect(event.target.value)}
            className={select}
          >
            {registry.list().map((effect) => (
              <option key={effect.id} value={effect.id}>
                {effect.name}
              </option>
            ))}
          </select>
        </label>
        <label className="ms:flex ms:items-center ms:gap-1.5 ms:text-[12px] ms:text-neutral-600">
          Mode
          <select
            value={mode}
            onChange={(event) => setMode(event.target.value as ColorMode)}
            className={select}
          >
            <option value="light">light</option>
            <option value="dark">dark</option>
          </select>
        </label>
        <button
          type="button"
          className={button}
          disabled={chosen.length >= MAX_VERSIONS}
          onClick={() => setChosen([...chosen, "defaults"])}
        >
          + Add version
        </button>
        <div className="ms:ml-auto">
          <Playback playback={playback} onChange={setPlayback} />
        </div>
      </div>
      <MihawkThemeProvider tokens={tokens} mode={mode}>
        <MihawkMotionProvider
          timeScale={playback.timeScale}
          reducedMotion={playback.reducedMotion || undefined}
        >
          <ul
            aria-label="Versions"
            className="ms:m-0 ms:grid ms:min-h-0 ms:flex-1 ms:list-none ms:gap-px ms:overflow-y-auto ms:bg-neutral-200 ms:p-0"
            style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` }}
          >
            {columns.map((column, index) => (
              <li
                key={index}
                aria-label={`Version ${index + 1}`}
                className="ms:flex ms:min-w-0 ms:flex-col ms:bg-white"
              >
                <div className="ms:flex ms:items-center ms:gap-1.5 ms:border-b ms:border-neutral-200 ms:px-3 ms:py-2">
                  <select
                    aria-label={`Version ${index + 1} look`}
                    value={column.key}
                    onChange={(event) => setColumn(index, event.target.value as VersionKey)}
                    className={`${select} ms:min-w-0 ms:flex-1`}
                  >
                    {versions.map((version) => (
                      <option key={version.key} value={version.key}>
                        {version.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    aria-label={`Remove version ${index + 1}`}
                    className={button}
                    disabled={chosen.length <= MIN_VERSIONS}
                    onClick={() => setChosen(chosen.filter((_, at) => at !== index))}
                  >
                    ×
                  </button>
                </div>
                <div
                  data-testid={`version-${index + 1}`}
                  className="ms:flex ms:h-64 ms:items-center ms:justify-center"
                  style={{ background }}
                >
                  <EffectPreview
                    effectId={definition.id}
                    params={effectParams(column.look, definition)}
                    paused={!playback.playing}
                    time={playback.time}
                    engaged={true}
                    size="tile"
                  />
                </div>
                <div className="ms:flex ms:flex-1 ms:flex-col ms:gap-2 ms:p-3">
                  {keys.length === 0 ? (
                    <p className="ms:m-0 ms:text-[12px] ms:text-neutral-500">
                      All versions use the defaults.
                    </p>
                  ) : (
                    <dl className="ms:m-0 ms:grid ms:grid-cols-[auto_1fr] ms:gap-x-3 ms:gap-y-0.5 ms:text-[12px]">
                      {keys.map((key) => (
                        <div key={key} className="ms:contents">
                          <dt
                            className={
                              differs(key)
                                ? "ms:font-medium ms:text-neutral-900"
                                : "ms:text-neutral-500"
                            }
                          >
                            {labelFor(key)}
                          </dt>
                          <dd className="ms:m-0 ms:truncate ms:text-neutral-700">
                            {key in (stored[index] ?? {})
                              ? showValue(stored[index]?.[key])
                              : "default"}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  {column.key !== "open" && (
                    <button
                      type="button"
                      className={`${button} ms:self-start`}
                      onClick={() =>
                        onLookChange(copyEffectSettings(look, column.look, definition.id))
                      }
                    >
                      Use these settings
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </MihawkMotionProvider>
      </MihawkThemeProvider>
    </div>
  );
}
