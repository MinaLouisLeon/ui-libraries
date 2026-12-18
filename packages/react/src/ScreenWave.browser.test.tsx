import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { MihawkMotionProvider } from "./motion";
import { ScreenWave } from "./ScreenWave";

afterEach(cleanup);

const layer = () => document.querySelector<HTMLCanvasElement>('[data-mihawk-layer="screen-wave"]');
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const Page = ({ name, tone }: { name: string; tone: string }) => (
  <div
    style={{ width: 240, height: 160, background: tone, font: "600 16px system-ui", padding: 12 }}
  >
    {name}
  </div>
);

/** Alpha of the wave at a point (CSS pixels). */
function alphaAt(x: number, y: number): number {
  const canvas = layer();
  const ctx = canvas?.getContext("2d");
  if (!canvas || !ctx) return 0;
  const ratio = canvas.width / canvas.getBoundingClientRect().width;
  return ctx.getImageData(Math.round(x * ratio), Math.round(y * ratio), 1, 1).data[3] ?? 0;
}

/** Two screens and a button on each that moves on. */
function Flow({ duration = 300 }: { duration?: number }) {
  const [step, setStep] = useState(0);
  return (
    <ScreenWave screen={step} duration={duration} style={{ width: 240 }}>
      <div style={{ width: 240, height: 160 }}>
        <p>Screen {step}</p>
        <button type="button" onClick={() => setStep((s) => s + 1)}>
          Next
        </button>
      </div>
    </ScreenWave>
  );
}

describe("ScreenWave (web)", () => {
  it("covers, swaps at the midpoint, clears, and blocks input while it moves", async () => {
    render(<Flow />);
    expect(layer()).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    // Still the old screen while the wave covers it.
    expect(screen.getByText("Screen 0")).toBeTruthy();
    expect(layer()?.style.pointerEvents).toBe("auto");
    await waitFor(() => expect(screen.getByText("Screen 1")).toBeTruthy());
    expect(layer()).not.toBeNull();
    await waitFor(() => expect(layer()).toBeNull());
  });

  it("starts where the user pressed", async () => {
    render(<Flow duration={4000} />);
    const button = screen.getByRole("button", { name: "Next" });
    const root = document.querySelector('[data-mihawk-effect="screen-wave"]') as HTMLElement;
    const box = button.getBoundingClientRect();
    const base = root.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    fireEvent.pointerDown(button, { clientX: x, clientY: y });
    fireEvent.click(button);
    await act(() => sleep(150));
    expect(alphaAt(x - base.left, y - base.top)).toBeGreaterThan(200);
    // Not yet the far corner.
    expect(alphaAt(236, 156)).toBe(0);
  });

  it("goes to the newest screen when changed again while covering", async () => {
    render(<Flow duration={600} />);
    const next = () => fireEvent.click(screen.getByRole("button", { name: "Next" }));
    next();
    next();
    await waitFor(() => expect(screen.getByText("Screen 2")).toBeTruthy());
    expect(screen.queryByText("Screen 1")).toBeNull();
    await waitFor(() => expect(layer()).toBeNull());
  });

  it("starts a new wave when changed while clearing", async () => {
    render(<Flow duration={1200} />);
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => expect(screen.getByText("Screen 1")).toBeTruthy());
    // Clearing now. A person can't click through the wave; the app can still change screens.
    expect(layer()?.style.pointerEvents).toBe("auto");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    // The new wave covers Screen 1 before showing Screen 2.
    expect(screen.getByText("Screen 1")).toBeTruthy();
    await waitFor(() => expect(screen.getByText("Screen 2")).toBeTruthy());
    await waitFor(() => expect(layer()).toBeNull());
  });

  it("keeps each screen's own state apart", async () => {
    function Counter() {
      const [count, setCount] = useState(0);
      return (
        <button type="button" onClick={() => setCount((c) => c + 1)}>
          Count {count}
        </button>
      );
    }
    const { rerender } = render(
      <MihawkMotionProvider reducedMotion>
        <ScreenWave screen="a" duration={200}>
          <Counter />
        </ScreenWave>
      </MihawkMotionProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Count 0" }));
    rerender(
      <MihawkMotionProvider reducedMotion>
        <ScreenWave screen="b" duration={200}>
          <Counter />
        </ScreenWave>
      </MihawkMotionProvider>,
    );
    await waitFor(() => expect(screen.getByRole("button", { name: "Count 0" })).toBeTruthy());
  });

  it("shows a still frame with the screen being left before the swap", () => {
    const { rerender } = render(
      <ScreenWave
        screen="b"
        time={60}
        style={{ width: 264 }}
        point={{ x: 0, y: 0 }}
        previous={<Page name="A" tone="#fff" />}
      >
        <Page name="B" tone="#eee" />
      </ScreenWave>,
    );
    expect(screen.getByText("A")).toBeTruthy();
    expect(alphaAt(2, 2)).toBeGreaterThan(200);
    expect(alphaAt(238, 158)).toBe(0);
    rerender(
      <ScreenWave
        screen="b"
        time={500}
        style={{ width: 264 }}
        point={{ x: 0, y: 0 }}
        previous={<Page name="A" tone="#fff" />}
      >
        <Page name="B" tone="#eee" />
      </ScreenWave>,
    );
    expect(screen.getByText("B")).toBeTruthy();
    expect(layer()?.style.pointerEvents).toBe("none");
  });
});

describe("ScreenWave still frames", () => {
  it("follow their props alone: a new screen while scrubbing starts no wave and locks nothing", () => {
    const frame = (screenKey: string, time: number) => (
      <ScreenWave screen={screenKey} time={time} style={{ width: 264 }}>
        <Page name={screenKey} tone="#eee" />
      </ScreenWave>
    );
    const { rerender } = render(frame("a", 500));
    rerender(frame("b", 500));
    expect(screen.getByText("b")).toBeTruthy();
    expect(layer()?.style.pointerEvents).toBe("none");
  });
});

describe("ScreenWave looks right", () => {
  it("covering, at the swap and clearing, from a corner, at still frames", async () => {
    const frame = (time: number) => (
      <ScreenWave
        key={time}
        screen="b"
        time={time}
        point={{ x: 30, y: 130 }}
        previous={<Page name="Inbox" tone="#F8FAFC" />}
      >
        <Page name="Message" tone="#ECFDF5" />
      </ScreenWave>
    );
    render(
      <div data-testid="wave" style={{ display: "inline-flex", gap: 12, padding: 12 }}>
        {[70, 350, 420].map(frame)}
      </div>,
    );
    await expect.element(page.getByTestId("wave")).toMatchScreenshot("screen-wave");
  });
});
