import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { MihawkMotionProvider } from "./motion";
import { useFrameLoop } from "./useFrameLoop";
import { useReducedMotion } from "./useReducedMotion";

afterEach(cleanup);

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function Clock({ onTime }: { onTime: (time: number) => void }) {
  useFrameLoop(true, onTime);
  return null;
}

function Reduced() {
  return <span data-testid="reduced">{String(useReducedMotion())}</span>;
}

describe("MihawkMotionProvider", () => {
  it("scales animation time", async () => {
    const normal = { time: 0 };
    const slow = { time: 0 };
    render(
      <>
        <Clock onTime={(t) => (normal.time = t)} />
        <MihawkMotionProvider timeScale={0.25}>
          <Clock onTime={(t) => (slow.time = t)} />
        </MihawkMotionProvider>
      </>,
    );
    await sleep(400);
    expect(normal.time).toBeGreaterThan(200);
    expect(slow.time / normal.time).toBeCloseTo(0.25, 1);
  });

  it("stops time at a scale of 0", async () => {
    const frozen = { time: 0 };
    render(
      <MihawkMotionProvider timeScale={0}>
        <Clock onTime={(t) => (frozen.time = t)} />
      </MihawkMotionProvider>,
    );
    await sleep(150);
    expect(frozen.time).toBe(0);
  });

  it("overrides the system's reduced-motion setting", () => {
    const { getAllByTestId } = render(
      <>
        <Reduced />
        <MihawkMotionProvider reducedMotion>
          <Reduced />
        </MihawkMotionProvider>
      </>,
    );
    expect(getAllByTestId("reduced").map((el) => el.textContent)).toEqual(["false", "true"]);
  });
});
