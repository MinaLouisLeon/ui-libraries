/** How the stage plays. Preview only: none of this is saved in the look. */
export type PlaybackState = {
  /** False holds the current frame (the components' `paused`). */
  playing: boolean;
  /** A fixed frame from the scrubber. Undefined plays live, so morphs and springs show. */
  time: number | undefined;
  timeScale: number;
  reducedMotion: boolean;
};

export const DEFAULT_PLAYBACK: PlaybackState = {
  playing: true,
  time: undefined,
  timeScale: 1,
  reducedMotion: false,
};

export const SPEEDS = [0.25, 0.5, 1, 2] as const;
export const SCRUB_MS = 6000;
