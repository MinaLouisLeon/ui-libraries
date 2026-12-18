import { levelFromDb, samplesToDb } from "@mihawksolutions/core";
import type { AudioStreamBuffer } from "expo-audio";
import { requestRecordingPermissionsAsync, setAudioModeAsync, useAudioStream } from "expo-audio";
import { useCallback, useEffect, useRef, useState } from "react";
import type { SharedValue } from "react-native-reanimated";
import { useSharedValue } from "react-native-reanimated";

export type MicrophoneStatus = "off" | "starting" | "on" | "denied" | "error";

export type MicrophoneLevelOptions = {
  /** How quiet a sound still counts, 0–1: the floor of silence from −30 dB (0) to −70 dB (1). */
  sensitivity?: number;
};

export type MicrophoneLevel = {
  /** Pass as a voice effect's `level`: a shared value, read every frame on the UI thread. */
  level: SharedValue<number>;
  status: MicrophoneStatus;
  /** Why it isn't on, for "denied" and "error". */
  error: string | undefined;
  /** Asks for the microphone (the system may prompt) and starts measuring. */
  start: () => Promise<void>;
  stop: () => void;
};

/**
 * The microphone's sound level, 0–1, for VoiceGlow and VoiceRing (expo-audio's PCM stream:
 * nothing is recorded to a file). Nothing happens until `start()`; `stop()` and unmounting
 * release the microphone. The app needs expo-audio installed, with its config plugin, and on
 * iOS a microphone usage description.
 */
export function useMicrophoneLevel(options: MicrophoneLevelOptions = {}): MicrophoneLevel {
  const { sensitivity = 0.5 } = options;
  const [status, setStatus] = useState<MicrophoneStatus>("off");
  const [error, setError] = useState<string | undefined>(undefined);
  const level = useSharedValue(0);
  const sensitivityRef = useRef(sensitivity);
  useEffect(() => {
    sensitivityRef.current = sensitivity;
  });

  const onBuffer = useCallback(
    (buffer: AudioStreamBuffer) => {
      const db = samplesToDb(new Float32Array(buffer.data));
      level.set(levelFromDb(db, sensitivityRef.current));
    },
    [level],
  );
  const { stream } = useAudioStream({ channels: 1, encoding: "float32", onBuffer });
  const on = useRef(false);

  const stop = useCallback(() => {
    if (on.current) {
      // On unmount expo-audio may already have released the stream.
      try {
        stream.stop();
      } catch {
        // Already stopped.
      }
      // Give the app back its playback-only audio mode (recording routes sound differently).
      void setAudioModeAsync({ allowsRecording: false }).catch(() => {});
    }
    on.current = false;
    level.set(0);
    setStatus("off");
  }, [stream, level]);

  const start = useCallback(async () => {
    if (on.current) return;
    setStatus("starting");
    setError(undefined);
    try {
      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) {
        setStatus("denied");
        setError("Microphone permission was not granted.");
        return;
      }
      await setAudioModeAsync({ allowsRecording: true });
      await stream.start();
      on.current = true;
      setStatus("on");
    } catch (problem) {
      setStatus("error");
      setError(problem instanceof Error ? problem.message : String(problem));
    }
  }, [stream]);

  useEffect(() => stop, [stop]);

  return { level, status, error, start, stop };
}
