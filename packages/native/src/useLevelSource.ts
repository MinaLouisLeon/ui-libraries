import type { LevelInput } from "@mihawksolutions/core";
import { readLevel } from "@mihawksolutions/core";
import { useEffect } from "react";
import type { SharedValue } from "react-native-reanimated";
import { isSharedValue, useSharedValue } from "react-native-reanimated";

/**
 * A voice effect's `level` as a shared value the UI thread can read every frame. A shared value
 * (the microphone hook's `level`) is used as it is; a number is copied in when it changes; any
 * other `{ get() }` is a JS function, which the UI thread can't call, so it is read on the JS
 * thread each frame and copied in.
 */
export function useLevelSource(level: LevelInput | undefined): SharedValue<number> {
  const copy = useSharedValue(readLevel(isSharedValue(level) ? undefined : level));
  const shared = isSharedValue<number>(level) ? level : null;
  const getter = typeof level === "object" && !shared ? level : null;
  const value = typeof level === "number" ? level : undefined;

  useEffect(() => {
    if (!getter) {
      copy.set(readLevel(value));
      return;
    }
    let frame = requestAnimationFrame(function poll() {
      copy.set(readLevel(getter));
      frame = requestAnimationFrame(poll);
    });
    return () => cancelAnimationFrame(frame);
  }, [copy, getter, value]);

  return shared ?? copy;
}
