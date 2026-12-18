import { MATERIALS } from "@mihawksolutions/core";
import { cleanup, render } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { MaterialRenderer } from "./materialRenderer";
import { MaterialSurface } from "./MaterialSurface";

afterEach(cleanup);

function Label({ children, dark = false }: { children: ReactNode; dark?: boolean }) {
  return (
    <div
      style={{
        width: 180,
        height: 52,
        display: "grid",
        placeItems: "center",
        fontFamily: "system-ui, sans-serif",
        fontSize: 15,
        fontWeight: 600,
        color: dark ? "#0F172A" : "#F8FAFC",
      }}
    >
      {children}
    </div>
  );
}

const surfaces = (container: HTMLElement) => [
  ...container.querySelectorAll<HTMLElement>("[data-mihawk-effect='material-surface']"),
];
const canvasOf = (surface: HTMLElement) => {
  const canvas = surface.querySelector("canvas");
  if (!canvas) throw new Error("No canvas: the surface is using the CSS look");
  return canvas;
};
const pixel = (canvas: HTMLCanvasElement, x: number, y: number) =>
  Array.from(canvas.getContext("2d")?.getImageData(x, y, 1, 1).data ?? []);

describe("MaterialSurface (web)", () => {
  it("the test browser has WebGL2, so the surface really uses the shader", () => {
    expect(document.createElement("canvas").getContext("webgl2")).not.toBeNull();
    const { container } = render(
      <MaterialSurface time={0}>
        <Label>Metal</Label>
      </MaterialSurface>,
    );
    expect(surfaces(container)[0]?.dataset.renderer).toBe("webgl");
  });

  it("draws a readable frame into a 2D canvas (what page captures read)", () => {
    const { container } = render(
      <MaterialSurface time={0} radius={12}>
        <Label>Metal</Label>
      </MaterialSurface>,
    );
    const canvas = canvasOf(surfaces(container)[0] as HTMLElement);
    expect(canvas.width).toBe(Math.round(180 * window.devicePixelRatio));
    const middle = pixel(canvas, canvas.width / 2, canvas.height / 2);
    expect(middle[3]).toBe(255);
    // Rounded corners: the very corner pixel is outside the surface.
    expect(pixel(canvas, 0, 0)[3]).toBe(0);
    expect(canvas.toDataURL().length).toBeGreaterThan(1000);
  });

  it("the same time and light give the same picture; another light changes it", () => {
    const view = (light: { x: number; y: number }) => (
      <MaterialSurface time={500} light={light}>
        <Label>Metal</Label>
      </MaterialSurface>
    );
    const { container, rerender } = render(view({ x: 0.3, y: -0.4 }));
    const canvas = () => canvasOf(surfaces(container)[0] as HTMLElement);
    const first = canvas().toDataURL();
    rerender(view({ x: -0.8, y: 0.5 }));
    expect(canvas().toDataURL()).not.toBe(first);
    rerender(view({ x: 0.3, y: -0.4 }));
    expect(canvas().toDataURL()).toBe(first);
  });

  it("twenty surfaces share one WebGL context", () => {
    const { container } = render(
      <div style={{ display: "flex", flexWrap: "wrap" }}>
        {Array.from({ length: 20 }, (_, i) => (
          <MaterialSurface key={i} time={i * 100} material={MATERIALS[i % 4]}>
            <Label>{i}</Label>
          </MaterialSurface>
        ))}
      </div>,
    );
    const all = surfaces(container);
    expect(all).toHaveLength(20);
    for (const surface of all) {
      expect(surface.dataset.renderer).toBe("webgl");
      // Each visible canvas is 2D; none of them holds a WebGL context of its own.
      expect(canvasOf(surface).getContext("webgl2")).toBeNull();
    }
  });

  it("falls back to a CSS look without WebGL2", () => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      kind: string,
      ...rest: unknown[]
    ) {
      if (kind === "webgl2") return null;
      return (original as (...args: unknown[]) => unknown).call(this, kind, ...rest);
    } as typeof original;
    MaterialRenderer.resetForTests();
    try {
      const { container } = render(
        <MaterialSurface material="holo">
          <Label dark>Holo</Label>
        </MaterialSurface>,
      );
      const surface = surfaces(container)[0] as HTMLElement;
      expect(surface.dataset.renderer).toBe("css");
      expect(surface.querySelector("canvas")).toBeNull();
      expect(surface.querySelector("span")?.style.background).toContain("linear-gradient");
    } finally {
      HTMLCanvasElement.prototype.getContext = original;
      MaterialRenderer.resetForTests();
    }
  });

  it("looks right: every material on dark and light", async () => {
    render(
      <div data-testid="materials" style={{ display: "inline-grid" }}>
        {(["#0B1120", "#E2E8F0"] as const).map((background) => (
          <div key={background} style={{ display: "flex", gap: 20, padding: 20, background }}>
            {MATERIALS.map((material) => (
              <MaterialSurface
                key={material}
                material={material}
                time={0}
                light={{ x: 0.3, y: -0.4 }}
                radius={12}
              >
                <Label dark={!(material === "glass" && background === "#0B1120")}>{material}</Label>
              </MaterialSurface>
            ))}
          </div>
        ))}
      </div>,
    );
    await expect.element(page.getByTestId("materials")).toMatchScreenshot("materials");
  });
});
