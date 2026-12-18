import type { EffectProps, LevelProps } from "@mihawksolutions/core";
import {
  VOICE_RING_LABELS,
  followLevel,
  mixColors,
  readLevel,
  resolveColor,
  respondToLevel,
  voiceRing,
  voiceRingFrame,
} from "@mihawksolutions/core";
import { BlurMask, Canvas, Group, Path, Skia } from "@shopify/react-native-skia";
import { useEffect, useMemo } from "react";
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
import { useLevelSource } from "./useLevelSource";

export type VoiceRingProps = EffectProps<typeof voiceRing> &
  LevelProps & {
    /** Text for screen readers. Defaults to the state's name ("Listening", …). */
    label?: string;
    style?: StyleProp<ViewStyle>;
  };

/**
 * A ring whose outline moves with `level`: lively when listening, smooth waves when speaking,
 * a slow breath when idle, still when muted (Skia, UI thread). With reduced motion the outline
 * doesn't move on its own; the level only swells the ring.
 */
export function VoiceRing(props: VoiceRingProps) {
  const { label, style, level, paused = false, time } = props;
  const params = useEffectParams(voiceRing, props);
  const { tokens, mode } = useMihawkTheme();
  const reducedMotion = useReducedMotion();
  const colors = useMemo(
    () => [resolveColor(params.color, tokens, mode), resolveColor(params.mutedColor, tokens, mode)],
    [params.color, params.mutedColor, tokens, mode],
  );

  const source = useLevelSource(level);
  const response = useMemo(
    () => ({ sensitivity: params.sensitivity, attack: params.attack, release: params.release }),
    [params.sensitivity, params.attack, params.release],
  );
  const shown = useSharedValue(respondToLevel(readLevel(level), params.sensitivity));
  const clock = useSharedValue(0);

  const running = time === undefined && !paused;
  const frameCallback = useFrameCallback((info) => {
    const delta = Math.min(info.timeSincePreviousFrame ?? 0, 100);
    clock.set(clock.get() + delta);
    const target = respondToLevel(readLevel(source.get()), response.sensitivity);
    shown.set(followLevel(shown.get(), target, delta, response.attack, response.release));
  }, false);
  useEffect(() => {
    frameCallback.setActive(running);
  }, [frameCallback, running]);

  const motion = useMemo(
    () => ({ state: params.state, motion: params.motion, speed: params.speed }),
    [params.state, params.motion, params.speed],
  );
  const frame = useDerivedValue(() => {
    // With `time` (a still frame) the ring shows the level as it is, without smoothing.
    const value =
      time !== undefined
        ? respondToLevel(readLevel(source.get()), response.sensitivity)
        : shown.get();
    return voiceRingFrame(motion, value, time ?? clock.get(), reducedMotion);
  });

  const size = params.size;
  const half = size / 2;
  const path = useDerivedValue(() => {
    const outline = Skia.PathBuilder.Make();
    frame.get().points.forEach(([x, y], index) => {
      if (index === 0) outline.moveTo(half + x * half, half + y * half);
      else outline.lineTo(half + x * half, half + y * half);
    });
    return outline.close().detach();
  });
  const color = useDerivedValue(() => {
    const { muted, opacity } = frame.get();
    return mixColors(colors, [1 - muted, muted], opacity);
  });

  return (
    <Canvas
      // One style object: on the web, Skia's Canvas hands its style straight to the DOM.
      style={StyleSheet.flatten([{ width: size, height: size }, style])}
      accessible
      accessibilityRole="image"
      accessibilityLabel={label ?? VOICE_RING_LABELS[params.state]}
    >
      {params.glow > 0 && (
        <Group>
          <Path
            path={path}
            color={color}
            style="stroke"
            strokeWidth={params.thickness}
            strokeJoin="round"
          >
            <BlurMask blur={params.glow / 2} style="normal" />
          </Path>
        </Group>
      )}
      <Path
        path={path}
        color={color}
        style="stroke"
        strokeWidth={params.thickness}
        strokeJoin="round"
      />
    </Canvas>
  );
}
