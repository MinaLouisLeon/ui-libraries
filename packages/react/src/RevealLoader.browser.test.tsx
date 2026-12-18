import { REVEAL_PATTERNS } from "@mihawksolutions/core";
import { cleanup, render, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { MihawkMotionProvider } from "./motion";
import { RevealLoader } from "./RevealLoader";

afterEach(cleanup);

const layer = () =>
  document.querySelector<HTMLCanvasElement>('[data-mihawk-layer="reveal-loader"]');
const root = () => document.querySelector<HTMLElement>('[data-mihawk-effect="reveal-loader"]');

/** A stand-in for an image (a gradient, nothing to load), rounded like the loader. */
const Picture = () => (
  <div
    style={{
      width: 160,
      height: 100,
      borderRadius: 6,
      background: "linear-gradient(135deg, #F97316, #7C3AED)",
    }}
  />
);

/** A two-tone 8 × 8 PNG (built in: nothing loads from the network). */
const PHOTO =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAGElEQVR4nGM45MiDFTFQUeLvrhKsiIoSAJCXZ0EGKesnAAAAAElFTkSuQmCC";

/** Share of the canvas's pixels that are drawn (alpha > 0). */
function covered(canvas: HTMLCanvasElement | null): number {
  const ctx = canvas?.getContext("2d");
  if (!canvas || !ctx) return 0;
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let count = 0;
  for (let i = 3; i < data.length; i += 4) if ((data[i] ?? 0) > 0) count++;
  return count / (data.length / 4);
}

describe("RevealLoader (web)", () => {
  it("covers its content while loading, and says it is busy", () => {
    render(
      <RevealLoader time={300}>
        <Picture />
      </RevealLoader>,
    );
    expect(root()?.getAttribute("aria-busy")).toBe("true");
    expect(layer()?.getAttribute("aria-hidden")).toBe("true");
    expect(covered(layer())).toBeGreaterThan(0.99);
  });

  it("shows content that is already revealed at once", () => {
    render(
      <RevealLoader state="revealed">
        <Picture />
      </RevealLoader>,
    );
    expect(layer()).toBeNull();
    expect(root()?.getAttribute("aria-busy")).toBeNull();
  });

  it("at a given time of the reveal, uncovers part of it", () => {
    for (const pattern of REVEAL_PATTERNS) {
      render(
        <RevealLoader state="revealed" pattern={pattern} time={350}>
          <Picture />
        </RevealLoader>,
      );
      const share = covered(layer());
      expect(share, pattern).toBeGreaterThan(0.15);
      expect(share, pattern).toBeLessThan(0.85);
      cleanup();
    }
  });

  it("plays the reveal live, then removes the placeholder, and covers again for new content", async () => {
    const { rerender } = render(
      <RevealLoader duration={150}>
        <Picture />
      </RevealLoader>,
    );
    expect(layer()).not.toBeNull();
    rerender(
      <RevealLoader duration={150} state="revealed">
        <Picture />
      </RevealLoader>,
    );
    expect(layer()).not.toBeNull();
    await waitFor(() => expect(layer()).toBeNull());
    rerender(
      <RevealLoader duration={150} state="loading">
        <Picture />
      </RevealLoader>,
    );
    expect(covered(layer())).toBeGreaterThan(0.99);
  });

  it("fades evenly with reduced motion", () => {
    render(
      <MihawkMotionProvider reducedMotion>
        <RevealLoader state="revealed" pattern="pixels" time={350}>
          <Picture />
        </RevealLoader>
      </MihawkMotionProvider>,
    );
    // Every pixel is drawn, equally see-through: no seams where cells meet.
    expect(covered(layer())).toBeGreaterThan(0.99);
    const canvas = layer();
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) throw new Error("no canvas");
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const alphas = new Set<number>();
    for (let i = 3; i < data.length; i += 4) alphas.add(data[i] ?? 0);
    expect(Math.max(...alphas) - Math.min(...alphas)).toBeLessThanOrEqual(2);
  });

  it("follows a real image's load event", async () => {
    function Photo() {
      const [loaded, setLoaded] = useState(false);
      return (
        <RevealLoader state={loaded ? "revealed" : "loading"} duration={100}>
          <img
            src={PHOTO}
            width={160}
            height={100}
            alt="Photo"
            onLoad={() => setLoaded(true)}
            style={{ display: "block", borderRadius: 6 }}
          />
        </RevealLoader>
      );
    }
    render(<Photo />);
    await waitFor(() => expect(root()?.getAttribute("data-state")).toBe("revealed"));
    await waitFor(() => expect(layer()).toBeNull());
  });
});

describe("RevealLoader looks right", () => {
  it("each pattern loading and halfway through the reveal, at a still frame", async () => {
    render(
      <div
        data-testid="reveal"
        style={{
          display: "inline-grid",
          gridTemplateColumns: "repeat(3, auto)",
          gap: 16,
          padding: 16,
        }}
      >
        {REVEAL_PATTERNS.map((pattern) => (
          <RevealLoader key={`l-${pattern}`} pattern={pattern} time={900}>
            <Picture />
          </RevealLoader>
        ))}
        {REVEAL_PATTERNS.map((pattern) => (
          <RevealLoader key={`r-${pattern}`} pattern={pattern} state="revealed" time={350}>
            <Picture />
          </RevealLoader>
        ))}
      </div>,
    );
    await expect.element(page.getByTestId("reveal")).toMatchScreenshot("reveal-patterns");
  });
});
