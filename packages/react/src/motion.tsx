import type { ReactNode } from "react";
import { useMemo } from "react";
import type { MihawkMotion } from "./motionContext";
import { MotionContext } from "./motionContext";

/** Slows, speeds up or reduces the motion of every Mihawk UI component below it (previews). */
export function MihawkMotionProvider({
  timeScale = 1,
  reducedMotion,
  children,
}: Partial<MihawkMotion> & { children: ReactNode }) {
  const value = useMemo(
    () => ({ timeScale: Math.max(0, timeScale), reducedMotion }),
    [timeScale, reducedMotion],
  );
  return <MotionContext.Provider value={value}>{children}</MotionContext.Provider>;
}
