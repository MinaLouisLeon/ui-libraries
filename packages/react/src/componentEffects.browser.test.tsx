import type { LookFile } from "@mihawksolutions/core";
import { KITS, LOOK_VERSION } from "@mihawksolutions/core";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { Button } from "./Button";
import { Card } from "./Card";
import { Checkbox } from "./Checkbox";
import { Dialog } from "./Dialog";
import { MihawkMotionProvider } from "./motion";
import { TextField } from "./TextField";
import { MihawkThemeProvider } from "./theme";

afterEach(cleanup);

const look: LookFile = {
  lookVersion: LOOK_VERSION,
  name: "Effects",
  components: {
    button: {
      overrides: [
        {
          when: { kind: "primary" },
          effects: [{ effect: "edge-light", params: { trigger: "focus", glow: 0 } }],
        },
        {
          when: { kind: "secondary" },
          effects: [
            { effect: "material-surface", params: { material: "holo" } },
            { effect: "edge-light", params: { mode: "breathe", glow: 6 } },
          ],
        },
        // Not a built-in wrapper: skipped.
        { when: { kind: "ghost" }, effects: [{ effect: "someone-elses-wrapper" }] },
      ],
    },
    "text-field": { overrides: [{ effects: [{ effect: "edge-light" }] }] },
    checkbox: {
      overrides: [{ effects: [{ effect: "edge-light", params: { trigger: "focus", glow: 0 } }] }],
    },
    dialog: { overrides: [{ effects: [{ effect: "edge-light" }] }] },
  },
};

const box = (element: Element) => {
  const { width, height } = element.getBoundingClientRect();
  return { width, height };
};
const layers = (element: Element, effect: string) =>
  element.querySelectorAll<HTMLElement>(`:scope > [data-mihawk-layer="${effect}"]`);

describe("A look's effects on base components (web)", () => {
  it("draws them inside the component, which keeps its element and its box", () => {
    render(
      <>
        <MihawkThemeProvider look={look}>
          <Button label="Same" />
        </MihawkThemeProvider>
        <MihawkThemeProvider>
          <Button label="Same" />
        </MihawkThemeProvider>
      </>,
    );
    const [withEffect, without] = screen.getAllByRole("button", { name: "Same" });
    if (!withEffect || !without) throw new Error("two buttons");
    expect(layers(withEffect, "edge-light")).toHaveLength(1); // no glow: the ring alone
    expect(getComputedStyle(withEffect).position).toBe("relative");
    expect(box(withEffect)).toEqual(box(without));
    expect(withEffect.parentElement?.dataset["mihawkEffect"]).toBeUndefined();
  });

  it("only on the variants the look names, and only built-in wrappers", () => {
    render(
      <MihawkThemeProvider look={look}>
        <Button label="Ghost" kind="ghost" />
        <Button label="Danger" kind="danger" />
      </MihawkThemeProvider>,
    );
    for (const name of ["Ghost", "Danger"]) {
      expect(screen.getByRole("button", { name }).querySelector("[data-mihawk-layer]")).toBeNull();
    }
  });

  it("takes the component's corner radius, whatever the effect's radius setting", () => {
    render(
      <MihawkThemeProvider look={look} kit="material">
        <Button label="Pill" />
      </MihawkThemeProvider>,
    );
    const button = screen.getByRole("button", { name: "Pill" });
    const ring = layers(button, "edge-light")[0];
    expect(KITS.material.buttonRadius).toBe("$radius.full");
    expect(ring && getComputedStyle(ring).borderTopLeftRadius).toBe(
      getComputedStyle(button).borderTopLeftRadius,
    );
  });

  it("lights a focus-triggered edge while the component has focus", async () => {
    render(
      <MihawkMotionProvider reducedMotion>
        <MihawkThemeProvider look={look}>
          <Button label="Focus me" />
        </MihawkThemeProvider>
      </MihawkMotionProvider>,
    );
    const button = screen.getByRole("button", { name: "Focus me" });
    const ring = layers(button, "edge-light")[0];
    expect(Number(ring?.style.opacity)).toBe(0);
    button.focus();
    await waitFor(() => expect(Number(ring?.style.opacity)).toBeGreaterThan(0));
    button.blur();
    await waitFor(() => expect(Number(ring?.style.opacity)).toBe(0));
  });

  it("follows focus anywhere in the component, though drawn round a part of it", async () => {
    render(
      <MihawkMotionProvider reducedMotion>
        <MihawkThemeProvider look={look}>
          <Checkbox label="Agree" />
        </MihawkThemeProvider>
      </MihawkMotionProvider>,
    );
    const input = screen.getByRole("checkbox", { name: "Agree" });
    const ring = document.querySelector<HTMLElement>(
      '[data-mihawk-component="checkbox"] [data-mihawk-layer="edge-light"]',
    );
    // Drawn round the box, which isn't the input's parent.
    expect(ring?.parentElement?.contains(input)).toBe(false);
    expect(Number(ring?.style.opacity)).toBe(0);
    input.focus();
    await waitFor(() => expect(Number(ring?.style.opacity)).toBeGreaterThan(0));
  });

  it("goes round a text field's box, and inside a dialog's panel", () => {
    render(
      <MihawkThemeProvider look={look}>
        <TextField label="Name" />
        <Dialog open modal={false} title="Title" />
        <Card>Plain</Card>
      </MihawkThemeProvider>,
    );
    const input = screen.getByRole("textbox", { name: "Name" });
    const fieldBox = input.parentElement;
    expect(fieldBox && layers(fieldBox, "edge-light").length).toBeGreaterThan(0);
    const field = document.querySelector('[data-mihawk-component="text-field"]');
    expect(field && layers(field, "edge-light")).toHaveLength(0);
    const dialog = screen.getByRole("dialog", { name: "Title" });
    expect(layers(dialog, "edge-light").length).toBeGreaterThan(0);
    expect(getComputedStyle(dialog).position).not.toBe("relative");
    expect(document.querySelector('[data-mihawk-component="card"] [data-mihawk-layer]')).toBeNull();
  });

  it("looks right: a material surface behind the label, an edge light round it", async () => {
    render(
      // Time stands still, so the holographic shimmer holds.
      <MihawkMotionProvider reducedMotion timeScale={0}>
        <MihawkThemeProvider look={look}>
          <div data-testid="effects" style={{ display: "inline-flex", gap: 24, padding: 24 }}>
            <Button label="Secondary" kind="secondary" />
            <Button label="Primary" />
          </div>
        </MihawkThemeProvider>
      </MihawkMotionProvider>,
    );
    const secondary = screen.getByRole("button", { name: "Secondary" });
    await waitFor(() =>
      expect(layers(secondary, "material-surface")[0]?.dataset["renderer"]).toBe("webgl"),
    );
    await expect.element(page.getByTestId("effects")).toMatchScreenshot("component-effects");
  });
});
