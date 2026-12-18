import type { EffectProps, LevelProps } from "@mihawksolutions/core";
import { resolveColor, resolveRadius, voiceGlow, voiceGlowFrame } from "@mihawksolutions/core";
import type { CSSProperties, ReactNode } from "react";
import { useCallback, useLayoutEffect, useRef } from "react";
import { useMihawkTheme } from "./theme";
import { useEffectParams } from "./useEffectParams";
import { useFrameLoop, useOnScreen } from "./useFrameLoop";
import { useReducedMotion } from "./useReducedMotion";
import { useShownLevel } from "./useShownLevel";

export type VoiceGlowProps = EffectProps<typeof voiceGlow> &
  LevelProps & {
    children?: ReactNode;
    className?: string;
    style?: CSSProperties;
  };

/**
 * Wraps any element and puts a soft glow round it that grows and brightens with `level` (a
 * microphone, a voice playing). Pass a getter (`useMicrophoneLevel`) to follow it every frame
 * without re-rendering. With reduced motion the glow only brightens and dims.
 */
export function VoiceGlow(props: VoiceGlowProps) {
  const { children, className, style, level, paused = false, time } = props;
  const params = useEffectParams(voiceGlow, props);
  const { tokens, mode } = useMihawkTheme();
  const reducedMotion = useReducedMotion();
  const shownLevel = useShownLevel(level, params);

  const rootRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLSpanElement>(null);
  const onScreen = useOnScreen(rootRef);
  const color = resolveColor(params.color, tokens, mode);
  const radius = resolveRadius(params.radius, tokens);

  const draw = useCallback(
    (value: number) => {
      const glow = glowRef.current;
      if (!glow) return;
      const frame = voiceGlowFrame(params, value, reducedMotion);
      glow.style.boxShadow = `0 0 ${frame.blur}px ${frame.grow}px ${color}`;
      glow.style.opacity = String(frame.opacity);
    },
    [params, color, reducedMotion],
  );

  const still = time !== undefined || paused || !onScreen;
  useFrameLoop(!still, (_, delta) => draw(shownLevel.step(delta)));

  // Still frames and every change of settings: draw before the browser paints.
  useLayoutEffect(() => {
    draw(time !== undefined ? shownLevel.hold() : shownLevel.current());
  });

  return (
    <div
      ref={rootRef}
      data-mihawk-effect="voice-glow"
      className={className}
      style={{
        position: "relative",
        display: "inline-block",
        borderRadius: radius,
        isolation: "isolate",
        ...style,
      }}
    >
      <span
        ref={glowRef}
        aria-hidden
        data-mihawk-layer="voice-glow"
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: radius,
          zIndex: -1,
          pointerEvents: "none",
          opacity: 0,
        }}
      />
      {children}
    </div>
  );
}
