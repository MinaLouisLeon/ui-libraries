import type { ColorMode, LevelInput } from "@mihawksolutions/core";
import { resolveColor, simulatedLevel } from "@mihawksolutions/core";
import type {
  EdgeLightProps,
  LiquidGroupProps,
  MaterialSurfaceProps,
  RevealLoaderProps,
  ScreenWaveProps,
  ThinkingIndicatorProps,
  VoiceGlowProps,
  VoiceRingProps,
} from "@mihawksolutions/react";
import {
  EdgeLight,
  LiquidGroup,
  LiquidItem,
  MaterialSurface,
  RevealLoader,
  ScreenWave,
  ThinkingIndicator,
  VoiceGlow,
  VoiceRing,
  useMihawkTheme,
} from "@mihawksolutions/react";
import type { CSSProperties, ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";

/** What every preview gets: the effect's complete settings plus how to play them. */
export type PreviewProps = {
  params: Record<string, unknown>;
  paused: boolean;
  /** A fixed frame (scrubbing). Undefined plays live, so morphs and springs show. */
  time: number | undefined;
  /** Forces a trigger (hover, focus, press) on, for effects that have one. */
  engaged: boolean | undefined;
  /** "tile" in the gallery, "stage" in the editor. */
  size: "tile" | "stage";
  /** Sound level for effects with a "level" input. Unset plays a made-up voice. */
  level?: LevelInput | undefined;
};

export type Preview = (props: PreviewProps) => ReactNode;

/** `paused` and `time` as component props: `time` left out (not undefined) when playing live. */
const play = (paused: boolean, time: number | undefined) =>
  time === undefined ? { paused } : { paused, time };

/** Raw colours from the current theme, for the sample content inside wrapper effects. */
function useSampleColors() {
  const { tokens, mode } = useMihawkTheme();
  const color = (name: string, fallbackMode: ColorMode = mode) =>
    resolveColor(`$color.${name}`, tokens, fallbackMode);
  return {
    surface: color("surface"),
    text: color("text"),
    muted: color("textMuted"),
    onPrimary: color("onPrimary"),
    border: color("border"),
  };
}

function SampleButton({ label, large }: { label: string; large: boolean }) {
  const colors = useSampleColors();
  return (
    <div
      style={{
        padding: large ? "16px 32px" : "12px 22px",
        border: `1px solid ${colors.border}`,
        borderRadius: 6,
        background: colors.surface,
        color: colors.text,
        font: `500 ${large ? 16 : 14}px/1.2 system-ui, sans-serif`,
        whiteSpace: "nowrap",
      }}
    >
      {label}
    </div>
  );
}

export const EdgeLightPreview: Preview = ({ params, paused, time, engaged, size }) => (
  <EdgeLight
    {...(params as EdgeLightProps)}
    {...play(paused, time)}
    {...(engaged === undefined ? {} : { engaged })}
  >
    <SampleButton label="Ask anything…" large={size === "stage"} />
  </EdgeLight>
);

export const ThinkingPreview: Preview = ({ params, paused, time, size }) => {
  const setting = params as ThinkingIndicatorProps;
  // Tiles use a fixed size so the grid stays even; the stage shows the real size setting.
  return (
    <ThinkingIndicator
      {...setting}
      size={size === "tile" ? 48 : setting.size}
      {...play(paused, time)}
    />
  );
};

export const MaterialPreview: Preview = ({ params, paused, time }) => {
  const colors = useSampleColors();
  const material = (params as MaterialSurfaceProps).material;
  const text = material === "glass" ? colors.text : "#0F172A";
  return (
    <MaterialSurface {...(params as MaterialSurfaceProps)} {...play(paused, time)}>
      <div
        style={{
          width: 180,
          padding: "16px 18px",
          color: text,
          font: "600 15px/1.3 system-ui, sans-serif",
        }}
      >
        Mihawk card
        <div style={{ font: "400 12px/1.4 system-ui, sans-serif", opacity: 0.7 }}>
          {material} surface
        </div>
      </div>
    </MaterialSurface>
  );
};

/** Flips between two states every `ms` while `on`; for gallery tiles that show a change. */
function useToggle(on: boolean, ms: number): boolean {
  const [value, setValue] = useState(false);
  useEffect(() => {
    if (!on) return;
    const timer = setInterval(() => setValue((v) => !v), ms);
    return () => clearInterval(timer);
  }, [on, ms]);
  return value;
}

/** A small action menu: three actions spring out of a main button. The tile opens and closes. */
export const LiquidPreview: Preview = ({ params, paused, time, size }) => {
  const colors = useSampleColors();
  const tileOpen = useToggle(size === "tile", 1600);
  const state =
    size === "tile" ? (tileOpen ? "open" : "closed") : (params as LiquidGroupProps).state;
  const label: CSSProperties = { color: colors.onPrimary, font: "600 15px system-ui, sans-serif" };
  return (
    <LiquidGroup
      {...(params as LiquidGroupProps)}
      state={state}
      {...play(paused, time)}
      width={220}
      height={170}
    >
      {[-1, 0, 1].map((i) => (
        <LiquidItem
          key={i}
          x={i * 62}
          y={-38 + Math.abs(i) * 22}
          closedY={42}
          width={46}
          height={46}
        >
          <span style={label}>{i + 2}</span>
        </LiquidItem>
      ))}
      <LiquidItem x={0} y={42} closedY={42} width={60} height={60}>
        <span style={{ ...label, fontSize: 22 }}>+</span>
      </LiquidItem>
    </LiquidGroup>
  );
};

/** The level a voice preview shows: the editor's, or a made-up voice (that frame of it at `time`). */
function usePreviewLevel(level: LevelInput | undefined, time: number | undefined): LevelInput {
  const voice = useMemo<LevelInput>(
    () =>
      time === undefined ? { get: () => simulatedLevel(performance.now()) } : simulatedLevel(time),
    [time],
  );
  return level ?? voice;
}

export const VoiceGlowPreview: Preview = ({ params, paused, time, size, level }) => (
  <VoiceGlow
    {...(params as VoiceGlowProps)}
    {...play(paused, time)}
    level={usePreviewLevel(level, time)}
  >
    <SampleButton label="Listening…" large={size === "stage"} />
  </VoiceGlow>
);

export const VoiceRingPreview: Preview = ({ params, paused, time, size, level }) => {
  const setting = params as VoiceRingProps;
  // Tiles use a fixed size so the grid stays even; the stage shows the real size setting.
  return (
    <VoiceRing
      {...setting}
      size={size === "tile" ? 72 : setting.size}
      {...play(paused, time)}
      level={usePreviewLevel(level, time)}
    />
  );
};

/**
 * A picture behind the reveal: a sunset-coloured scene drawn in CSS, so nothing loads. The tile
 * loads and reveals in turn; the stage follows the state bar (choose "revealed" to play it).
 */
export const RevealPreview: Preview = ({ params, paused, time, size }) => {
  const tileRevealed = useToggle(size === "tile", 2200);
  const setting = params as RevealLoaderProps;
  const state = size === "tile" ? (tileRevealed ? "revealed" : "loading") : setting.state;
  const large = size === "stage";
  return (
    <RevealLoader {...setting} state={state} radius={10} {...play(paused, time)}>
      <div
        role="img"
        aria-label="Sample picture"
        style={{
          width: large ? 320 : 180,
          height: large ? 200 : 112,
          borderRadius: 10,
          background:
            "radial-gradient(circle at 70% 35%, #FDE68A 0 10%, transparent 11%), linear-gradient(180deg, #F97316 0%, #DB2777 55%, #4C1D95 100%)",
        }}
      />
    </RevealLoader>
  );
};

const SAMPLE_SCREENS = [
  { title: "Inbox", line: "3 new messages", tone: "#EFF6FF", align: "flex-start", action: "Open" },
  {
    title: "Message",
    line: "Lunch on Friday?",
    tone: "#ECFDF5",
    align: "flex-end",
    action: "Back",
  },
] as const;

/** One of two sample screens, with a button that moves to the other. */
function SampleScreen({
  index,
  large,
  onMove,
}: {
  index: number;
  large: boolean;
  onMove?: () => void;
}) {
  const screen = SAMPLE_SCREENS[index] ?? SAMPLE_SCREENS[0];
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        alignItems: screen.align,
        boxSizing: "border-box",
        width: "100%",
        height: "100%",
        padding: large ? 20 : 14,
        background: screen.tone,
        color: "#0F172A",
        font: `400 ${large ? 14 : 12}px/1.4 system-ui, sans-serif`,
      }}
    >
      <div>
        <div style={{ font: `600 ${large ? 18 : 14}px/1.3 system-ui, sans-serif` }}>
          {screen.title}
        </div>
        {screen.line}
      </div>
      <button
        type="button"
        onClick={onMove}
        style={{
          padding: large ? "8px 16px" : "6px 12px",
          border: "none",
          borderRadius: 999,
          background: "#0F172A",
          color: "#FFFFFF",
          font: "inherit",
          cursor: "pointer",
        }}
      >
        {screen.action}
      </button>
    </div>
  );
}

/**
 * Two sample screens. The tile moves between them on its own (from the origin setting); on the
 * stage the screen's button moves on, and the wave starts where it was pressed. A still frame
 * (`time`) shows the move from the other screen.
 */
export const ScreenWavePreview: Preview = ({ params, paused, time, size }) => {
  const tileFlip = useToggle(size === "tile", 2000);
  const [step, setStep] = useState(0);
  const current = size === "tile" ? (tileFlip ? 1 : 0) : step;
  const large = size === "stage";
  return (
    <ScreenWave
      {...(params as ScreenWaveProps)}
      screen={current}
      {...play(paused, time)}
      previous={time === undefined ? undefined : <SampleScreen index={1 - current} large={large} />}
      style={{
        width: large ? 320 : 180,
        height: large ? 220 : 124,
        borderRadius: 12,
        overflow: "hidden",
        boxShadow: "0 1px 3px rgba(15, 23, 42, 0.15)",
      }}
    >
      <SampleScreen index={current} large={large} onMove={() => setStep((value) => 1 - value)} />
    </ScreenWave>
  );
};
