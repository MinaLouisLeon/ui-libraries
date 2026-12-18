import type { EffectProps, ThinkingState, ThinkingTransition } from "@mihawksolutions/core";
import {
  THINKING_LABELS,
  mixColors,
  resolveColor,
  thinkingFrame,
  thinkingIndicator,
} from "@mihawksolutions/core";
import type { CSSProperties } from "react";
import { useCallback, useLayoutEffect, useMemo, useRef } from "react";
import { useMihawkTheme } from "./theme";
import { useEffectParams } from "./useEffectParams";
import { useFrameLoop, useOnScreen } from "./useFrameLoop";
import { useReducedMotion } from "./useReducedMotion";

export type ThinkingIndicatorProps = EffectProps<typeof thinkingIndicator> & {
  /** Text for screen readers. Defaults to the state's name ("Thinking", "Done", …). */
  label?: string;
  className?: string;
  style?: CSSProperties;
};

/**
 * A small group of dots showing what an AI (or any slow task) is doing.
 * With `time`, it shows that exact frame of the current state, with no morph (screenshots).
 * Paused in the middle of a morph, it holds the in-between frame.
 */
export function ThinkingIndicator(props: ThinkingIndicatorProps) {
  const { label, className, style, paused = false, time } = props;
  const params = useEffectParams(thinkingIndicator, props);
  const { tokens, mode } = useMihawkTheme();
  const reducedMotion = useReducedMotion();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onScreen = useOnScreen(canvasRef);

  const colors = useMemo(
    () => [
      resolveColor(params.color, tokens, mode),
      resolveColor(params.doneColor, tokens, mode),
      resolveColor(params.errorColor, tokens, mode),
    ],
    [params.color, params.doneColor, params.errorColor, tokens, mode],
  );

  const still = time !== undefined || paused || !onScreen;
  // The state change in progress: which state is being left, and when the morph started.
  const shownState = useRef<ThinkingState>(params.state);
  const morph = useRef<{ from: ThinkingState; start: number } | null>(null);

  const draw = useCallback(
    (timeMs: number, transition: ThinkingTransition | null) => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (!canvas || !ctx) return;
      const ratio = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
      const pixels = Math.round(params.size * ratio);
      if (canvas.width !== pixels) canvas.width = pixels;
      if (canvas.height !== pixels) canvas.height = pixels;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, pixels, pixels);
      ctx.scale(pixels / 2, pixels / 2);
      ctx.translate(1, 1);
      for (const dot of thinkingFrame(params, timeMs, transition, reducedMotion)) {
        ctx.fillStyle = mixColors(colors, dot.tone, dot.alpha);
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    [params, colors, reducedMotion],
  );

  const progressAt = useCallback(
    (timeMs: number): ThinkingTransition | null => {
      const current = morph.current;
      if (!current) return null;
      const progress = params.transition === 0 ? 1 : (timeMs - current.start) / params.transition;
      if (progress >= 1) {
        morph.current = null;
        return null;
      }
      return { from: current.from, progress };
    },
    [params.transition],
  );

  const timeRef = useFrameLoop(!still, (timeMs) => draw(timeMs, progressAt(timeMs)));

  // Start a morph when the state changes. Skipped for still frames and reduced motion.
  useLayoutEffect(() => {
    if (shownState.current === params.state) return;
    const from = shownState.current;
    shownState.current = params.state;
    if (time !== undefined || reducedMotion || params.transition === 0) {
      morph.current = null;
      return;
    }
    const inProgress = morph.current ? progressAt(timeRef.current) : null;
    // Interrupting a morph: start the new one from whichever state was more visible.
    const leaving = inProgress && inProgress.progress < 0.5 ? inProgress.from : from;
    morph.current = { from: leaving, start: timeRef.current };
  }, [params.state, params.transition, time, reducedMotion, progressAt, timeRef]);

  // Draw before the browser paints: first frame, still frames and every change of settings.
  useLayoutEffect(() => {
    const at = time ?? timeRef.current;
    draw(at, time !== undefined ? null : progressAt(at));
  }, [draw, progressAt, time, timeRef, params.state]);

  return (
    <canvas
      ref={canvasRef}
      data-mihawk-effect="thinking-indicator"
      data-state={params.state}
      role="status"
      aria-label={label ?? THINKING_LABELS[params.state]}
      className={className}
      style={{ width: params.size, height: params.size, display: "inline-block", ...style }}
    />
  );
}
