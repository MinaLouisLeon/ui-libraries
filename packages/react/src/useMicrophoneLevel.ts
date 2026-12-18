import { levelFromDb, samplesToDb } from "@mihawksolutions/core";
import { useCallback, useEffect, useRef, useState } from "react";

export type MicrophoneStatus = "off" | "starting" | "on" | "denied" | "error";

export type MicrophoneLevelOptions = {
  /** How quiet a sound still counts, 0–1: the floor of silence from −30 dB (0) to −70 dB (1). */
  sensitivity?: number;
  /**
   * Audio to measure instead of the microphone (a call, a player, a test tone). It is the
   * caller's to stop; the hook only stops a microphone it opened itself.
   */
  stream?: MediaStream;
};

export type MicrophoneLevel = {
  /** Pass as a voice effect's `level`: read every frame, without re-rendering. */
  level: { get(): number };
  status: MicrophoneStatus;
  /** Why it isn't on, for "denied" and "error". */
  error: string | undefined;
  /** Asks for the microphone (the browser may prompt) and starts measuring. Call from a click. */
  start: () => Promise<void>;
  stop: () => void;
};

type Running = { context: AudioContext; analyser: AnalyserNode; stream: MediaStream; own: boolean };

/**
 * The microphone's sound level, 0–1, for VoiceGlow and VoiceRing (Web Audio). Nothing happens
 * until `start()`; `stop()` and unmounting release the microphone.
 */
export function useMicrophoneLevel(options: MicrophoneLevelOptions = {}): MicrophoneLevel {
  const { sensitivity = 0.5, stream } = options;
  const [status, setStatus] = useState<MicrophoneStatus>("off");
  const [error, setError] = useState<string | undefined>(undefined);
  const running = useRef<Running | null>(null);
  const sensitivityRef = useRef(sensitivity);
  useEffect(() => {
    sensitivityRef.current = sensitivity;
  });

  const [level] = useState(() => {
    let samples = new Float32Array(0);
    return {
      get(): number {
        const current = running.current;
        if (!current) return 0;
        if (samples.length !== current.analyser.fftSize) {
          samples = new Float32Array(current.analyser.fftSize);
        }
        current.analyser.getFloatTimeDomainData(samples);
        return levelFromDb(samplesToDb(samples), sensitivityRef.current);
      },
    };
  });

  const stop = useCallback(() => {
    const current = running.current;
    running.current = null;
    if (current) {
      if (current.own) for (const track of current.stream.getTracks()) track.stop();
      void current.context.close();
    }
    setStatus("off");
  }, []);

  const start = useCallback(async () => {
    if (running.current) return;
    setStatus("starting");
    setError(undefined);
    let source: MediaStream;
    try {
      source = stream ?? (await navigator.mediaDevices.getUserMedia({ audio: true }));
    } catch (problem) {
      const denied = problem instanceof DOMException && problem.name === "NotAllowedError";
      setStatus(denied ? "denied" : "error");
      setError(problem instanceof Error ? problem.message : String(problem));
      return;
    }
    const context = new AudioContext();
    // A context made outside a click starts suspended.
    await context.resume();
    const analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    context.createMediaStreamSource(source).connect(analyser);
    running.current = { context, analyser, stream: source, own: stream === undefined };
    setStatus("on");
  }, [stream]);

  useEffect(() => stop, [stop]);

  return { level, status, error, start, stop };
}
