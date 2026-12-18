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
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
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
  const { children, className, style } = props;
  const params = useEffectParams(edgeLight, props);
  const { tokens } = useMihawkTheme();
  const radius = resolveRadius(params.radius, tokens);
  return (
    <div
      data-mihawk-effect="edge-light"
      className={className}
      style={{ position: "relative", display: "inline-block", borderRadius: radius, ...style }}
    >
      {children}
      <EdgeLightLayers {...props} />
    </div>
  );
}

export type EdgeLightLayersProps = Omit<EdgeLightProps, "children" | "className" | "style"> & {
  /** Corner radius in pixels, over the `radius` setting (a component's own radius). */
  cornerRadius?: number | undefined;
};

/**
 * The light alone, drawn over its parent element, which must be positioned. The trigger listens
 * on the component the parent belongs to (a checkbox's light is drawn round its box, but focus
 * goes to its hidden input), or on the parent itself. Used by EdgeLight and by base components
 * that a look gives an edge light.
 */
export function EdgeLightLayers(props: EdgeLightLayersProps) {
  const { paused = false, time, engaged: forced, cornerRadius } = props;
  const params = useEffectParams(edgeLight, props);
  const { tokens, mode } = useMihawkTheme();
  const reducedMotion = useReducedMotion();

  const hostRef = useRef<HTMLElement | null>(null);
  const ringRef = useRef<HTMLSpanElement>(null);
  const glowRef = useRef<HTMLSpanElement>(null);
  const glowRingRef = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    hostRef.current = ringRef.current?.parentElement ?? null;
  }, []);
  const onScreen = useOnScreen(hostRef);

  // How engaged the trigger is (0–1), eased towards its target in the frame loop.
  const [interacting, setInteracting] = useState(false);
  const target = forced ?? (params.trigger === "always" ? true : interacting);
  const engagedRef = useRef(target ? 1 : 0);

  const stops = useMemo(
    () => resolveStops(params.color, tokens, mode),
    [params.color, tokens, mode],
  );
  const radius = cornerRadius ?? resolveRadius(params.radius, tokens);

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

  // The trigger, on the whole component (focus events bubble from what is inside it).
  const trigger = params.trigger;
  useEffect(() => {
    const parent = hostRef.current;
    const host = parent?.closest("[data-mihawk-component], [data-mihawk-effect]") ?? parent;
    if (!host || forced !== undefined || trigger === "always") return;
    const on = () => setInteracting(true);
    const off = () => setInteracting(false);
    const events: [string, () => void][] =
      trigger === "hover"
        ? [
            ["pointerenter", on],
            ["pointerleave", off],
          ]
        : trigger === "focus"
          ? [
              ["focusin", on],
              ["focusout", off],
            ]
          : [
              ["pointerdown", on],
              ["pointerup", off],
              ["pointerleave", off],
              ["pointercancel", off],
            ];
    for (const [name, listener] of events) host.addEventListener(name, listener);
    return () => {
      for (const [name, listener] of events) host.removeEventListener(name, listener);
      setInteracting(false);
    };
  }, [trigger, forced]);

  const layer: CSSProperties = {
    position: "absolute",
    inset: 0,
    borderRadius: radius,
    pointerEvents: "none",
    boxSizing: "border-box",
  };

  return (
    <>
      {params.glow > 0 && (
        <span
          ref={glowRef}
          aria-hidden
          data-mihawk-layer="edge-light"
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
        data-mihawk-layer="edge-light"
        style={{ ...layer, padding: params.width, opacity: 0, ...ringMask }}
      />
    </>
  );
}
