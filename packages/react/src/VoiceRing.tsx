import type { EffectProps, LevelProps } from "@mihawksolutions/core";
import {
  VOICE_RING_LABELS,
  mixColors,
  resolveColor,
  voiceRing,
  voiceRingFrame,
} from "@mihawksolutions/core";
import type { CSSProperties } from "react";
import { useCallback, useLayoutEffect, useMemo, useRef } from "react";
import { useMihawkTheme } from "./theme";
import { useEffectParams } from "./useEffectParams";
import { useFrameLoop, useOnScreen } from "./useFrameLoop";
import { useReducedMotion } from "./useReducedMotion";
import { useShownLevel } from "./useShownLevel";

export type VoiceRingProps = EffectProps<typeof voiceRing> &
  LevelProps & {
    /** Text for screen readers. Defaults to the state's name ("Listening", …). */
    label?: string;
    className?: string;
    style?: CSSProperties;
  };

/**
 * A ring whose outline moves with `level`: lively when listening, smooth waves when speaking,
 * a slow breath when idle, still when muted (Canvas 2D). With reduced motion the outline doesn't
 * move on its own; the level only swells the ring.
 */
export function VoiceRing(props: VoiceRingProps) {
  const { label, className, style, level, paused = false, time } = props;
  const params = useEffectParams(voiceRing, props);
  const { tokens, mode } = useMihawkTheme();
  const reducedMotion = useReducedMotion();
  const shownLevel = useShownLevel(level, params);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onScreen = useOnScreen(canvasRef);
  const colors = useMemo(
    () => [resolveColor(params.color, tokens, mode), resolveColor(params.mutedColor, tokens, mode)],
    [params.color, params.mutedColor, tokens, mode],
  );

  const draw = useCallback(
    (timeMs: number, value: number) => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (!canvas || !ctx) return;
      const ratio = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
      const pixels = Math.round(params.size * ratio);
      if (canvas.width !== pixels) canvas.width = pixels;
      if (canvas.height !== pixels) canvas.height = pixels;
      const frame = voiceRingFrame(params, value, timeMs, reducedMotion);
      const half = pixels / 2;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, pixels, pixels);
      const color = mixColors(colors, [1 - frame.muted, frame.muted], frame.opacity);
      ctx.strokeStyle = color;
      ctx.lineWidth = params.thickness * ratio;
      ctx.lineJoin = "round";
      ctx.shadowColor = color;
      ctx.shadowBlur = params.glow * ratio;
      ctx.beginPath();
      frame.points.forEach(([x, y], index) => {
        const px = half + x * half;
        const py = half + y * half;
        if (index === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.stroke();
    },
    [params, colors, reducedMotion],
  );

  const still = time !== undefined || paused || !onScreen;
  const timeRef = useFrameLoop(!still, (timeMs, delta) => draw(timeMs, shownLevel.step(delta)));

  // Still frames and every change of settings: draw before the browser paints.
  useLayoutEffect(() => {
    draw(time ?? timeRef.current, time !== undefined ? shownLevel.hold() : shownLevel.current());
  });

  return (
    <canvas
      ref={canvasRef}
      data-mihawk-effect="voice-ring"
      data-state={params.state}
      role="img"
      aria-label={label ?? VOICE_RING_LABELS[params.state]}
      className={className}
      style={{ width: params.size, height: params.size, display: "inline-block", ...style }}
    />
  );
}
