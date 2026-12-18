import { THINKING_STATES } from "@mihawksolutions/core";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { MihawkThemeProvider } from "./theme";
import { ThinkingIndicator } from "./ThinkingIndicator";

afterEach(cleanup);

const frames = async (count: number) => {
  for (let i = 0; i < count; i++) await new Promise(requestAnimationFrame);
};

const pixels = (canvas: HTMLElement) => (canvas as HTMLCanvasElement).toDataURL();

describe("ThinkingIndicator (web)", () => {
  it("is a status with the state's name for screen readers", () => {
    const { rerender } = render(<ThinkingIndicator time={0} />);
    expect(screen.getByRole("status").getAttribute("aria-label")).toBe("Thinking");
    rerender(<ThinkingIndicator time={0} state="done" label="Answer ready" />);
    expect(screen.getByRole("status").getAttribute("aria-label")).toBe("Answer ready");
  });

  it("draws at the device pixel ratio", () => {
    render(<ThinkingIndicator time={0} size={40} />);
    const canvas = screen.getByRole("status") as HTMLCanvasElement;
    expect(canvas.width).toBe(Math.round(40 * window.devicePixelRatio));
    expect(canvas.style.width).toBe("40px");
  });

  it("the same time gives the same picture", () => {
    const { rerender } = render(<ThinkingIndicator time={640} />);
    const first = pixels(screen.getByRole("status"));
    rerender(<ThinkingIndicator time={0} />);
    rerender(<ThinkingIndicator time={640} />);
    expect(pixels(screen.getByRole("status"))).toBe(first);
  });

  it("animates while running and holds a mid-morph frame when paused", async () => {
    const { rerender } = render(<ThinkingIndicator speed={2} transition={2000} />);
    const canvas = screen.getByRole("status");
    const start = pixels(canvas);
    await frames(6);
    expect(pixels(canvas)).not.toBe(start);

    // Change state, let the 2 s morph get going, then pause in the middle of it.
    rerender(<ThinkingIndicator speed={2} transition={2000} state="done" />);
    await frames(10);
    rerender(<ThinkingIndicator speed={2} transition={2000} state="done" paused />);
    const held = pixels(canvas);
    await frames(6);
    expect(pixels(canvas)).toBe(held);

    // The held frame is neither the old state nor the finished check mark.
    rerender(<ThinkingIndicator time={0} state="done" />);
    expect(pixels(canvas)).not.toBe(held);
  });

  it("looks right: every state, light and dark", async () => {
    render(
      <div data-testid="thinking-states" style={{ display: "inline-grid", gap: 0 }}>
        {(["light", "dark"] as const).map((mode) => (
          <MihawkThemeProvider key={mode} mode={mode}>
            <div
              style={{
                display: "flex",
                gap: 24,
                padding: 20,
                background: mode === "dark" ? "#0B1120" : "#F8FAFC",
              }}
            >
              {THINKING_STATES.map((state) => (
                <ThinkingIndicator key={state} state={state} size={64} time={700} />
              ))}
            </div>
          </MihawkThemeProvider>
        ))}
      </div>,
    );
    await expect.element(page.getByTestId("thinking-states")).toMatchScreenshot("thinking-states");
  });
});
