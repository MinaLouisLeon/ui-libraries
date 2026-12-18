import { z } from "zod";
import type { LevelInput } from "../effect";
import { defineEffect } from "../effect";
import { ColorRef, Radius } from "../primitives";

/**
 * Voice glow and voice ring (concept §3.2): light that follows a sound level. The level comes
 * from the app at run time (`level` prop: a microphone, a player, a number), never from a look.
 * Both platforms turn audio into a level with the same functions here, smooth it the same way and
 * draw the same frames.
 */

/** dBFS a level maps from (silence) at sensitivity 0 and 1; 0 dBFS is always level 1. */
const FLOOR_DB_LEAST = -30;
const FLOOR_DB_MOST = -70;

const clamp01 = (value: number) => {
  "worklet";
  return Math.min(1, Math.max(0, value));
};

/**
 * A level (0–1) from a loudness in dBFS (0 = full scale, negative below). `sensitivity` (0–1)
 * lowers the floor that counts as silence: 0 → −30 dB, 1 → −70 dB. The curve is eased so quiet
 * speech still shows.
 */
export function levelFromDb(db: number, sensitivity: number): number {
  "worklet";
  if (!Number.isFinite(db)) return 0;
  const floor = FLOOR_DB_LEAST + (FLOOR_DB_MOST - FLOOR_DB_LEAST) * clamp01(sensitivity);
  return Math.sqrt(clamp01((db - floor) / -floor));
}

/** dBFS of audio samples (−1 to 1), from their RMS. Silence is −Infinity. */
export function samplesToDb(samples: ArrayLike<number>): number {
  let sum = 0;
  for (let i = 0; i < samples.length; i++) {
    const sample = samples[i] ?? 0;
    sum += sample * sample;
  }
  const rms = samples.length > 0 ? Math.sqrt(sum / samples.length) : 0;
  return rms > 0 ? 20 * Math.log10(rms) : -Infinity;
}

/** The current value of a level input, 0–1 (0 when there is none). */
export function readLevel(input: LevelInput | undefined): number {
  "worklet";
  if (input === undefined) return 0;
  const value = typeof input === "number" ? input : input.get();
  return Number.isFinite(value) ? clamp01(value) : 0;
}

/**
 * Shapes a level by an effect's `sensitivity` (0–1): 0.5 leaves it as given, higher lifts quiet
 * sounds (up to 4× as responsive near silence), lower needs louder sound.
 */
export function respondToLevel(level: number, sensitivity: number): number {
  "worklet";
  const gain = Math.pow(2, (clamp01(sensitivity) - 0.5) * 4);
  return 1 - Math.pow(1 - clamp01(level), gain);
}

/**
 * Moves a shown level towards the input: quickly up (`attackMs`), slowly down (`releaseMs`),
 * as a meter does. Each is the time to cover about two thirds of the way; 0 jumps at once.
 */
export function followLevel(
  shown: number,
  target: number,
  deltaMs: number,
  attackMs: number,
  releaseMs: number,
): number {
  "worklet";
  const tau = target > shown ? attackMs : releaseMs;
  if (tau <= 0) return target;
  return shown + (target - shown) * (1 - Math.exp(-Math.max(0, deltaMs) / tau));
}

/**
 * A made-up voice for previews without a microphone (the Studio's tiles, screenshots, the
 * preview app): syllables of different loudness with short pauses, repeating every 4 seconds.
 */
export function simulatedLevel(timeMs: number): number {
  "worklet";
  const t = (((timeMs / 1000) % 4) + 4) % 4;
  const syllable = Math.max(0, Math.sin(t * Math.PI * 2.6));
  const phrase = t < 1.6 || (t > 2.1 && t < 3.5) ? 1 : 0.08;
  const color = 0.65 + 0.35 * Math.sin(t * 7.3) * Math.sin(t * 2.1);
  return clamp01(syllable * phrase * color);
}

const voiceResponse = {
  sensitivity: z
    .number()
    .min(0)
    .max(1)
    .default(0.5)
    .describe("How strongly it answers the level: 0.5 as given, higher lifts quiet sounds."),
  attack: z.number().min(0).max(500).default(60).describe("Milliseconds to follow the level up."),
  release: z
    .number()
    .min(0)
    .max(2000)
    .default(280)
    .describe("Milliseconds to fall back as the sound fades."),
};

export const voiceGlow = defineEffect({
  id: "voice-glow",
  name: "Voice glow",
  description:
    "A soft glow round any element that grows and brightens with a sound level (a microphone or a voice playing). The app passes the level; at silence a faint glow stays.",
  kind: "wrapper",
  platforms: ["web", "native"],
  inputs: ["level"],
  params: {
    color: ColorRef.default("$color.primary").describe("Colour of the glow."),
    spread: z
      .number()
      .min(4)
      .max(64)
      .default(24)
      .describe("How far the glow reaches at full level, in pixels."),
    intensity: z.number().min(0).max(1).default(0.8).describe("Brightness at full level, 0–1."),
    idle: z
      .number()
      .min(0)
      .max(1)
      .default(0.15)
      .describe("How much glow stays at silence, as a share of the full glow."),
    radius: Radius.default("$radius.md").describe(
      "Corner radius; match the wrapped element's own radius.",
    ),
    ...voiceResponse,
  },
});

export const VOICE_RING_STATES = ["idle", "listening", "speaking", "muted"] as const;
export type VoiceRingState = (typeof VOICE_RING_STATES)[number];

export const voiceRing = defineEffect({
  id: "voice-ring",
  name: "Voice ring",
  description:
    "A ring of its own whose outline moves with a sound level. States: idle (a slow breath), listening (a lively edge that jumps with the level, for the user speaking), speaking (smooth waves, for a voice answering), muted (still, in the muted colour).",
  kind: "standalone",
  platforms: ["web", "native"],
  states: VOICE_RING_STATES,
  inputs: ["level"],
  params: {
    state: z.enum(VOICE_RING_STATES).default("listening").describe("What the ring shows."),
    size: z.number().int().min(24).max(256).default(64).describe("Width and height in pixels."),
    thickness: z.number().min(1).max(12).default(3).describe("Width of the ring in pixels."),
    motion: z
      .number()
      .min(0)
      .max(1)
      .default(0.6)
      .describe("How far the outline moves at full level, 0–1."),
    speed: z.number().min(0).max(4).default(1).describe("Speed of the outline's waves."),
    color: ColorRef.default("$color.primary").describe("Colour of the ring."),
    mutedColor: ColorRef.default("$color.textMuted").describe("Colour in the 'muted' state."),
    glow: z.number().min(0).max(24).default(8).describe("Soft glow round the ring, in pixels."),
    ...voiceResponse,
  },
});

export type VoiceGlowParams = (typeof voiceGlow)["defaults"];
export type VoiceRingParams = (typeof voiceRing)["defaults"];

export type VoiceGlowFrame = {
  /** Blur of the glow, in pixels. */
  blur: number;
  /** How far the glow grows past the element, in pixels. */
  grow: number;
  opacity: number;
};

/**
 * One frame of the voice glow for a shown (smoothed) level. With `reducedMotion` the glow only
 * brightens and dims with the level, without growing.
 */
export function voiceGlowFrame(
  params: Pick<VoiceGlowParams, "spread" | "intensity" | "idle">,
  level: number,
  reducedMotion: boolean,
): VoiceGlowFrame {
  "worklet";
  const amount = params.idle + (1 - params.idle) * clamp01(level);
  const reach = reducedMotion ? 0.6 : 0.35 + 0.65 * amount;
  return {
    blur: params.spread * reach,
    grow: params.spread * reach * 0.25,
    opacity: params.intensity * amount,
  };
}

export type VoiceRingFrame = {
  /** The outline, in a unit box from −1 to 1 (closed: the last point joins the first). */
  points: [number, number][];
  opacity: number;
  /** 0 = `color`, 1 = `mutedColor`. */
  muted: number;
};

const TAU = Math.PI * 2;
const RING_RADIUS = 0.62;
const RING_POINTS = 96;

/**
 * One frame of the voice ring for a shown (smoothed) level. Listening: several fast, uneven
 * waves; speaking: three slow, smooth ones; idle: a slow breath (level ignored); muted: still.
 * With `reducedMotion` nothing moves on its own: the level only swells the ring evenly.
 */
export function voiceRingFrame(
  params: Pick<VoiceRingParams, "state" | "motion" | "speed">,
  level: number,
  timeMs: number,
  reducedMotion: boolean,
): VoiceRingFrame {
  "worklet";
  const t = reducedMotion ? 0 : (timeMs / 1000) * params.speed;
  const shown = clamp01(level);
  const reach = 0.28 * params.motion;
  const points: [number, number][] = [];
  for (let i = 0; i < RING_POINTS; i++) {
    const angle = (i / RING_POINTS) * TAU - TAU / 4;
    let offset = 0;
    if (params.state === "idle") {
      offset = reducedMotion ? 0 : 0.03 * Math.sin(t * 1.6);
    } else if (params.state === "listening") {
      offset = reducedMotion
        ? reach * shown * 0.5
        : reach *
          shown *
          (0.55 * Math.sin(angle * 5 + t * 4.1) +
            0.3 * Math.sin(angle * 9 - t * 6.3) +
            0.15 * Math.sin(angle * 13 + t * 9.7));
    } else if (params.state === "speaking") {
      offset = reducedMotion
        ? reach * shown * 0.5
        : reach *
          shown *
          (0.7 * Math.sin(angle * 3 - t * 2.2) + 0.3 * Math.sin(angle * 2 + t * 1.3));
    }
    const radius = RING_RADIUS * (1 + offset);
    points.push([Math.cos(angle) * radius, Math.sin(angle) * radius]);
  }
  const muted = params.state === "muted" ? 1 : 0;
  const opacity = params.state === "idle" || muted ? 0.55 : 0.75 + 0.25 * shown;
  return { points, opacity, muted };
}

/** Screen-reader names of the ring's states. */
export const VOICE_RING_LABELS: Record<VoiceRingState, string> = {
  idle: "Voice idle",
  listening: "Listening",
  speaking: "Speaking",
  muted: "Microphone muted",
};
