import type { EffectProps } from "@mihawksolutions/core";
import {
  parseHex,
  resolveColor,
  resolveRadius,
  revealFrame,
  revealLoader,
  revealProgress,
} from "@mihawksolutions/core";
import type { CSSProperties, ReactNode } from "react";
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useMihawkTheme } from "./theme";
import { useEffectParams } from "./useEffectParams";
import { useFrameLoop, useOnScreen } from "./useFrameLoop";
import { useReducedMotion } from "./useReducedMotion";

type Rgba = readonly [number, number, number, number];

export type RevealLoaderProps = EffectProps<typeof revealLoader> & {
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
};

/**
 * Covers its children with a moving placeholder while `state` is "loading", and resolves into
 * them when it becomes "revealed" (Canvas 2D). Set "revealed" from the content's own load event
 * (an image's `onLoad`). Already "revealed" on mount, it shows the content at once. With `time`
 * it shows that frame: of the loading animation, or of the reveal (time since it began).
 * The placeholder takes the content's size, so give content its size before it loads (an
 * image's `width` and `height`, or an `aspect-ratio`).
 */
export function RevealLoader(props: RevealLoaderProps) {
  const { children, className, style, paused = false, time } = props;
  const params = useEffectParams(revealLoader, props);
  const { tokens, mode } = useMihawkTheme();
  const reducedMotion = useReducedMotion();
  const colors = useMemo(
    () =>
      [params.color, params.highlight].map(
        (color) => parseHex(resolveColor(color, tokens, mode)) ?? ([0, 0, 0, 0] as const),
      ) as [Rgba, Rgba],
    [params.color, params.highlight, tokens, mode],
  );
  const radius = resolveRadius(params.radius, tokens);

  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const smallRef = useRef<HTMLCanvasElement | null>(null);
  const onScreen = useOnScreen(rootRef);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const element = rootRef.current;
    if (!element) return;
    const measure = () => {
      const width = element.offsetWidth;
      const height = element.offsetHeight;
      setSize((old) => (old.width === width && old.height === height ? old : { width, height }));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // When the live reveal began (animation time), and whether it has finished. Revealed on
  // mount counts as finished: there is nothing to reveal.
  const revealStart = useRef<number | null>(null);
  const [finished, setFinished] = useState(params.state === "revealed");
  // A new state starts over: covered again, or a reveal still to play.
  const [seenState, setSeenState] = useState(params.state);
  if (seenState !== params.state) {
    setSeenState(params.state);
    setFinished(false);
  }

  const draw = useCallback(
    (timeMs: number, progress: number) => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (!canvas || !ctx) return;
      const ratio = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
      const pixelsWide = Math.max(1, Math.round(size.width * ratio));
      const pixelsHigh = Math.max(1, Math.round(size.height * ratio));
      if (canvas.width !== pixelsWide) canvas.width = pixelsWide;
      if (canvas.height !== pixelsHigh) canvas.height = pixelsHigh;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, size.width, size.height);
      const frame = revealFrame(params, size.width, size.height, timeMs, progress, reducedMotion);
      const { cell, cols, rows } = frame;
      // One pixel per cell in a small canvas, scaled up in one draw: cheap at any size, and
      // no seams where see-through cells meet. Pixels stay sharp; noise and sweep are smoothed.
      const small = (smallRef.current ??= document.createElement("canvas"));
      if (small.width !== cols) small.width = cols;
      if (small.height !== rows) small.height = rows;
      const smallCtx = small.getContext("2d");
      if (!smallCtx) return;
      const image = smallCtx.createImageData(cols, rows);
      const [base, light] = colors;
      frame.cover.forEach((cover, index) => {
        const glow = frame.glow[index] ?? 0;
        const at = index * 4;
        image.data[at] = base[0] * (1 - glow) + light[0] * glow;
        image.data[at + 1] = base[1] * (1 - glow) + light[1] * glow;
        image.data[at + 2] = base[2] * (1 - glow) + light[2] * glow;
        image.data[at + 3] = (base[3] * (1 - glow) + light[3] * glow) * cover * 255;
      });
      smallCtx.putImageData(image, 0, 0);
      ctx.imageSmoothingEnabled = params.pattern !== "pixels" || reducedMotion;
      ctx.drawImage(small, 0, 0, cols * cell, rows * cell);
    },
    [params, size, colors, reducedMotion],
  );

  const progressAt = useCallback(
    (timeMs: number) => {
      if (time !== undefined) return revealProgress(params.state, time, params.duration);
      if (params.state === "loading") return 0;
      // No start yet (only between a render and its layout effect): still covered.
      if (revealStart.current === null) return 0;
      return revealProgress("revealed", timeMs - revealStart.current, params.duration);
    },
    [time, params.state, params.duration],
  );

  const still = time !== undefined || paused || !onScreen || finished;
  const timeRef = useFrameLoop(!still, (timeMs) => {
    const progress = progressAt(timeMs);
    draw(timeMs, progress);
    if (params.state === "revealed" && (progress >= 1 || revealStart.current === null)) {
      setFinished(true);
    }
  });

  // A change of state: the reveal starts from now; back to loading forgets it.
  const shownState = useRef(params.state);
  useLayoutEffect(() => {
    if (shownState.current === params.state) return;
    shownState.current = params.state;
    revealStart.current = params.state === "revealed" ? timeRef.current : null;
  }, [params.state, timeRef]);

  // Still frames and every change of settings: draw before the browser paints.
  useLayoutEffect(() => {
    if (finished && time === undefined) return;
    const now = time ?? timeRef.current;
    draw(now, progressAt(now));
  });

  const covering = !(finished && time === undefined);
  return (
    <div
      ref={rootRef}
      data-mihawk-effect="reveal-loader"
      data-state={params.state}
      aria-busy={params.state === "loading" || undefined}
      className={className}
      style={{
        position: "relative",
        display: "inline-block",
        borderRadius: radius,
        ...style,
      }}
    >
      {children}
      {covering && (
        <canvas
          ref={canvasRef}
          aria-hidden
          data-mihawk-layer="reveal-loader"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            borderRadius: radius,
            pointerEvents: "none",
          }}
        />
      )}
    </div>
  );
}
