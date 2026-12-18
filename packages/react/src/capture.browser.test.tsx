// Every effect captured with html-to-image (the library mihawk-design uses for screenshots),
// because the concept promises that captures show the same frame as the page (§2).
import { cleanup, render } from "@testing-library/react";
import { toCanvas } from "html-to-image";
import { afterEach, describe, expect, it } from "vitest";
import { EdgeLight } from "./EdgeLight";
import { LiquidGroup, LiquidItem } from "./LiquidGroup";
import { MaterialSurface } from "./MaterialSurface";
import { ThinkingIndicator } from "./ThinkingIndicator";

afterEach(cleanup);

const BACKGROUND = [11, 17, 32];

async function capture(node: React.ReactElement) {
  const { getByTestId } = render(
    <div
      data-testid="frame"
      style={{ display: "inline-block", padding: 10, background: "#0B1120" }}
    >
      {node}
    </div>,
  );
  const canvas = await toCanvas(getByTestId("frame"), { pixelRatio: 1 });
  const ctx = canvas.getContext("2d");
  return (x: number, y: number) => Array.from(ctx?.getImageData(x, y, 1, 1).data ?? []).slice(0, 3);
}

const isBackground = (rgb: number[]) =>
  rgb.every((value, i) => Math.abs(value - (BACKGROUND[i] ?? 0)) < 6);

describe("html-to-image captures", () => {
  it("Thinking indicator", async () => {
    const at = await capture(<ThinkingIndicator time={0} state="done" size={60} color="#FFFFFF" />);
    // The check mark's last dot (top right of the box) is drawn in the success colour.
    expect(isBackground(at(10 + 60 * 0.81, 10 + 60 * 0.29))).toBe(false);
  });

  it("Material surface", async () => {
    const at = await capture(
      <MaterialSurface time={0}>
        <div style={{ width: 120, height: 50 }} />
      </MaterialSurface>,
    );
    expect(isBackground(at(70, 35))).toBe(false);
  });

  it("Liquid group", async () => {
    const at = await capture(
      <LiquidGroup width={120} height={60} fill="#FFFFFF" time={0} state="open" blur={12}>
        <LiquidItem x={-27} y={0} width={48} height={48} />
        <LiquidItem x={27} y={0} width={48} height={48} />
      </LiquidGroup>,
    );
    // The bridge between the two items survives the capture.
    expect(Math.min(...at(70, 40))).toBeGreaterThan(200);
  });

  // Known bug (found in step 2d): html-to-image drops the CSS mask that cuts Edge light's gradient
  // down to a ring, so the capture shows the whole box filled. This test fails until it is fixed;
  // `it.fails` turns red when the fix lands, as a reminder to make it a normal test.
  it.fails("Edge light (known bug: the ring mask is lost in captures)", async () => {
    const at = await capture(
      <EdgeLight time={0} mode="focus" width={3}>
        <div style={{ width: 120, height: 50 }} />
      </EdgeLight>,
    );
    expect(isBackground(at(70, 35))).toBe(true);
  });
});
