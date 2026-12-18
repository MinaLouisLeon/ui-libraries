import type { LevelInput } from "@mihawksolutions/core";
import { useMicrophoneLevel } from "@mihawksolutions/react";
import { useState } from "react";

/** Where a voice effect's level comes from in the editor. Preview only: never saved in a look. */
export type LevelSource = "voice" | "slider" | "microphone";

const SOURCES: readonly [LevelSource, string][] = [
  ["voice", "Made-up voice"],
  ["slider", "Slider"],
  ["microphone", "Microphone"],
];

const button = "ms:rounded ms:border ms:px-2.5 ms:py-1 ms:text-[12px] ms:text-neutral-800";
const active = "ms:border-blue-600 ms:bg-blue-50 ms:text-blue-800";
const idle = "ms:border-neutral-300 ms:bg-white";

const MICROPHONE_NOTES = {
  off: "",
  starting: "Asking for the microphone…",
  on: "Listening",
  denied: "The browser didn't allow the microphone.",
  error: "The microphone didn't start.",
} as const;

/**
 * The level a voice effect previews, and the bar that picks it: a made-up voice (unset, the
 * preview's own), a slider, or the microphone (asked for only when chosen).
 */
export function useLevelInput() {
  const [source, setSource] = useState<LevelSource>("voice");
  const [value, setValue] = useState(0.6);
  const microphone = useMicrophoneLevel();

  const choose = (next: LevelSource) => {
    if (next === source) return;
    if (source === "microphone") microphone.stop();
    // Started from the click, so the browser allows audio.
    if (next === "microphone") void microphone.start();
    setSource(next);
  };

  const level: LevelInput | undefined =
    source === "slider" ? value : source === "microphone" ? microphone.level : undefined;

  const bar = (
    <div
      className="ms:flex ms:flex-wrap ms:items-center ms:gap-1.5"
      role="group"
      aria-label="Level"
    >
      <span className="ms:mr-1 ms:text-[12px] ms:text-neutral-500">Level</span>
      {SOURCES.map(([name, label]) => (
        <button
          key={name}
          type="button"
          aria-pressed={name === source}
          onClick={() => choose(name)}
          className={`${button} ${name === source ? active : idle}`}
        >
          {label}
        </button>
      ))}
      {source === "slider" && (
        <div className="ms:ml-2 ms:flex ms:items-center ms:gap-2 ms:text-[12px] ms:text-neutral-600">
          <input
            type="range"
            aria-label="Level value"
            min={0}
            max={1}
            step={0.01}
            value={value}
            onChange={(event) => setValue(Number(event.target.value))}
            className="ms:w-40 ms:accent-blue-600"
          />
          <span className="ms:w-10 ms:tabular-nums">{value.toFixed(2)}</span>
        </div>
      )}
      {source === "microphone" && (
        <span role="status" className="ms:ml-2 ms:text-[12px] ms:text-neutral-500">
          {MICROPHONE_NOTES[microphone.status]}
        </span>
      )}
    </div>
  );

  return { level, bar };
}
