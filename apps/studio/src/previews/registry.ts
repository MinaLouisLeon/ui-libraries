import type { Preview } from "./samples";
import {
  EdgeLightPreview,
  LiquidPreview,
  MaterialPreview,
  RevealPreview,
  ScreenWavePreview,
  ThinkingPreview,
  VoiceGlowPreview,
  VoiceRingPreview,
} from "./samples";

/** Live previews for the Studio, by effect id. An effect missing here shows a placeholder. */
export const PREVIEWS: Readonly<Record<string, Preview>> = {
  "edge-light": EdgeLightPreview,
  "thinking-indicator": ThinkingPreview,
  "material-surface": MaterialPreview,
  "liquid-group": LiquidPreview,
  "voice-glow": VoiceGlowPreview,
  "voice-ring": VoiceRingPreview,
  "reveal-loader": RevealPreview,
  "screen-wave": ScreenWavePreview,
};
