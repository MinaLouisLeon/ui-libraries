import type { EffectProps, LightDirection } from "@mihawksolutions/core";
import {
  MATERIAL_SKSL,
  approachLight,
  materialLight,
  materialSurface,
  materialUniforms,
  resolveColor,
  resolveRadius,
  tiltToLight,
} from "@mihawksolutions/core";
import type { SkRuntimeEffect } from "@shopify/react-native-skia";
import { Canvas, Fill, Shader, Skia } from "@shopify/react-native-skia";
import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import type { LayoutChangeEvent, StyleProp, ViewStyle } from "react-native";
import { PixelRatio, StyleSheet, View } from "react-native";
import type { SharedValue } from "react-native-reanimated";
import {
  SensorType,
  useAnimatedReaction,
  useAnimatedSensor,
  useDerivedValue,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
} from "react-native-reanimated";
import { useMihawkTheme } from "./theme";
import { useEffectParams } from "./useEffectParams";

export type MaterialSurfaceProps = EffectProps<typeof materialSurface> & {
  children?: ReactNode;
  /**
   * Where the light comes from (−1 to 1 on each axis), whatever the phone's tilt.
   * For the Studio and screenshots; leave unset in apps.
   */
  light?: LightDirection;
  style?: StyleProp<ViewStyle>;
};

let compiled: SkRuntimeEffect | null = null;
function materialEffect(): SkRuntimeEffect {
  if (!compiled) {
    compiled = Skia.RuntimeEffect.Make(MATERIAL_SKSL);
    if (!compiled) throw new Error("[mihawk-ui] The material shader failed to compile in Skia.");
  }
  return compiled;
}

/** Reads the rotation sensor into `target` while mounted. Mounted only while the light can move. */
function TiltSource({ target }: { target: SharedValue<LightDirection | null> }) {
  const sensor = useAnimatedSensor(SensorType.ROTATION, { interval: "auto" });
  useAnimatedReaction(
    () => sensor.sensor.get(),
    (rotation) => {
      target.set(tiltToLight(rotation.pitch, rotation.roll));
    },
  );
  useEffect(() => () => target.set(null), [target]);
  return null;
}

/**
 * Wraps any view and puts a material surface behind it (a Skia runtime shader on the UI thread).
 * The light follows the phone's tilt and drifts slowly on its own.
 */
export function MaterialSurface(props: MaterialSurfaceProps) {
  const { children, style } = props;
  const params = useEffectParams(materialSurface, props);
  const { tokens } = useMihawkTheme();
  const radius = resolveRadius(params.radius, tokens);
  return (
    <View style={[styles.root, { borderRadius: radius }, style]}>
      <MaterialSurfaceLayer {...props} />
      {children}
    </View>
  );
}

export type MaterialSurfaceLayerProps = Omit<MaterialSurfaceProps, "children" | "style"> & {
  /** Corner radius in pixels, over the `radius` setting (a component's own radius). */
  cornerRadius?: number | undefined;
};

/**
 * The surface alone, filling its parent view: put it first, behind the content. Used by
 * MaterialSurface and by base components that a look gives a material surface.
 */
export function MaterialSurfaceLayer(props: MaterialSurfaceLayerProps) {
  const { paused = false, time, light: forcedLight, cornerRadius } = props;
  const params = useEffectParams(materialSurface, props);
  const { tokens, mode } = useMihawkTheme();
  const reducedMotion = useReducedMotion();
  const effect = useMemo(() => materialEffect(), []);

  const [size, setSize] = useState({ width: 0, height: 0 });
  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize((old) => (old.width === width && old.height === height ? old : { width, height }));
  };

  const tint = resolveColor(params.tint, tokens, mode);
  const radius = cornerRadius ?? resolveRadius(params.radius, tokens);
  const motion = useMemo(
    () => ({
      material: params.material,
      tintAmount: params.tintAmount,
      reflection: params.reflection,
      rim: params.rim,
      response: params.response,
      speed: params.speed,
    }),
    [
      params.material,
      params.tintAmount,
      params.reflection,
      params.rim,
      params.response,
      params.speed,
    ],
  );

  const clock = useSharedValue(0);
  const tilt = useSharedValue<LightDirection | null>(null);
  const light = useSharedValue<LightDirection>(materialLight(motion, 0, null, reducedMotion));

  const running = time === undefined && !paused;
  const frameCallback = useFrameCallback((info) => {
    const delta = Math.min(info.timeSincePreviousFrame ?? 0, 100);
    clock.set(clock.get() + delta);
    const target = forcedLight ?? materialLight(motion, clock.get(), tilt.get(), reducedMotion);
    light.set(approachLight(light.get(), target, delta));
  }, false);
  useEffect(() => {
    frameCallback.setActive(running);
  }, [frameCallback, running]);

  const { width, height } = size;
  const pixelRatio = PixelRatio.get();
  const uniforms = useDerivedValue(() => {
    const now = time ?? clock.get();
    const lightNow =
      time !== undefined
        ? (forcedLight ?? materialLight(motion, time, null, reducedMotion))
        : light.get();
    return materialUniforms(motion, {
      width,
      height,
      pixelRatio,
      radius,
      timeMs: now,
      light: lightNow,
      tint,
    });
  });

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" onLayout={onLayout}>
      {running && !reducedMotion && !forcedLight && params.response > 0 && (
        <TiltSource target={tilt} />
      )}
      {width > 0 && height > 0 && (
        <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
          <Fill>
            <Shader source={effect} uniforms={uniforms} />
          </Fill>
        </Canvas>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { position: "relative", alignSelf: "flex-start" },
});
