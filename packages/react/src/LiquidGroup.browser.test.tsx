import { cleanup, render } from "@testing-library/react";
import { toCanvas } from "html-to-image";
import { afterEach, describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { LiquidGroup, LiquidItem } from "./LiquidGroup";

afterEach(cleanup);

const frames = async (count: number) => {
  for (let i = 0; i < count; i++) await new Promise(requestAnimationFrame);
};

const contents = (container: HTMLElement) => [
  ...container.querySelectorAll<HTMLElement>("[data-liquid-content]"),
];
/** The item's centre offset from the group's centre, read from its content transform. */
const offset = (element: HTMLElement | undefined) => {
  const match = /translate\(([-\d.e]+)px, ([-\d.e]+)px\)$/.exec(element?.style.transform ?? "");
  return match ? { x: Number(match[1]), y: Number(match[2]) } : undefined;
};

function Label({ children }: { children: string }) {
  return (
    <span style={{ color: "#FFFFFF", font: "600 18px system-ui, sans-serif" }}>{children}</span>
  );
}

function Fab(props: {
  state?: "closed" | "open";
  paused?: boolean;
  time?: number;
  speed?: number;
}) {
  return (
    <LiquidGroup width={240} height={240} fill="#2563EB" {...props}>
      <LiquidItem x={0} y={0} width={64} height={64}>
        <Label>+</Label>
      </LiquidItem>
      <LiquidItem x={-70} y={-60} width={48} height={48}>
        <Label>A</Label>
      </LiquidItem>
      <LiquidItem x={0} y={-92} width={48} height={48}>
        <Label>B</Label>
      </LiquidItem>
      <LiquidItem x={70} y={-60} width={48} height={48}>
        <Label>C</Label>
      </LiquidItem>
    </LiquidGroup>
  );
}

describe("LiquidGroup (web)", () => {
  it("keeps its filter inside its own subtree, with a safe id", () => {
    const { container } = render(<Fab />);
    const layer = container.querySelector<HTMLElement>("[data-liquid-layer]");
    const id = /url\(#?"?#?([^")]+)"?\)/.exec(layer?.style.filter ?? "")?.[1] ?? "";
    expect(id).toMatch(/^mihawk-liquid-[A-Za-z0-9_-]+$/);
    expect(layer?.querySelector(`filter[id="${id}"]`)).not.toBeNull();
    // Content is not inside the filtered layer, so it stays crisp.
    for (const content of contents(container)) expect(layer?.contains(content)).toBe(false);
  });

  it("starts at rest: an open group is already open on the first frame", async () => {
    const { container } = render(<Fab state="open" />);
    expect(offset(contents(container)[1])).toEqual({ x: -70, y: -60 });
    await frames(5);
    expect(offset(contents(container)[1])).toEqual({ x: -70, y: -60 });
  });

  it("springs open, holds when paused, and arrives", async () => {
    const { container, rerender } = render(<Fab />);
    expect(offset(contents(container)[2])).toEqual({ x: 0, y: 0 });
    rerender(<Fab state="open" />);
    await frames(8);
    const moving = offset(contents(container)[2]);
    expect(moving?.y).toBeLessThan(0);
    expect(moving?.y).toBeGreaterThan(-92);

    rerender(<Fab state="open" paused />);
    const held = offset(contents(container)[2]);
    await frames(6);
    expect(offset(contents(container)[2])).toEqual(held);

    rerender(<Fab state="open" speed={3} />);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    const arrived = offset(contents(container)[2]);
    expect(arrived?.y).toBeCloseTo(-92, 0);
  });

  it("with `time`, items sit at their targets", () => {
    const { container } = render(<Fab state="open" time={0} />);
    expect(offset(contents(container)[3])).toEqual({ x: 70, y: -60 });
    expect(contents(container)[3]?.style.opacity).toBe("1");
  });

  it("melts close items together, keeps apart items apart, and keeps a lone item's size", async () => {
    const pair = (gap: number) => (
      <div data-testid="pair" style={{ display: "inline-block", background: "#FFFFFF" }}>
        <LiquidGroup width={200} height={80} fill="#2563EB" time={0} state="open" blur={12}>
          <LiquidItem x={-(24 + gap / 2)} y={0} width={48} height={48} />
          <LiquidItem x={24 + gap / 2} y={0} width={48} height={48} />
        </LiquidGroup>
      </div>
    );
    const sample = async () => {
      const canvas = await toCanvas(page.getByTestId("pair").element() as HTMLElement, {
        pixelRatio: 1,
      });
      const ctx = canvas.getContext("2d");
      const row = Array.from(ctx?.getImageData(0, 40, 200, 1).data ?? []);
      const blue = (x: number) => (row[x * 4 + 2] ?? 0) > 200 && (row[x * 4] ?? 255) < 120;
      return { middle: blue(100), filled: Array.from({ length: 200 }, (_, x) => blue(x)) };
    };

    const { rerender } = render(pair(6));
    expect((await sample()).middle).toBe(true);

    rerender(pair(40));
    const apart = await sample();
    expect(apart.middle).toBe(false);
    // The left item spans x = 56–104 → in the page, 200/2 − 44 − 24 … check its width instead:
    const left = apart.filled.slice(0, 100);
    const width = left.filter(Boolean).length;
    expect(width).toBeGreaterThanOrEqual(44);
    expect(width).toBeLessThanOrEqual(50);
  });

  it("looks right: closed, open, and melting", async () => {
    render(
      <div data-testid="liquid" style={{ display: "flex", gap: 8, background: "#F8FAFC" }}>
        <Fab state="closed" time={0} />
        <Fab state="open" time={0} />
        <LiquidGroup width={240} height={240} fill="#7C3AED" time={0} state="open" blur={14}>
          <LiquidItem x={-24} y={0} width={64} height={64} />
          <LiquidItem x={28} y={-8} width={44} height={44} />
          <LiquidItem x={4} y={40} width={36} height={36} />
        </LiquidGroup>
      </div>,
    );
    await expect.element(page.getByTestId("liquid")).toMatchScreenshot("liquid-group");
  });
});
