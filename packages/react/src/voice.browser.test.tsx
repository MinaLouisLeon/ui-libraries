import { voiceGlow, voiceGlowFrame } from "@mihawksolutions/core";
import { act, cleanup, render, renderHook, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { MihawkMotionProvider } from "./motion";
import { useMicrophoneLevel } from "./useMicrophoneLevel";
import { VoiceGlow } from "./VoiceGlow";
import { VoiceRing } from "./VoiceRing";

afterEach(cleanup);

const glowLayer = () =>
  document.querySelector<HTMLElement>('[data-mihawk-layer="voice-glow"]') as HTMLElement;
const Box = () => <div style={{ width: 120, height: 48, background: "#fff" }} />;

/** Pixels drawn (alpha > 0) on a canvas. */
function drawn(canvas: HTMLCanvasElement): number {
  const ctx = canvas.getContext("2d");
  if (!ctx) return 0;
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let count = 0;
  for (let i = 3; i < data.length; i += 4) if ((data[i] ?? 0) > 0) count++;
  return count;
}

describe("VoiceGlow (web)", () => {
  it("shows the frame for the level, at a given time", () => {
    const { rerender } = render(
      <VoiceGlow level={0} time={0}>
        <Box />
      </VoiceGlow>,
    );
    const quiet = voiceGlowFrame(voiceGlow.defaults, 0, false);
    expect(Number(glowLayer().style.opacity)).toBeCloseTo(quiet.opacity, 5);
    rerender(
      <VoiceGlow level={1} time={0}>
        <Box />
      </VoiceGlow>,
    );
    const loud = voiceGlowFrame(voiceGlow.defaults, 1, false);
    expect(Number(glowLayer().style.opacity)).toBeCloseTo(loud.opacity, 5);
    expect(glowLayer().style.boxShadow).toContain(`${loud.blur}px`);
  });

  it("follows a getter every frame without re-rendering", async () => {
    let value = 0;
    render(
      <VoiceGlow level={{ get: () => value }} attack={0} release={0}>
        <Box />
      </VoiceGlow>,
    );
    const before = Number(glowLayer().style.opacity);
    value = 1;
    await waitFor(() => expect(Number(glowLayer().style.opacity)).toBeGreaterThan(before + 0.3));
  });

  it("only brightens with reduced motion", () => {
    const blurAt = (level: number) => {
      render(
        <MihawkMotionProvider reducedMotion>
          <VoiceGlow level={level} time={0}>
            <Box />
          </VoiceGlow>
        </MihawkMotionProvider>,
      );
      const shadow = glowLayer().style.boxShadow;
      cleanup();
      return shadow
        .match(/(\d+(\.\d+)?)px/g)
        ?.slice(-2)
        .join(" ");
    };
    expect(blurAt(1)).toBe(blurAt(0));
  });
});

describe("VoiceRing (web)", () => {
  it("is named by its state for screen readers, and draws", () => {
    render(<VoiceRing state="speaking" level={0.6} time={500} />);
    const ring = screen.getByRole("img", { name: "Speaking" });
    expect(drawn(ring as HTMLCanvasElement)).toBeGreaterThan(100);
    cleanup();
    render(<VoiceRing state="muted" label="Mic off" />);
    expect(screen.getByRole("img", { name: "Mic off" })).toBeTruthy();
  });
});

describe("useMicrophoneLevel (web)", () => {
  it("measures a stream from start to stop", async () => {
    const tone = new AudioContext();
    const oscillator = tone.createOscillator();
    const destination = tone.createMediaStreamDestination();
    oscillator.connect(destination);
    oscillator.start();
    await tone.resume();

    const { result, unmount } = renderHook(() =>
      useMicrophoneLevel({ stream: destination.stream }),
    );
    expect(result.current.status).toBe("off");
    expect(result.current.level.get()).toBe(0);
    await act(() => result.current.start());
    expect(result.current.status).toBe("on");
    await waitFor(() => expect(result.current.level.get()).toBeGreaterThan(0.5));
    act(() => result.current.stop());
    expect(result.current.status).toBe("off");
    expect(result.current.level.get()).toBe(0);
    // A stream it didn't open stays live for its owner.
    expect(destination.stream.getTracks().every((track) => track.readyState === "live")).toBe(true);
    unmount();
    oscillator.stop();
    await tone.close();
  });
});

describe("Voice effects look right", () => {
  it("glow and ring in every state, at a still frame", async () => {
    render(
      <div
        data-testid="voice"
        style={{ display: "inline-flex", gap: 32, padding: 32, alignItems: "center" }}
      >
        <VoiceGlow level={0.8} time={0} radius={12}>
          <div style={{ width: 120, height: 48, borderRadius: 12, background: "#fff" }} />
        </VoiceGlow>
        {(["idle", "listening", "speaking", "muted"] as const).map((state) => (
          <VoiceRing key={state} state={state} level={0.8} time={700} />
        ))}
      </div>,
    );
    await expect.element(page.getByTestId("voice")).toMatchScreenshot("voice-effects");
  });
});
