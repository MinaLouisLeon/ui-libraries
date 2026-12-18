import { useSyncExternalStore } from "react";
import { useMihawkMotion } from "./motionContext";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void): () => void {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

const getSnapshot = () =>
  typeof window !== "undefined" && !!window.matchMedia && window.matchMedia(QUERY).matches;

/**
 * True when the user asked the system for less motion. Every animated component checks it.
 * A `MihawkMotionProvider` with `reducedMotion` set overrides the system (Studio previews).
 */
export function useReducedMotion(): boolean {
  const system = useSyncExternalStore(subscribe, getSnapshot, () => false);
  return useMihawkMotion().reducedMotion ?? system;
}
