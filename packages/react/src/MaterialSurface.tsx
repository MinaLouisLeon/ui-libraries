import type { EffectProps, LightDirection, Material } from "@mihawksolutions/core";
import {
  approachLight,
  materialLight,
  materialSurface,
  materialUniforms,
  resolveColor,
  resolveRadius,
} from "@mihawksolutions/core";
import type { CSSProperties, ReactNode } from "react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { MaterialRenderer } from "./materialRenderer";
import { useMihawkTheme } from "./theme";
import { useEffectParams } from "./useEffectParams";
import { useFrameLoop, useOnScreen } from "./useFrameLoop";
import { useReducedMotion } from "./useReducedMotion";

export type MaterialSurfaceProps = EffectProps<typeof materialSurface> & {
  children?: ReactNode;
  /**
   * Where the light comes from (−1 to 1 on each axis), whatever the pointer does.
   * For the Studio and screenshots; leave unset in apps.
   */
  light?: LightDirection;
  className?: string;
  style?: CSSProperties;
};

/** Static look for browsers without WebGL2 (or while the GPU context is lost). */
const FALLBACK: Record<Material, (tint: string) => string> = {
  metal: () => "linear-gradient(170deg, #f1f4f8 0%, #a9b1bc 45%, #d9dee5 60%, #8d96a3 100%)",
  glass: (tint) =>
    `linear-gradient(135deg, rgba(255,255,255,0.28), rgba(255,255,255,0.08)), color-mix(in srgb, ${tint} 18%, transparent)`,
  frosted: (tint) => `color-mix(in srgb, ${tint} 12%, rgba(240, 243, 247, 0.72))`,
  holo: () => "linear-gradient(120deg, #ffd1e8, #d4c9ff 25%, #c2ecff 50%, #d2ffd8 75%, #fff1c2)",
};

/**
 * Wraps any element and puts a material surface behind it (WebGL2 on one shared context, with a
 * CSS look as fallback). The light follows the pointer and drifts slowly on its own.
 */
export function MaterialSurface(props: MaterialSurfaceProps) {
  const { children, className, style, paused = false, time, light: forcedLight } = props;
  const params = useEffectParams(materialSurface, props);
  const { tokens, mode } = useMihawkTheme();
  const reducedMotion = useReducedMotion();

  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onScreen = useOnScreen(rootRef);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [renderer] = useState(() => MaterialRenderer.get());
  const [gpu, setGpu] = useState(renderer !== null);

  const tint = resolveColor(params.tint, tokens, mode);
  const radius = resolveRadius(params.radius, tokens);

  useLayoutEffect(() => {
    const element = rootRef.current;
    if (!element) return;
    const measure = () => {
      const { width, height } = element.getBoundingClientRect();
      setSize((old) => (old.width === width && old.height === height ? old : { width, height }));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Pointer position relative to the surface (−1 to 1), or null when there is no pointer yet.
  const pointer = useRef<LightDirection | null>(null);
  const light = useRef<LightDirection>(materialLight(params, 0, null, reducedMotion));
  const still = time !== undefined || paused || !onScreen;

  useEffect(() => {
    if (still || forcedLight) return;
    const onMove = (event: PointerEvent) => {
      const box = rootRef.current?.getBoundingClientRect();
      if (!box || box.width === 0 || box.height === 0) return;
      pointer.current = {
        x: ((event.clientX - box.left) / box.width) * 2 - 1,
        y: ((event.clientY - box.top) / box.height) * 2 - 1,
      };
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [still, forcedLight]);

  const draw = useCallback(
    (timeMs: number, lightNow: LightDirection) => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (!canvas || !ctx || !renderer || size.width === 0) return;
      const ratio = window.devicePixelRatio || 1;
      const width = Math.round(size.width * ratio);
      const height = Math.round(size.height * ratio);
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      const uniforms = materialUniforms(params, {
        width: size.width,
        height: size.height,
        pixelRatio: ratio,
        radius,
        timeMs,
        light: lightNow,
        tint,
      });
      const drawn = renderer.draw(ctx, uniforms);
      setGpu((was) => (was === drawn ? was : drawn));
    },
    [renderer, size, params, radius, tint],
  );

  const timeRef = useFrameLoop(!still && gpu, (timeMs, delta) => {
    const target = forcedLight ?? materialLight(params, timeMs, pointer.current, reducedMotion);
    light.current = approachLight(light.current, target, delta);
    draw(timeMs, light.current);
  });

  // After a lost GPU context, switch back from the CSS look once the context is restored.
  useEffect(() => {
    if (gpu || !renderer) return;
    const timer = setInterval(() => {
      if (renderer.ready) setGpu(true);
    }, 1000);
    return () => clearInterval(timer);
  }, [gpu, renderer]);

  // Draw before the browser paints: first frame, still frames and every change of settings.
  useLayoutEffect(() => {
    const at = time ?? timeRef.current;
    if (time !== undefined || forcedLight) {
      light.current = forcedLight ?? materialLight(params, at, null, reducedMotion);
    }
    draw(at, light.current);
  }, [draw, time, timeRef, forcedLight, params, reducedMotion]);

  return (
    <div
      ref={rootRef}
      data-mihawk-effect="material-surface"
      data-renderer={gpu ? "webgl" : "css"}
      className={className}
      style={{
        position: "relative",
        display: "inline-block",
        borderRadius: radius,
        isolation: "isolate",
        ...style,
      }}
    >
      {gpu ? (
        <canvas
          ref={canvasRef}
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            borderRadius: radius,
            zIndex: -1,
            pointerEvents: "none",
          }}
        />
      ) : (
        <span
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: radius,
            zIndex: -1,
            pointerEvents: "none",
            background: FALLBACK[params.material](tint),
            boxShadow: `inset 0 0 0 ${params.rim}px rgba(255, 255, 255, ${0.35 * params.reflection})`,
          }}
        />
      )}
      {children}
    </div>
  );
}
