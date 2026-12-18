import type { EffectProps } from "@mihawksolutions/core";
import {
  EDGE_LIGHT_ENGAGE_MS,
  edgeLight,
  edgeLightFrame,
  edgeLightStops,
  resolveRadius,
  resolveStops,
} from "@mihawksolutions/core";
import {
  BlurMask,
  Canvas,
  Group,
  RoundedRect,
  SweepGradient,
  vec,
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

export type EdgeLightProps = EffectProps<typeof edgeLight> & {
  children?: ReactNode;
  /**
   * Show the light as engaged (true) or not (false), whatever touch or pointer does.
   * For the Studio and screenshots; leave unset in apps.
   */
  engaged?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * Wraps any view and draws a light along its edge (Skia + Reanimated, UI thread).
 * Triggers on native: "hover" follows the pointer (iPad, Android with a mouse), "press" follows
 * touch. Phones have no focus ring, so "focus" only follows the `engaged` prop.
 */
export function EdgeLight(props: EdgeLightProps) {
  const { children, style, engaged: forced } = props;
  const params = useEffectParams(edgeLight, props);
  const { tokens } = useMihawkTheme();
  const radius = resolveRadius(params.radius, tokens);
  const [interacting, setInteracting] = useState(false);

  const touch =
    forced !== undefined || params.trigger === "always"
      ? {}
      : params.trigger === "hover"
        ? {
            onPointerEnter: () => setInteracting(true),
            onPointerLeave: () => setInteracting(false),
          }
        : params.trigger === "press"
          ? {
              onTouchStart: () => setInteracting(true),
              onTouchEnd: () => setInteracting(false),
              onTouchCancel: () => setInteracting(false),
            }
          : {};

  return (
    <View style={[styles.root, { borderRadius: radius }, style]} {...touch}>
      {children}
      <EdgeLightLayers {...props} engaged={forced ?? (interacting || undefined)} />
    </View>
  );
}

export type EdgeLightLayersProps = Omit<EdgeLightProps, "children" | "style" | "engaged"> & {
  /** Lit (true) or not (false); unset follows the "always" trigger alone. */
  engaged?: boolean | undefined;
  /** Corner radius in pixels, over the `radius` setting (a component's own radius). */
  cornerRadius?: number | undefined;
};

/**
 * The light alone, filling its parent view (put it last, over the content). Lit while `engaged`
 * or with the "always" trigger; the parent passes `engaged` for the other triggers. Used by
 * EdgeLight and by base components that a look gives an edge light.
 */
export function EdgeLightLayers(props: EdgeLightLayersProps) {
  const { paused = false, time, engaged: forced, cornerRadius } = props;
  const params = useEffectParams(edgeLight, props);
  const { tokens, mode } = useMihawkTheme();
  const reducedMotion = useReducedMotion();

  const [size, setSize] = useState({ width: 0, height: 0 });
  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize((old) => (old.width === width && old.height === height ? old : { width, height }));
  };

  const target = forced ?? params.trigger === "always";

  const stops = useMemo(
    () => resolveStops(params.color, tokens, mode),
    [params.color, tokens, mode],
  );
  const radius = cornerRadius ?? resolveRadius(params.radius, tokens);

  const clock = useSharedValue(0);
  const engaged = useSharedValue(target ? 1 : 0);
  const goal = useSharedValue(target ? 1 : 0);
  useEffect(() => {
    goal.set(target ? 1 : 0);
    if (time !== undefined || reducedMotion) engaged.set(target ? 1 : 0);
  }, [target, time, reducedMotion, goal, engaged]);

  const running = time === undefined && !paused;
  const frameCallback = useFrameCallback((info) => {
    const delta = Math.min(info.timeSincePreviousFrame ?? 0, 100);
    clock.set(clock.get() + delta);
    const step = delta / EDGE_LIGHT_ENGAGE_MS;
    const want = goal.get();
    const now = engaged.get();
    engaged.set(want > now ? Math.min(want, now + step) : Math.max(want, now - step));
  }, false);
  useEffect(() => {
    frameCallback.setActive(running);
  }, [frameCallback, running]);

  const motion = useMemo(
    () => ({
      mode: params.mode,
      length: params.length,
      speed: params.speed,
      intensity: params.intensity,
    }),
    [params.mode, params.length, params.speed, params.intensity],
  );
  const frame = useDerivedValue(() =>
    edgeLightFrame(motion, time ?? clock.get(), engaged.get(), reducedMotion),
  );
  const gradient = useDerivedValue(() => edgeLightStops(frame.get(), stops));
  const colors = useDerivedValue(() => gradient.get().map((stop) => stop.color));
  const positions = useDerivedValue(() => gradient.get().map((stop) => stop.position));
  // CSS conic gradients start at the top; Skia sweep gradients start at 3 o'clock.
  const rotation = useDerivedValue(() => [{ rotate: ((frame.get().angle - 90) * Math.PI) / 180 }]);
  const opacity = useDerivedValue(() => frame.get().opacity);
  const glowOpacity = useDerivedValue(() => frame.get().opacity * 0.9);

  const { width, height } = size;
  const inset = params.width / 2;
  // The canvas reaches past the view by `margin` so the glow isn't cut off at the edges.
  const margin = Math.ceil(params.glow * 2);
  const center = vec(margin + width / 2, margin + height / 2);
  const ring = {
    x: margin + inset,
    y: margin + inset,
    width: Math.max(0, width - params.width),
    height: Math.max(0, height - params.width),
    r: Math.max(0, Math.min(radius, Math.min(width, height) / 2) - inset),
  };

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" onLayout={onLayout}>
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
          {params.glow > 0 && (
            <Group opacity={glowOpacity}>
              <RoundedRect {...ring} style="stroke" strokeWidth={params.width + params.glow / 4}>
                <SweepGradient
                  c={center}
                  colors={colors}
                  positions={positions}
                  transform={rotation}
                  origin={center}
                />
                <BlurMask blur={params.glow / 2} style="normal" />
              </RoundedRect>
            </Group>
          )}
          <Group opacity={opacity}>
            <RoundedRect {...ring} style="stroke" strokeWidth={params.width}>
              <SweepGradient
                c={center}
                colors={colors}
                positions={positions}
                transform={rotation}
                origin={center}
              />
            </RoundedRect>
          </Group>
        </Canvas>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { position: "relative", alignSelf: "flex-start" },
});
