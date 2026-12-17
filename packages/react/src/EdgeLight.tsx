import type { EffectProps } from "@mihawksolutions/core";
import {
  EDGE_LIGHT_ENGAGE_MS,
  edgeLight,
  edgeLightFrame,
  edgeLightStops,
  resolveRadius,
  resolveStops,
} from "@mihawksolutions/core";
import type { CSSProperties, ReactNode } from "react";
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { conicGradient } from "./gradient";
import { useMihawkTheme } from "./theme";
import { useEffectParams } from "./useEffectParams";
import { useFrameLoop, useOnScreen } from "./useFrameLoop";
import { useReducedMotion } from "./useReducedMotion";

export type EdgeLightProps = EffectProps<typeof edgeLight> & {
  children?: ReactNode;
  /**
   * Show the light as engaged (true) or not (false), whatever the pointer or focus does.
   * For the Studio and screenshots; leave unset in apps.
   */
  engaged?: boolean;
  className?: string;
  style?: CSSProperties;
};

// A ring: the element's padding box minus its content box.
const ringMask: CSSProperties = {
  mask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
  WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
  WebkitMaskComposite: "xor",
};

/** Wraps any element and draws a light along its edge. */
export function EdgeLight(props: EdgeLightProps) {
  const { children, className, style, paused = false, time, engaged: forced } = props;
  const params = useEffectParams(edgeLight, props);
  const { tokens, mode } = useMihawkTheme();
  const reducedMotion = useReducedMotion();

  const rootRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLSpanElement>(null);
  const glowRef = useRef<HTMLSpanElement>(null);
  const glowRingRef = useRef<HTMLSpanElement>(null);
  const onScreen = useOnScreen(rootRef);

  // How engaged the trigger is (0–1), eased towards its target in the frame loop.
  const [interacting, setInteracting] = useState(false);
  const target = forced ?? (params.trigger === "always" ? true : interacting);
  const engagedRef = useRef(target ? 1 : 0);

  const stops = useMemo(
    () => resolveStops(params.color, tokens, mode),
    [params.color, tokens, mode],
  );
  const radius = resolveRadius(params.radius, tokens);

  const draw = useCallback(
    (timeMs: number) => {
      const frame = edgeLightFrame(params, timeMs, engagedRef.current, reducedMotion);
      const background = conicGradient(frame.angle, edgeLightStops(frame, stops));
      if (ringRef.current) {
        ringRef.current.style.background = background;
        ringRef.current.style.opacity = String(frame.opacity);
      }
      if (glowRingRef.current) glowRingRef.current.style.background = background;
      if (glowRef.current) glowRef.current.style.opacity = String(frame.opacity * 0.9);
    },
    [params, stops, reducedMotion],
  );

  const still = time !== undefined || paused || !onScreen;
  const timeRef = useFrameLoop(!still, (timeMs, delta) => {
    const goal = target ? 1 : 0;
    const step = reducedMotion ? 1 : delta / EDGE_LIGHT_ENGAGE_MS;
    const current = engagedRef.current;
    engagedRef.current =
      goal > current ? Math.min(goal, current + step) : Math.max(goal, current - step);
    draw(timeMs);
  });

  // Draw before the browser paints: the first frame, still frames (a given time, paused) and
  // every change of settings. The frame loop draws the frames in between.
  useLayoutEffect(() => {
    if (time !== undefined) engagedRef.current = target ? 1 : 0;
    draw(time ?? timeRef.current);
  }, [draw, time, target, timeRef]);

  const trigger = params.trigger;
  const handlers =
    forced !== undefined || trigger === "always"
      ? {}
      : trigger === "hover"
        ? {
            onPointerEnter: () => setInteracting(true),
            onPointerLeave: () => setInteracting(false),
          }
        : trigger === "focus"
          ? { onFocus: () => setInteracting(true), onBlur: () => setInteracting(false) }
          : {
              onPointerDown: () => setInteracting(true),
              onPointerUp: () => setInteracting(false),
              onPointerLeave: () => setInteracting(false),
              onPointerCancel: () => setInteracting(false),
            };

  const layer: CSSProperties = {
    position: "absolute",
    inset: 0,
    borderRadius: radius,
    pointerEvents: "none",
    boxSizing: "border-box",
  };

  return (
    <div
      ref={rootRef}
      data-mihawk-effect="edge-light"
      className={className}
      style={{ position: "relative", display: "inline-block", borderRadius: radius, ...style }}
      {...handlers}
    >
      {children}
      {params.glow > 0 && (
        <span
          ref={glowRef}
          aria-hidden
          style={{ ...layer, filter: `blur(${params.glow}px)`, opacity: 0 }}
        >
          <span
            ref={glowRingRef}
            style={{ ...layer, padding: params.width + params.glow / 4, ...ringMask }}
          />
        </span>
      )}
      <span
        ref={ringRef}
        aria-hidden
        style={{ ...layer, padding: params.width, opacity: 0, ...ringMask }}
      />
    </div>
  );
}
