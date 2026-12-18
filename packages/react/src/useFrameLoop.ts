import type { RefObject } from "react";
import { useEffect, useRef, useState } from "react";
import { useMihawkMotion } from "./motionContext";

/** True while the element is on screen (or when IntersectionObserver isn't available). */
export function useOnScreen(ref: RefObject<Element | null>): boolean {
  const [onScreen, setOnScreen] = useState(true);
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      if (entry) setOnScreen(entry.isIntersecting);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return onScreen;
}

/**
 * Calls `onFrame(timeMs, deltaMs)` every animation frame while `running`.
 * Time continues from where it stopped, so pausing and resuming doesn't jump. Time runs at the
 * `timeScale` of the nearest `MihawkMotionProvider` (1 without one).
 * Returns a ref holding the current animation time, for drawing a still frame.
 */
export function useFrameLoop(
  running: boolean,
  onFrame: (timeMs: number, deltaMs: number) => void,
): RefObject<number> {
  const timeRef = useRef(0);
  const callbackRef = useRef(onFrame);
  const { timeScale } = useMihawkMotion();
  const scaleRef = useRef(timeScale);
  useEffect(() => {
    callbackRef.current = onFrame;
    scaleRef.current = timeScale;
  });

  useEffect(() => {
    if (!running) return;
    let handle = 0;
    let last: number | undefined;
    const tick = (now: number) => {
      const delta = (last === undefined ? 0 : Math.min(now - last, 100)) * scaleRef.current;
      last = now;
      timeRef.current += delta;
      callbackRef.current(timeRef.current, delta);
      handle = requestAnimationFrame(tick);
    };
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  }, [running]);

  return timeRef;
}
