import type { EffectProps, Point, PointProps } from "@mihawksolutions/core";
import {
  SCREEN_WAVE_SWAP,
  resolveColor,
  screenWave,
  screenWaveFrame,
  screenWaveOrigin,
} from "@mihawksolutions/core";
import type { CSSProperties, ReactNode } from "react";
import { Fragment, useCallback, useLayoutEffect, useRef, useState } from "react";
import { useMihawkTheme } from "./theme";
import { useEffectParams } from "./useEffectParams";
import { useFrameLoop } from "./useFrameLoop";
import { useReducedMotion } from "./useReducedMotion";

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
    className?: string;
    style?: CSSProperties;
  };

type Shown = { key: string | number; node: ReactNode };

/**
 * A transition between screens (Canvas 2D). When `screen` changes, a wave of colour grows from
 * `point` until it covers the area, the children swap, and the colour clears from the same
 * point. Without `point` it starts where the user last pressed inside it (the pointer's
 * position relative to this element), else at the `origin` setting. Only one screen is
 * mounted at a time; input is blocked while the wave moves. A change while it covers goes to
 * the newest screen at the swap; a change while it clears starts a new wave. The wave stays
 * full until the new screen is on screen.
 * Wrap the screen's viewport (a fixed height), not a long scrolling page. The old screen's
 * focused element goes away at the swap: moving focus into the new screen is the app's job.
 */
export function ScreenWave(props: ScreenWaveProps) {
  const { screen, children, previous, className, style, point, paused = false, time } = props;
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

  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const start = useRef<number | null>(null);
  const origin = useRef<Point>({ x: 0, y: 0 });
  const lastPress = useRef<Point | null>(null);
  const swapAsked = useRef(false);
  // The newest props and the shown key, for the frame loop.
  const latest = useRef({ screen, children, shownKey: shown.key });

  const draw = useCallback(
    (progress: number, from: Point) => {
      const root = rootRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (!root || !canvas || !ctx) return;
      const width = root.offsetWidth;
      const height = root.offsetHeight;
      const ratio = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
      const pixelsWide = Math.max(1, Math.round(width * ratio));
      const pixelsHigh = Math.max(1, Math.round(height * ratio));
      if (canvas.width !== pixelsWide) canvas.width = pixelsWide;
      if (canvas.height !== pixelsHigh) canvas.height = pixelsHigh;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const frame = screenWaveFrame(params, width, height, from, progress, reducedMotion);
      if (frame.mode === "none") return;
      ctx.globalAlpha = frame.opacity;
      ctx.fillStyle = color;
      if (frame.mode === "fill") {
        ctx.fillRect(0, 0, width, height);
      } else {
        ctx.beginPath();
        for (const shape of [frame.outer, frame.inner]) {
          shape.forEach(([x, y], index) => (index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
          if (shape.length > 0) ctx.closePath();
        }
        ctx.fill("evenodd");
      }
      ctx.globalAlpha = 1;
    },
    [params, color, reducedMotion],
  );

  const pickOrigin = (): Point => {
    const root = rootRef.current;
    const rtl = root ? getComputedStyle(root).direction === "rtl" : false;
    const from = point ?? lastPress.current ?? undefined;
    lastPress.current = null;
    return screenWaveOrigin(
      params.origin,
      root?.offsetWidth ?? 0,
      root?.offsetHeight ?? 0,
      rtl,
      from,
    );
  };

  const running = moving && !paused && time === undefined;
  const clock = useFrameLoop(running, (timeMs) => {
    if (start.current === null) return;
    let progress = (timeMs - start.current) / params.duration;
    const now = latest.current;
    if (progress >= SCREEN_WAVE_SWAP && now.shownKey !== now.screen) {
      // Hold the wave full until the new screen is committed, then clear.
      start.current = timeMs - SCREEN_WAVE_SWAP * params.duration;
      progress = SCREEN_WAVE_SWAP;
      if (!swapAsked.current) {
        swapAsked.current = true;
        setShown({ key: now.screen, node: now.children });
      }
    }
    draw(progress, origin.current);
    if (progress >= 1) {
      start.current = null;
      setMoving(false);
    }
  });

  useLayoutEffect(() => {
    latest.current = { screen, children, shownKey: shown.key };
    if (time !== undefined || screen === shown.key) return;
    // A new screen: start a wave, unless one is still covering (it will swap to the newest).
    const progress = start.current === null ? 1 : (clock.current - start.current) / params.duration;
    if (progress >= SCREEN_WAVE_SWAP) {
      start.current = clock.current;
      origin.current = pickOrigin();
      swapAsked.current = false;
    }
  });

  // Still frames: draw that point of the transition before the browser paints.
  const stillProgress = time === undefined ? undefined : time / params.duration;
  useLayoutEffect(() => {
    if (stillProgress === undefined) return;
    draw(stillProgress, pickOrigin());
  });

  const still = stillProgress !== undefined;
  const content = still
    ? previous !== undefined && stillProgress < SCREEN_WAVE_SWAP
      ? { key: "previous", node: previous }
      : { key: screen, node: children }
    : screen === shown.key
      ? { key: screen, node: children }
      : shown;

  return (
    <div
      ref={rootRef}
      data-mihawk-effect="screen-wave"
      data-screen={String(content.key)}
      className={className}
      style={{ position: "relative", ...style }}
      onPointerDownCapture={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        lastPress.current = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      }}
    >
      <Fragment key={String(content.key)}>{content.node}</Fragment>
      {(moving || still) && (
        <canvas
          ref={canvasRef}
          aria-hidden
          data-mihawk-layer="screen-wave"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            // Blocks input while the wave moves; a still frame lets it through.
            pointerEvents: moving ? "auto" : "none",
          }}
        />
      )}
    </div>
  );
}
