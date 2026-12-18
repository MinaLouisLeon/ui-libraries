import type { EffectProps } from "@mihawksolutions/core";
import {
  mixColors,
  resolveColor,
  resolveRadius,
  revealFrame,
  revealLoader,
  revealProgress,
} from "@mihawksolutions/core";
import { Canvas, Picture, Skia, createPicture } from "@shopify/react-native-skia";
import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import type { LayoutChangeEvent, StyleProp, ViewStyle } from "react-native";
import { StyleSheet, View } from "react-native";
import {
  useDerivedValue,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { useMihawkTheme } from "./theme";
import { useEffectParams } from "./useEffectParams";

export type RevealLoaderProps = EffectProps<typeof revealLoader> & {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * Covers its children with a moving placeholder while `state` is "loading", and resolves into
 * them when it becomes "revealed" (Skia, UI thread). Set "revealed" from the content's own load
 * event (an Image's `onLoad`). Already "revealed" on mount, it shows the content at once. With
 * `time` it shows that frame: of the loading animation, or of the reveal (time since it began).
 * The placeholder takes the content's size, so give content its size before it loads (an
 * Image's width and height).
 */
export function RevealLoader(props: RevealLoaderProps) {
  const { children, style, paused = false, time } = props;
  const params = useEffectParams(revealLoader, props);
  const { tokens, mode } = useMihawkTheme();
  const reducedMotion = useReducedMotion();
  const colors = useMemo(
    () => [resolveColor(params.color, tokens, mode), resolveColor(params.highlight, tokens, mode)],
    [params.color, params.highlight, tokens, mode],
  );
  const radius = resolveRadius(params.radius, tokens);

  const [size, setSize] = useState({ width: 0, height: 0 });
  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize((old) => (old.width === width && old.height === height ? old : { width, height }));
  };

  // Revealed on mount counts as finished: there is nothing to reveal. A new state starts over.
  const [finished, setFinished] = useState(params.state === "revealed");
  const [seenState, setSeenState] = useState(params.state);
  if (seenState !== params.state) {
    setSeenState(params.state);
    setFinished(false);
  }

  const clock = useSharedValue(0);
  // When the live reveal began (clock time), or −1 when there is none.
  const revealStart = useSharedValue(-1);
  const revealing = useSharedValue(params.state === "revealed");
  const duration = useSharedValue(params.duration);
  useEffect(() => {
    duration.set(params.duration);
  }, [duration, params.duration]);
  useEffect(() => {
    if (revealing.get() === (params.state === "revealed")) return;
    revealing.set(params.state === "revealed");
    revealStart.set(params.state === "revealed" ? clock.get() : -1);
  }, [params.state, revealing, revealStart, clock]);

  const finish = () => setFinished(true);
  const running = time === undefined && !paused && !finished;
  const frameCallback = useFrameCallback((info) => {
    const now = clock.get() + Math.min(info.timeSincePreviousFrame ?? 0, 100);
    clock.set(now);
    const start = revealStart.get();
    if (revealing.get() && (start < 0 || now - start >= duration.get())) scheduleOnRN(finish);
  }, false);
  useEffect(() => {
    frameCallback.setActive(running);
  }, [frameCallback, running]);

  const pattern = useMemo(
    () => ({
      pattern: params.pattern,
      cell: params.cell,
      direction: params.direction,
      speed: params.speed,
    }),
    [params.pattern, params.cell, params.direction, params.speed],
  );
  const state = params.state;
  const { width, height } = size;
  const picture = useDerivedValue(() => {
    const now = time ?? clock.get();
    const start = revealStart.get();
    const progress =
      time !== undefined
        ? revealProgress(state, time, duration.get())
        : state === "loading"
          ? 0
          : start < 0
            ? 0 // No start yet (only between a render and its effect): still covered.
            : revealProgress("revealed", now - start, duration.get());
    const frame = revealFrame(pattern, width, height, now, progress, reducedMotion);
    return createPicture(
      (canvas) => {
        const paint = Skia.Paint();
        const { cell, cols } = frame;
        frame.cover.forEach((cover, index) => {
          if (cover <= 0) return;
          const glow = frame.glow[index] ?? 0;
          paint.setColor(Skia.Color(mixColors(colors, [1 - glow, glow], cover)));
          const col = index % cols;
          const row = Math.floor(index / cols);
          // Edges on whole pixels: neighbours meet exactly, without gaps or darker overlaps.
          const left = Math.round(col * cell);
          const top = Math.round(row * cell);
          canvas.drawRect(
            Skia.XYWHRect(
              left,
              top,
              Math.round((col + 1) * cell) - left,
              Math.round((row + 1) * cell) - top,
            ),
            paint,
          );
        });
      },
      { width, height },
    );
  });

  const covering = !(finished && time === undefined) && width > 0 && height > 0;
  return (
    <View
      style={[styles.root, { borderRadius: radius }, style]}
      onLayout={onLayout}
      accessibilityState={{ busy: state === "loading" }}
    >
      {children}
      {covering && (
        <View
          style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: "hidden" }]}
          pointerEvents="none"
        >
          {/* One style object: on the web, Skia's Canvas hands its style straight to the DOM. */}
          <Canvas style={{ width, height }}>
            <Picture picture={picture} />
          </Canvas>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { position: "relative", alignSelf: "flex-start" },
});
