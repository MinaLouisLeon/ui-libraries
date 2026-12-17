import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { EdgeLight } from "./EdgeLight";
import { MihawkThemeProvider } from "./theme";

afterEach(cleanup);

const nextFrame = () => new Promise(requestAnimationFrame);

function Card({ label }: { label: string }) {
  return (
    <div
      style={{
        width: 220,
        height: 90,
        borderRadius: 10,
        background: "#111827",
        color: "#F1F5F9",
        display: "grid",
        placeItems: "center",
        fontFamily: "system-ui, sans-serif",
        fontSize: 14,
      }}
    >
      {label}
    </div>
  );
}

function Stage({ children, testId }: { children: React.ReactNode; testId: string }) {
  return (
    <div
      data-testid={testId}
      style={{ padding: 32, background: "#0B1120", display: "inline-block" }}
    >
      {children}
    </div>
  );
}

function ring(container: HTMLElement): HTMLSpanElement {
  const element = container.querySelector<HTMLSpanElement>(
    "[data-mihawk-effect='edge-light'] > span:last-child",
  );
  if (!element) throw new Error("Edge light ring not rendered");
  return element;
}

describe("EdgeLight (web)", () => {
  it("draws the frame for a given time before paint", () => {
    const { container } = render(
      <EdgeLight time={750} radius={10}>
        <Card label="travel @ 750ms" />
      </EdgeLight>,
    );
    const style = ring(container).style;
    // 750 ms at speed 1 is a quarter lap: the arc starts at 90°.
    expect(style.background).toContain("conic-gradient(from 90deg");
    expect(Number(style.opacity)).toBeCloseTo(0.85);
  });

  it("shows nothing for a hover trigger until engaged", () => {
    const { container, rerender } = render(
      <EdgeLight time={0} trigger="hover">
        <Card label="hover" />
      </EdgeLight>,
    );
    expect(Number(ring(container).style.opacity)).toBe(0);
    rerender(
      <EdgeLight time={0} trigger="hover" engaged>
        <Card label="hover" />
      </EdgeLight>,
    );
    expect(Number(ring(container).style.opacity)).toBeCloseTo(0.85);
  });

  it("moves when running and holds still when paused", async () => {
    const { container, rerender } = render(
      <EdgeLight speed={4}>
        <Card label="running" />
      </EdgeLight>,
    );
    const first = ring(container).style.background;
    for (let i = 0; i < 6; i++) await nextFrame();
    const moved = ring(container).style.background;
    expect(moved).not.toBe(first);

    rerender(
      <EdgeLight speed={4} paused>
        <Card label="running" />
      </EdgeLight>,
    );
    const held = ring(container).style.background;
    for (let i = 0; i < 6; i++) await nextFrame();
    expect(ring(container).style.background).toBe(held);
  });

  it("uses the theme's tokens", () => {
    const { container } = render(
      <MihawkThemeProvider mode="dark">
        <EdgeLight time={0} mode="focus">
          <Card label="dark" />
        </EdgeLight>
      </MihawkThemeProvider>,
    );
    // $color.primary in dark mode is #3B82F6 = rgb(59, 130, 246).
    expect(ring(container).style.background).toContain("rgb(59, 130, 246)");
  });

  it("looks right: travel, breathe, focus with a gradient", async () => {
    render(
      <Stage testId="edge-light-modes">
        <div style={{ display: "flex", gap: 32 }}>
          <EdgeLight time={500} radius={10} width={2} glow={10}>
            <Card label="travel" />
          </EdgeLight>
          <EdgeLight time={1500} radius={10} mode="breathe" width={2}>
            <Card label="breathe" />
          </EdgeLight>
          <EdgeLight
            time={0}
            radius={10}
            mode="focus"
            width={2}
            glow={12}
            color={{
              type: "conic",
              stops: [
                { color: "#22D3EE", position: 0 },
                { color: "#A855F7", position: 0.5 },
                { color: "#22D3EE", position: 1 },
              ],
            }}
          >
            <Card label="focus gradient" />
          </EdgeLight>
        </div>
      </Stage>,
    );
    await expect
      .element(page.getByTestId("edge-light-modes"))
      .toMatchScreenshot("edge-light-modes");
  });
});
