import type { EffectProps, ThinkingState } from "@mihawksolutions/core";
import {
  THINKING_LABELS,
  mixColors,
  resolveColor,
  thinkingFrame,
  thinkingIndicator,
} from "@mihawksolutions/core";
import { Canvas, Picture, Skia, createPicture } from "@shopify/react-native-skia";
import { useEffect, useMemo, useRef } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import { StyleSheet } from "react-native";
import {
  useDerivedValue,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
} from "react-native-reanimated";
import { useMihawkTheme } from "./theme";
import { useEffectParams } from "./useEffectParams";

export type ThinkingIndicatorProps = EffectProps<typeof thinkingIndicator> & {
  /** Text for screen readers. Defaults to the state's name ("Thinking", "Done", …). */
  label?: string;
  style?: StyleProp<ViewStyle>;
};

type Morph = { from: ThinkingState; start: number } | null;

/**
 * A small group of dots showing what an AI (or any slow task) is doing (Skia, UI thread).
 * With `time`, it shows that exact frame of the current state, with no morph (screenshots).
 * Paused in the middle of a morph, it holds the in-between frame.
 */
export function ThinkingIndicator(props: ThinkingIndicatorProps) {
  const { label, style, paused = false, time } = props;
  const params = useEffectParams(thinkingIndicator, props);
  const { tokens, mode } = useMihawkTheme();
  const reducedMotion = useReducedMotion();

  const colors = useMemo(
    () => [
      resolveColor(params.color, tokens, mode),
      resolveColor(params.doneColor, tokens, mode),
      resolveColor(params.errorColor, tokens, mode),
    ],
    [params.color, params.doneColor, params.errorColor, tokens, mode],
  );
  const motion = useMemo(
    () => ({
      state: params.state,
      dots: params.dots,
      dotSize: params.dotSize,
      speed: params.speed,
    }),
    [params.state, params.dots, params.dotSize, params.speed],
  );

  const clock = useSharedValue(0);
  const morph = useSharedValue<Morph>(null);
  const shownState = useRef<ThinkingState>(params.state);

  // Start a morph when the state changes. Skipped for still frames and reduced motion.
  useEffect(() => {
    if (shownState.current === params.state) return;
    const from = shownState.current;
    shownState.current = params.state;
    const instant = time !== undefined || reducedMotion || params.transition === 0;
    morph.set(instant ? null : { from, start: clock.get() });
  }, [params.state, params.transition, time, reducedMotion, morph, clock]);

  const running = time === undefined && !paused;
  const frameCallback = useFrameCallback((info) => {
    clock.set(clock.get() + Math.min(info.timeSincePreviousFrame ?? 0, 100));
  }, false);
  useEffect(() => {
    frameCallback.setActive(running);
  }, [frameCallback, running]);

  const size = params.size;
  const transitionMs = params.transition;
  const picture = useDerivedValue(() => {
    const now = time ?? clock.get();
    const current = time === undefined ? morph.get() : null;
    const progress = current ? (now - current.start) / Math.max(1, transitionMs) : 1;
    const dots = thinkingFrame(
      motion,
      now,
      current && progress < 1 ? { from: current.from, progress } : null,
      reducedMotion,
    );
    return createPicture(
      (canvas) => {
        const paint = Skia.Paint();
        paint.setAntiAlias(true);
        for (const dot of dots) {
          paint.setColor(Skia.Color(mixColors(colors, dot.tone, dot.alpha)));
          canvas.drawCircle(
            ((dot.x + 1) / 2) * size,
            ((dot.y + 1) / 2) * size,
            (dot.r * size) / 2,
            paint,
          );
        }
      },
      { width: size, height: size },
    );
  });

  return (
    <Canvas
      // One style object: on the web, Skia's Canvas hands its style straight to the DOM.
      style={StyleSheet.flatten([{ width: size, height: size }, style])}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label ?? THINKING_LABELS[params.state]}
      accessibilityLiveRegion="polite"
    >
      <Picture picture={picture} />
    </Canvas>
  );
}
