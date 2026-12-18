import type {
  EffectProps,
  LiquidItemGeometry,
  SpringPreset,
  SpringSegment,
} from "@mihawksolutions/core";
import {
  LIQUID_ALPHA_MATRIX,
  liquidBlur,
  liquidDelay,
  liquidGroup,
  liquidItemFrame,
  liquidSigma,
  liquidSpring,
  resolveColor,
  restingSegment,
  retarget,
  segmentAt,
  segmentSettled,
} from "@mihawksolutions/core";
import { Blur, Canvas, ColorMatrix, Group, Paint, RoundedRect } from "@shopify/react-native-skia";
import type { ReactElement, ReactNode } from "react";
import { Children, isValidElement, useEffect, useMemo, useRef, useState } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import { StyleSheet, View } from "react-native";
import type { SharedValue } from "react-native-reanimated";
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { useMihawkTheme } from "./theme";
import { useEffectParams } from "./useEffectParams";

export type LiquidItemProps = LiquidItemGeometry & {
  /** Content drawn crisp on top of the liquid (an icon, a label, a pressable). */
  children?: ReactNode;
};

/**
 * One item of a LiquidGroup. Must be a direct child of LiquidGroup; it draws nothing by itself.
 * Positions are relative to the group's centre.
 */
export function LiquidItem(props: LiquidItemProps): null {
  void props;
  return null;
}

export type LiquidGroupProps = EffectProps<typeof liquidGroup> & {
  /** LiquidItem elements (direct children). */
  children?: ReactNode;
  /**
   * The group's box. Make it cover every place its items move to: Android doesn't deliver
   * touches to children outside their parent's bounds.
   */
  width: number;
  height: number;
  style?: StyleProp<ViewStyle>;
};

const goalOf = (state: string) => (state === "open" ? 1 : 0);

function itemGeometry(props: LiquidItemProps): LiquidItemGeometry {
  const { x, y, closedX, closedY, width, height, radius, closedScale } = props;
  return { x, y, closedX, closedY, width, height, radius, closedScale } as LiquidItemGeometry;
}

/** The items' numbers, as a value that only changes when one of them does. */
function useItemGeometry(items: readonly ReactElement<LiquidItemProps>[]): LiquidItemGeometry[] {
  const key = JSON.stringify(items.map((item) => itemGeometry(item.props)));
  return useMemo(() => JSON.parse(key) as LiquidItemGeometry[], [key]);
}

type Motion = {
  index: number;
  item: LiquidItemGeometry;
  segments: SharedValue<SpringSegment[]>;
  clock: SharedValue<number>;
  time: number | undefined;
  goal: number;
  preset: SpringPreset;
  speed: number;
};

/** Where item `index` is now (UI thread). */
function useItemFrame({ index, item, segments, clock, time, goal, preset, speed }: Motion) {
  return useDerivedValue(() => {
    const segment = segments.get()[index];
    const progress =
      time !== undefined || !segment ? goal : segmentAt(segment, clock.get(), preset, speed).value;
    return liquidItemFrame(item, progress);
  });
}

function Blob(props: Motion & { centerX: number; centerY: number; fill: string }) {
  const frame = useItemFrame(props);
  const x = useDerivedValue(() => props.centerX + frame.get().x - frame.get().width / 2);
  const y = useDerivedValue(() => props.centerY + frame.get().y - frame.get().height / 2);
  const width = useDerivedValue(() => frame.get().width);
  const height = useDerivedValue(() => frame.get().height);
  const r = useDerivedValue(() => frame.get().radius);
  return <RoundedRect x={x} y={y} width={width} height={height} r={r} color={props.fill} />;
}

function Content(props: Motion & { children: ReactNode }) {
  const frame = useItemFrame(props);
  const animated = useAnimatedStyle(() => {
    const f = frame.get();
    return {
      opacity: f.contentOpacity,
      transform: [{ translateX: f.x }, { translateY: f.y }],
    };
  });
  return (
    <Animated.View style={[styles.content, animated]} pointerEvents="box-none">
      {props.children}
    </Animated.View>
  );
}

/**
 * Items that melt together when close and spring between closed and open places (Skia layer
 * with blur + alpha threshold, on the UI thread). Item content stays crisp above it.
 * With `time`, items sit at their targets. Paused mid-motion, the in-between frame holds.
 */
export function LiquidGroup(props: LiquidGroupProps) {
  const { children, width, height, style, paused = false, time } = props;
  const params = useEffectParams(liquidGroup, props);
  const { tokens, mode } = useMihawkTheme();
  const reducedMotion = useReducedMotion();

  const items = Children.toArray(children).filter(
    (child): child is ReactElement<LiquidItemProps> =>
      isValidElement(child) && child.type === LiquidItem,
  );
  const geometry = useItemGeometry(items);
  const fill = resolveColor(params.fill, tokens, mode);
  const sigma = liquidSigma(liquidBlur(params.blur, geometry));
  const preset = liquidSpring(params.motion);
  const goal = goalOf(params.state);

  const clock = useSharedValue(0);
  // One spring chain per item (0 closed, 1 open). Starts at rest: nothing flies in on mount.
  const segments = useSharedValue<SpringSegment[]>(geometry.map(() => restingSegment(goal)));
  const shownState = useRef(params.state);
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    const count = geometry.length;
    const chains = segments.get().slice(0, count);
    while (chains.length < count) chains.push(restingSegment(goal));
    if (shownState.current !== params.state) {
      shownState.current = params.state;
      const now = clock.get();
      const instant = reducedMotion || time !== undefined;
      for (let index = 0; index < count; index++) {
        const chain = chains[index] ?? restingSegment(goal);
        chains[index] = instant
          ? restingSegment(goal)
          : retarget(
              chain,
              now,
              liquidDelay(index, count, goal === 1, params.stagger),
              goal,
              preset,
              params.speed,
            );
      }
      setMoving(!instant);
    }
    segments.set(chains);
  }, [
    params.state,
    params.stagger,
    params.speed,
    geometry.length,
    goal,
    preset,
    reducedMotion,
    time,
    clock,
    segments,
  ]);

  const speed = params.speed;
  const stop = () => setMoving(false);
  const frameCallback = useFrameCallback((info) => {
    const now = clock.get() + Math.min(info.timeSincePreviousFrame ?? 0, 100);
    clock.set(now);
    if (segments.get().every((segment) => segmentSettled(segment, now, preset, speed))) {
      scheduleOnRN(stop);
    }
  }, false);
  useEffect(() => {
    frameCallback.setActive(moving && !paused && time === undefined);
  }, [frameCallback, moving, paused, time]);

  const motion = (index: number, item: LiquidItemGeometry): Motion => ({
    index,
    item,
    segments,
    clock,
    time,
    goal,
    preset,
    speed,
  });

  return (
    <View style={[{ width, height }, style]}>
      <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
        <Group
          layer={
            <Paint>
              <Blur blur={sigma} />
              <ColorMatrix matrix={[...LIQUID_ALPHA_MATRIX]} />
            </Paint>
          }
        >
          {geometry.map((item, index) => (
            <Blob
              key={items[index]?.key ?? index}
              {...motion(index, item)}
              centerX={width / 2}
              centerY={height / 2}
              fill={fill}
            />
          ))}
        </Group>
      </Canvas>
      {geometry.map((item, index) => (
        <View key={items[index]?.key ?? index} style={styles.centre} pointerEvents="box-none">
          <Content {...motion(index, item)}>{items[index]?.props.children}</Content>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  centre: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  content: { alignItems: "center", justifyContent: "center" },
});
