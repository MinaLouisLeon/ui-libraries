import type { EffectProps, Point, PointProps } from "@mihawksolutions/core";
import {
  SCREEN_WAVE_SWAP,
  resolveColor,
  screenWave,
  screenWaveFrame,
  screenWaveOrigin,
} from "@mihawksolutions/core";
import { Canvas, Path, Skia } from "@shopify/react-native-skia";
import type { ReactNode } from "react";
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import type {
  GestureResponderEvent,
  HostInstance,
  LayoutChangeEvent,
  StyleProp,
  ViewStyle,
} from "react-native";
import { I18nManager, StyleSheet, View } from "react-native";
import {
  useDerivedValue,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { useMihawkTheme } from "./theme";
import { useEffectParams } from "./useEffectParams";

export type ScreenWaveProps = EffectProps<typeof screenWave> &
  PointProps & {
    /** Which screen this is (a route, a step). A new value plays the wave to the new children. */
    screen: string | number;
    children?: ReactNode;
    /**
     * For still frames (`time`): the screen being left, shown before the swap. Live, the
     * previous screen is kept by the component itself.
     */
    previous?: ReactNode;
    style?: StyleProp<ViewStyle>;
  };

type Shown = { key: string | number; node: ReactNode };

/**
 * A transition between screens (Skia + Reanimated, UI thread). When `screen` changes, a wave of
 * colour grows from `point` until it covers the area, the children swap, and the colour clears
 * from the same point. Without `point` it starts where the user last touched inside it (the
 * touch's page position minus this view's position in the window), else at the `origin`
 * setting. Only one screen is mounted at a time; touches are blocked while the wave moves. A
 * change while it covers goes to the newest screen at the swap; a change while it clears starts
 * a new wave. The wave stays full until the new screen is committed.
 * Wrap the screen's viewport (a fixed height), not a long scrolling page. The old screen's
 * focused element goes away at the swap: moving focus into the new screen is the app's job.
 */
export function ScreenWave(props: ScreenWaveProps) {
  const { screen, children, previous, style, point, paused = false, time } = props;
  const params = useEffectParams(screenWave, props);
  const { tokens, mode } = useMihawkTheme();
  const reducedMotion = useReducedMotion();
  const color = resolveColor(params.color, tokens, mode);

  // The screen on show, kept with its last children so it stays up while the wave covers it.
  const [shown, setShown] = useState<Shown>({ key: screen, node: children });
  if (screen === shown.key && shown.node !== children) setShown({ key: screen, node: children });
  const [moving, setMoving] = useState(false);
  // Still frames (`time`) follow their props alone and never start a wave.
  if (screen !== shown.key && !moving && time === undefined) setMoving(true);

  const [size, setSize] = useState({ width: 0, height: 0 });
  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize((old) => (old.width === width && old.height === height ? old : { width, height }));
  };

  const rootRef = useRef<HostInstance>(null);
  const lastPress = useRef<Point | null>(null);
  const onTouchStart = (event: GestureResponderEvent) => {
    const { pageX, pageY } = event.nativeEvent;
    rootRef.current?.measureInWindow((x, y) => {
      lastPress.current = { x: pageX - x, y: pageY - y };
    });
  };

  const clock = useSharedValue(0);
  // When the live wave began (clock time), or −1; where it starts; what it has asked for.
  const start = useSharedValue(-1);
  const origin = useSharedValue<Point>({ x: 0, y: 0 });
  const swapAsked = useSharedValue(false);
  const endAsked = useSharedValue(false);
  // Whether the new screen is committed (the wave clears only then), and which wave this is.
  const swapDone = useSharedValue(true);
  const wave = useSharedValue(0);
  const duration = useSharedValue(params.duration);
  useEffect(() => {
    duration.set(params.duration);
  }, [duration, params.duration]);

  // The newest props and the shown key, for the swap and the end (JS thread).
  const latest = useRef({ screen, children, shownKey: shown.key });
  const swap = () => {
    const now = latest.current;
    if (now.shownKey !== now.screen) setShown({ key: now.screen, node: now.children });
  };
  const end = (id: number) => {
    // A newer wave may have started since this one asked to end.
    if (id !== wave.get()) return;
    start.set(-1);
    setMoving(false);
  };

  const running = moving && !paused && time === undefined;
  const frameCallback = useFrameCallback((info) => {
    const now = clock.get() + Math.min(info.timeSincePreviousFrame ?? 0, 100);
    clock.set(now);
    const began = start.get();
    if (began < 0) return;
    const progress = (now - began) / duration.get();
    if (progress >= SCREEN_WAVE_SWAP && !swapDone.get()) {
      // Hold the wave full until the new screen is committed, then clear.
      start.set(now - SCREEN_WAVE_SWAP * duration.get());
      if (!swapAsked.get()) {
        swapAsked.set(true);
        scheduleOnRN(swap);
      }
      return;
    }
    if (progress >= 1 && !endAsked.get()) {
      endAsked.set(true);
      scheduleOnRN(end, wave.get());
    }
  }, false);
  useEffect(() => {
    frameCallback.setActive(running);
  }, [frameCallback, running]);

  useLayoutEffect(() => {
    latest.current = { screen, children, shownKey: shown.key };
    if (screen === shown.key) {
      swapDone.set(true);
      return;
    }
    if (time !== undefined) return;
    // A new screen: start a wave, unless one is still covering (it will swap to the newest).
    const began = start.get();
    const progress = began < 0 ? 1 : (clock.get() - began) / duration.get();
    if (progress >= SCREEN_WAVE_SWAP) {
      origin.set(
        screenWaveOrigin(
          params.origin,
          size.width,
          size.height,
          I18nManager.isRTL,
          point ?? lastPress.current ?? undefined,
        ),
      );
      lastPress.current = null;
      swapAsked.set(false);
      endAsked.set(false);
      swapDone.set(false);
      wave.set(wave.get() + 1);
      start.set(clock.get());
    }
  });

  const still = time !== undefined;
  const stillOrigin = screenWaveOrigin(
    params.origin,
    size.width,
    size.height,
    I18nManager.isRTL,
    point,
  );
  const look = { direction: params.direction, easing: params.easing, wobble: params.wobble };
  const { width, height } = size;
  const frame = useDerivedValue(() => {
    const began = start.get();
    const progress =
      time !== undefined
        ? time / duration.get()
        : began < 0
          ? 0
          : (clock.get() - began) / duration.get();
    return screenWaveFrame(
      look,
      width,
      height,
      time !== undefined ? stillOrigin : origin.get(),
      progress,
      reducedMotion,
    );
  });
  const path = useDerivedValue(() => {
    const { mode: shape, outer, inner } = frame.get();
    const builder = Skia.PathBuilder.Make();
    if (shape === "fill") {
      builder.addRect(Skia.XYWHRect(0, 0, width, height));
    } else if (shape === "path") {
      for (const ring of [outer, inner]) {
        ring.forEach(([x, y], index) =>
          index === 0 ? builder.moveTo(x, y) : builder.lineTo(x, y),
        );
        if (ring.length > 0) builder.close();
      }
    }
    return builder.detach();
  });
  const opacity = useDerivedValue(() => frame.get().opacity);

  const content = still
    ? previous !== undefined && (time ?? 0) / params.duration < SCREEN_WAVE_SWAP
      ? { key: "previous", node: previous }
      : { key: screen, node: children }
    : screen === shown.key
      ? { key: screen, node: children }
      : shown;

  return (
    <View
      ref={rootRef}
      style={[styles.root, style]}
      onLayout={onLayout}
      onTouchStart={onTouchStart}
    >
      <Fragment key={String(content.key)}>{content.node}</Fragment>
      {(moving || still) && width > 0 && height > 0 && (
        // Blocks touches while the wave moves; a still frame lets them through.
        <View style={StyleSheet.absoluteFill} pointerEvents={moving ? "auto" : "none"}>
          {/* One style object: on the web, Skia's Canvas hands its style straight to the DOM. */}
          <Canvas style={{ width, height }}>
            <Path path={path} color={color} opacity={opacity} fillType="evenOdd" />
          </Canvas>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { position: "relative" },
});
