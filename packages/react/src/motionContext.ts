import { createContext, useContext } from "react";

/**
 * Preview controls for every animated component below a `MihawkMotionProvider`. Meant for tools
 * such as Mihawk Studio, not for apps: they change how a preview plays, never an effect's
 * settings.
 */
export type MihawkMotion = {
  /** Plays animations slower (< 1) or faster (> 1), including morphs and springs. Default 1. */
  timeScale: number;
  /** Overrides the system's reduced-motion setting. `undefined` follows the system. */
  reducedMotion: boolean | undefined;
};

export const MotionContext = createContext<MihawkMotion>({
  timeScale: 1,
  reducedMotion: undefined,
});

export function useMihawkMotion(): MihawkMotion {
  return useContext(MotionContext);
}
