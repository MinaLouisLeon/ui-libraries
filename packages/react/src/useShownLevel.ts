import type { LevelInput } from "@mihawksolutions/core";
import { followLevel, readLevel, respondToLevel } from "@mihawksolutions/core";
import { useLayoutEffect, useRef } from "react";

type Response = { sensitivity: number; attack: number; release: number };

/**
 * The level a voice effect shows, smoothed like a meter. `target()` reads the input now (a
 * number prop, or a getter read every frame without re-rendering) shaped by `sensitivity`;
 * `step(delta)` moves the shown level towards it in the frame loop; `current()` is the shown
 * level now; `hold()` shows the target as it is (still frames, `time`).
 */
export function useShownLevel(level: LevelInput | undefined, response: Response) {
  const input = useRef(level);
  const settings = useRef(response);
  // A layout effect, so a component's own layout effects (still frames) after it see the new input.
  useLayoutEffect(() => {
    input.current = level;
    settings.current = response;
  });
  const shown = useRef(respondToLevel(readLevel(level), response.sensitivity));
  const target = () => respondToLevel(readLevel(input.current), settings.current.sensitivity);
  const step = (deltaMs: number) => {
    const { attack, release } = settings.current;
    shown.current = followLevel(shown.current, target(), deltaMs, attack, release);
    return shown.current;
  };
  const current = () => shown.current;
  const hold = () => {
    shown.current = target();
    return shown.current;
  };
  return { current, hold, step };
}
