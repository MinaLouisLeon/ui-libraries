import type { EffectProps, LevelProps } from "@mihawksolutions/core";
import {
  followLevel,
  readLevel,
  resolveColor,
  resolveRadius,
  respondToLevel,
  voiceGlow,
  voiceGlowFrame,
} from "@mihawksolutions/core";
import {
  BlurMask,
  Canvas,
  Group,
  RoundedRect,
  Skia,
  rrect,
  rect,
} from "@shopify/react-native-skia";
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
import { useMihawkTheme } from "./theme";
import { useEffectParams } from "./useEffectParams";
import { useLevelSource } from "./useLevelSource";

export type VoiceGlowProps = EffectProps<typeof voiceGlow> &
  LevelProps & {
    children?: ReactNode;
    style?: StyleProp<ViewStyle>;
  };

/**
 * Wraps any view and puts a soft glow round it that grows and brightens with `level` (Skia +
 * Reanimated, UI thread). Pass the microphone hook's `level` (a shared value) to follow it every
 * frame without re-rendering. With reduced motion the glow only brightens and dims.
 */
export function VoiceGlow(props: VoiceGlowProps) {
  const { children, style, level, paused = false, time } = props;
  const params = useEffectParams(voiceGlow, props);
  const { tokens, mode } = useMihawkTheme();
  const reducedMotion = useReducedMotion();
  const color = resolveColor(params.color, tokens, mode);
  const radius = resolveRadius(params.radius, tokens);

  const [size, setSize] = useState({ width: 0, height: 0 });
  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize((old) => (old.width === width && old.height === height ? old : { width, height }));
  };

  const source = useLevelSource(level);
  const response = useMemo(
    () => ({ sensitivity: params.sensitivity, attack: params.attack, release: params.release }),
    [params.sensitivity, params.attack, params.release],
  );
  const shown = useSharedValue(respondToLevel(readLevel(level), params.sensitivity));

  const running = time === undefined && !paused;
  const frameCallback = useFrameCallback((info) => {
    const delta = Math.min(info.timeSincePreviousFrame ?? 0, 100);
    const target = respondToLevel(readLevel(source.get()), response.sensitivity);
    shown.set(followLevel(shown.get(), target, delta, response.attack, response.release));
  }, false);
  useEffect(() => {
    frameCallback.setActive(running);
  }, [frameCallback, running]);

  const look = useMemo(
    () => ({ spread: params.spread, intensity: params.intensity, idle: params.idle }),
    [params.spread, params.intensity, params.idle],
  );
  const frame = useDerivedValue(() => {
    // With `time` (a still frame) the glow shows the level as it is, without smoothing.
    const value =
      time !== undefined
        ? respondToLevel(readLevel(source.get()), response.sensitivity)
        : shown.get();
    return voiceGlowFrame(look, value, reducedMotion);
  });

  const { width, height } = size;
  // The canvas reaches past the view by `margin` so the glow isn't cut off at the edges.
  const margin = Math.ceil(params.spread * 1.6);
  const corner = Math.min(radius, Math.min(width, height) / 2);
  const glowShape = useDerivedValue(() => {
    const { grow } = frame.get();
    return rrect(
      rect(margin - grow, margin - grow, width + grow * 2, height + grow * 2),
      corner + grow,
      corner + grow,
    );
  });
  // Like a CSS box-shadow, the glow is only outside the view, never under it.
  const hole = useMemo(
    () => Skia.RRectXY(Skia.XYWHRect(margin, margin, width, height), corner, corner),
    [margin, width, height, corner],
  );
  const blur = useDerivedValue(() => Math.max(0.01, frame.get().blur / 2));
  const opacity = useDerivedValue(() => frame.get().opacity);

  return (
    <View style={[styles.root, { borderRadius: radius }, style]} onLayout={onLayout}>
      {width > 0 && height > 0 && (
        <Canvas
          style={{
            position: "absolute",
            left: -margin,
            top: -margin,
            width: width + margin * 2,
            height: height + margin * 2,
          }}
          pointerEvents="none"
        >
          <Group clip={hole} invertClip opacity={opacity}>
            <RoundedRect rect={glowShape} color={color}>
              <BlurMask blur={blur} style="normal" />
            </RoundedRect>
          </Group>
        </Canvas>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { position: "relative", alignSelf: "flex-start" },
});
