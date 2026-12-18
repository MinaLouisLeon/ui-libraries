import type { EffectDefinition } from "@mihawksolutions/core";
import type { PlaybackState } from "./playbackState";
import { SCRUB_MS, SPEEDS } from "./playbackState";

const button = "ms:rounded ms:border ms:px-2.5 ms:py-1 ms:text-[12px] ms:text-neutral-800";
const active = "ms:border-blue-600 ms:bg-blue-50 ms:text-blue-800";
const idle = "ms:border-neutral-300 ms:bg-white";

/**
 * The state bar: switch named states and force triggers on or off. Preview only, like playback:
 * the app sets an effect's state at run time.
 */
export function StateBar({
  definition,
  state,
  onState,
  engaged,
  onEngaged,
  hasTrigger,
}: {
  definition: EffectDefinition;
  state: string | undefined;
  onState: (state: string) => void;
  engaged: boolean | undefined;
  onEngaged: (engaged: boolean | undefined) => void;
  hasTrigger: boolean;
}) {
  if (definition.states.length === 0 && !hasTrigger) return null;
  return (
    <div
      className="ms:flex ms:flex-wrap ms:items-center ms:gap-1.5"
      role="group"
      aria-label="State"
    >
      {definition.states.length > 0 && (
        <>
          <span className="ms:mr-1 ms:text-[12px] ms:text-neutral-500">State</span>
          {definition.states.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={name === state}
              onClick={() => onState(name)}
              className={`${button} ${name === state ? active : idle}`}
            >
              {name}
            </button>
          ))}
        </>
      )}
      {hasTrigger && (
        <>
          <span className="ms:mr-1 ms:ml-3 ms:text-[12px] ms:text-neutral-500">Trigger</span>
          {(
            [
              ["Real", undefined],
              ["On", true],
              ["Off", false],
            ] as const
          ).map(([label, value]) => (
            <button
              key={label}
              type="button"
              aria-pressed={engaged === value}
              title={label === "Real" ? "Follow the pointer and focus" : undefined}
              onClick={() => onEngaged(value)}
              className={`${button} ${engaged === value ? active : idle}`}
            >
              {label}
            </button>
          ))}
        </>
      )}
    </div>
  );
}

export function Playback({
  playback,
  onChange,
}: {
  playback: PlaybackState;
  onChange: (next: PlaybackState) => void;
}) {
  const live = playback.time === undefined;
  const set = (next: Partial<PlaybackState>) => onChange({ ...playback, ...next });
  return (
    <div
      className="ms:flex ms:flex-wrap ms:items-center ms:gap-3"
      role="group"
      aria-label="Playback"
    >
      <button
        type="button"
        onClick={() =>
          set(live && playback.playing ? { playing: false } : { playing: true, time: undefined })
        }
        className={`${button} ${idle}`}
      >
        {live && playback.playing ? "Pause" : "Play"}
      </button>
      <label className="ms:flex ms:items-center ms:gap-2 ms:text-[12px] ms:text-neutral-600">
        Time
        <input
          type="range"
          min={0}
          max={SCRUB_MS}
          step={10}
          value={playback.time ?? 0}
          onChange={(event) => set({ time: Number(event.target.value), playing: false })}
          className="ms:w-40 ms:accent-blue-600"
        />
        <span className="ms:w-14 ms:tabular-nums">
          {live ? "live" : `${(playback.time ?? 0) / 1000}s`}
        </span>
      </label>
      <label className="ms:flex ms:items-center ms:gap-1.5 ms:text-[12px] ms:text-neutral-600">
        Speed
        <select
          value={playback.timeScale}
          onChange={(event) => set({ timeScale: Number(event.target.value) })}
          className={`${button} ${idle}`}
        >
          {SPEEDS.map((speed) => (
            <option key={speed} value={speed}>
              {speed}×
            </option>
          ))}
        </select>
      </label>
      <label className="ms:flex ms:items-center ms:gap-1.5 ms:text-[12px] ms:text-neutral-600">
        <input
          type="checkbox"
          checked={playback.reducedMotion}
          onChange={(event) => set({ reducedMotion: event.target.checked })}
          className="ms:accent-blue-600"
        />
        Reduced motion
      </label>
    </div>
  );
}
