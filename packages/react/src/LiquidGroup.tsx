import type { EffectProps, LiquidItemGeometry, SpringSegment } from "@mihawksolutions/core";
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
import type { CSSProperties, ReactElement, ReactNode } from "react";
import {
  Children,
  isValidElement,
  useCallback,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useMihawkTheme } from "./theme";
import { useEffectParams } from "./useEffectParams";
import { useFrameLoop } from "./useFrameLoop";
import { useReducedMotion } from "./useReducedMotion";

export type LiquidItemProps = LiquidItemGeometry & {
  /** Content drawn crisp on top of the liquid (an icon, a label, a button). */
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
  /** The group's box. Make it cover every place its items move to. */
  width: number;
  height: number;
  className?: string;
  style?: CSSProperties;
};

const target = (state: string) => (state === "open" ? 1 : 0);

/** The items' numbers, as a value that only changes when one of them does (not on every render). */
function useItemGeometry(items: readonly ReactElement<LiquidItemProps>[]): LiquidItemGeometry[] {
  const key = JSON.stringify(items.map((item) => itemGeometry(item.props)));
  return useMemo(() => JSON.parse(key) as LiquidItemGeometry[], [key]);
}

function itemGeometry(props: LiquidItemProps): LiquidItemGeometry {
  const { x, y, closedX, closedY, width, height, radius, closedScale } = props;
  return { x, y, closedX, closedY, width, height, radius, closedScale } as LiquidItemGeometry;
}

/**
 * Items that melt together when close and spring between closed and open places.
 * The liquid is drawn with an SVG filter (blur + alpha threshold); item content stays crisp.
 * With `time`, items sit at their targets. Paused mid-motion, the in-between frame holds.
 */
export function LiquidGroup(props: LiquidGroupProps) {
  const { children, width, height, className, style, paused = false, time } = props;
  const params = useEffectParams(liquidGroup, props);
  const { tokens, mode } = useMihawkTheme();
  const reducedMotion = useReducedMotion();
  const filterId = `mihawk-liquid-${useId().replace(/[^A-Za-z0-9_-]/g, "")}`;

  const items = Children.toArray(children).filter(
    (child): child is ReactElement<LiquidItemProps> =>
      isValidElement(child) && child.type === LiquidItem,
  );
  const geometry = useItemGeometry(items);
  const fill = resolveColor(params.fill, tokens, mode);
  const sigma = liquidSigma(liquidBlur(params.blur, geometry));
  const preset = liquidSpring(params.motion);

  const blobRefs = useRef<(HTMLDivElement | null)[]>([]);
  const contentRefs = useRef<(HTMLDivElement | null)[]>([]);
  // One spring chain per item (0 closed, 1 open). Starts at rest, so nothing flies in on mount.
  const segments = useRef<SpringSegment[]>([]);
  const shownState = useRef(params.state);
  const [moving, setMoving] = useState(false);

  const draw = useCallback(
    (timeMs: number) => {
      geometry.forEach((item, index) => {
        const segment = segments.current[index] ?? restingSegment(target(params.state));
        const progress =
          time !== undefined
            ? target(params.state)
            : segmentAt(segment, timeMs, preset, params.speed).value;
        const frame = liquidItemFrame(item, progress);
        const blob = blobRefs.current[index];
        if (blob) {
          blob.style.width = `${frame.width}px`;
          blob.style.height = `${frame.height}px`;
          blob.style.borderRadius = `${frame.radius}px`;
          blob.style.transform = `translate(${frame.x - frame.width / 2}px, ${frame.y - frame.height / 2}px)`;
        }
        const content = contentRefs.current[index];
        if (content) {
          content.style.transform = `translate(-50%, -50%) translate(${frame.x}px, ${frame.y}px)`;
          content.style.opacity = String(frame.contentOpacity);
          content.style.pointerEvents = frame.contentOpacity > 0.5 ? "auto" : "none";
        }
      });
    },
    [geometry, params.state, params.speed, preset, time],
  );

  const running = moving && !paused && time === undefined;
  const timeRef = useFrameLoop(running, (timeMs) => {
    draw(timeMs);
    const settled = segments.current.every((segment) =>
      segmentSettled(segment, timeMs, preset, params.speed),
    );
    if (settled) setMoving(false);
  });

  // Keep one chain per item, and start new legs when the state changes.
  useLayoutEffect(() => {
    const goal = target(params.state);
    const count = geometry.length;
    const chains = segments.current;
    while (chains.length < count) chains.push(restingSegment(goal));
    chains.length = count;
    if (shownState.current === params.state) return;
    shownState.current = params.state;
    const now = timeRef.current;
    const opening = goal === 1;
    for (let index = 0; index < count; index++) {
      const chain = chains[index] ?? restingSegment(goal);
      chains[index] =
        reducedMotion || time !== undefined
          ? restingSegment(goal)
          : retarget(
              chain,
              now,
              liquidDelay(index, count, opening, params.stagger),
              goal,
              preset,
              params.speed,
            );
    }
    setMoving(!reducedMotion && time === undefined);
  }, [
    params.state,
    params.stagger,
    params.speed,
    geometry.length,
    preset,
    reducedMotion,
    time,
    timeRef,
  ]);

  // Draw before the browser paints: first frame, still frames and every change of settings.
  useLayoutEffect(() => {
    draw(time ?? timeRef.current);
  }, [draw, time, timeRef]);

  const layer: CSSProperties = { position: "absolute", inset: 0, pointerEvents: "none" };
  const centred: CSSProperties = { position: "absolute", left: "50%", top: "50%" };

  return (
    <div
      data-mihawk-effect="liquid-group"
      data-state={params.state}
      className={className}
      style={{ position: "relative", width, height, ...style }}
    >
      <div data-liquid-layer style={{ ...layer, filter: `url(#${filterId})` }}>
        <svg width="0" height="0" aria-hidden style={{ position: "absolute" }}>
          <filter
            id={filterId}
            x="-50%"
            y="-50%"
            width="200%"
            height="200%"
            colorInterpolationFilters="sRGB"
          >
            <feGaussianBlur in="SourceGraphic" stdDeviation={sigma} result="blur" />
            <feColorMatrix in="blur" mode="matrix" values={LIQUID_ALPHA_MATRIX.join(" ")} />
          </filter>
        </svg>
        {items.map((item, index) => (
          <div
            key={item.key ?? index}
            ref={(element) => {
              blobRefs.current[index] = element;
            }}
            style={{ ...centred, background: fill }}
          />
        ))}
      </div>
      {items.map((item, index) => (
        <div
          key={item.key ?? index}
          data-liquid-content
          ref={(element) => {
            contentRefs.current[index] = element;
          }}
          style={{ ...centred, display: "grid", placeItems: "center" }}
        >
          {item.props.children}
        </div>
      ))}
    </div>
  );
}
