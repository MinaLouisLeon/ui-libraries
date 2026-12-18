import type { LookFile } from "@mihawksolutions/core";
import { builtInEffects, createRegistry, validateLook } from "@mihawksolutions/core";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { inspectorFields } from "./inspector/fields";
import { PREVIEWS } from "./previews/registry";
import { Studio } from "./Studio";

const registry = createRegistry(builtInEffects);

afterEach(cleanup);

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Waits until the Studio has read its saved looks (async, even from memory). */
async function loaded() {
  await waitFor(() => expect(screen.queryByText("Loading looks…")).toBeNull());
}

async function renderStudio(effectId?: string) {
  const onLookChange = vi.fn<(look: LookFile) => void>();
  const onNavigate = vi.fn<(location: string) => void>();
  render(
    <div style={{ height: 800 }}>
      <Studio
        registry={registry}
        onLookChange={onLookChange}
        location={effectId === undefined ? "/" : `/effect/${effectId}`}
        onNavigate={onNavigate}
      />
    </div>,
  );
  await loaded();
  const lastLook = () => onLookChange.mock.calls.at(-1)?.[0];
  return { onLookChange, onNavigate, lastLook };
}

const inspector = () => within(screen.getByRole("complementary", { name: "Inspector" }));

describe("Gallery", () => {
  it("has a preview for every built-in effect", async () => {
    for (const effect of builtInEffects) expect(PREVIEWS[effect.id], effect.id).toBeDefined();
  });

  it("shows a live tile for every effect and filters by kind", async () => {
    await renderStudio();
    for (const effect of builtInEffects) {
      expect(screen.getByRole("button", { name: effect.name })).toBeTruthy();
    }
    fireEvent.click(screen.getByRole("radio", { name: "Wrappers" }));
    expect(screen.getByRole("button", { name: "Edge light" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Material surface" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Thinking indicator" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Liquid group" })).toBeNull();
    expect(screen.getByRole("button", { name: "Voice glow" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Voice ring" })).toBeNull();
  });

  it("opens the editor from a tile and goes back, without touching the page URL", async () => {
    const before = window.location.href;
    render(
      <div style={{ height: 800 }}>
        <Studio registry={registry} />
      </div>,
    );
    await loaded();
    fireEvent.click(screen.getByRole("button", { name: "Edge light" }));
    expect(await screen.findByRole("region", { name: "Edge light editor" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "← All effects" }));
    expect(await screen.findByRole("button", { name: "Liquid group" })).toBeTruthy();
    expect(window.location.href).toBe(before);
  });

  it("lets a host control which effect is open", async () => {
    const { onNavigate } = await renderStudio();
    fireEvent.click(screen.getByRole("button", { name: "Edge light" }));
    expect(onNavigate).toHaveBeenCalledWith("/effect/edge-light");
    // Controlled: nothing opens until the host passes the new value.
    expect(screen.queryByRole("region", { name: "Edge light editor" })).toBeNull();
  });

  it("says so for an effect that isn't registered", async () => {
    await renderStudio("nope");
    expect(screen.getByText("No effect called “nope”.")).toBeTruthy();
  });
});

describe("Inspector", () => {
  it("has a control for every setting except the previewed state", async () => {
    for (const effect of builtInEffects) {
      await renderStudio(effect.id);
      const fields = inspectorFields(effect);
      expect(fields.length).toBeGreaterThan(0);
      for (const field of fields) {
        expect(inspector().getByText(field.label), `${effect.id}.${field.key}`).toBeTruthy();
      }
      if (effect.states.length > 0) expect(inspector().queryByText("State")).toBeNull();
      cleanup();
    }
  });

  it("writes changes into the look, which stays valid, and resets them", async () => {
    const { lastLook } = await renderStudio("edge-light");
    fireEvent.change(inspector().getByLabelText("ms-field-edge-light-width value"), {
      target: { value: "3" },
    });
    fireEvent.click(inspector().getByRole("radio", { name: "breathe" }));
    expect(lastLook()?.components["edge-light"]?.presets?.["default"]?.params).toEqual({
      width: 3,
      mode: "breathe",
    });
    expect(validateLook(lastLook(), registry).ok).toBe(true);

    fireEvent.click(inspector().getByRole("button", { name: "Reset Width" }));
    expect(lastLook()?.components["edge-light"]?.presets?.["default"]?.params).toEqual({
      mode: "breathe",
    });
    fireEvent.click(inspector().getByRole("button", { name: "Reset all" }));
    expect(lastLook()?.components).toEqual({});
  });

  it("offers colour tokens first and shows errors instead of storing bad values", async () => {
    const { onLookChange, lastLook } = await renderStudio("thinking-indicator");
    const token = inspector().getByLabelText("ms-field-thinking-indicator-color token");
    fireEvent.change(token, { target: { value: "$color.danger" } });
    expect(lastLook()?.components["thinking-indicator"]?.presets?.["default"]?.params).toEqual({
      color: "$color.danger",
    });

    fireEvent.change(token, { target: { value: "__custom" } });
    const hex = inspector().getByLabelText("ms-field-thinking-indicator-color hex");
    const calls = onLookChange.mock.calls.length;
    fireEvent.change(hex, { target: { value: "blue" } });
    fireEvent.blur(hex);
    expect(inspector().getByRole("alert").textContent).toMatch(/hex/);
    expect(onLookChange.mock.calls.length).toBe(calls);
  });

  it("edits a gradient", async () => {
    const { lastLook } = await renderStudio("edge-light");
    fireEvent.click(inspector().getByRole("radio", { name: "Gradient" }));
    const color = () =>
      lastLook()?.components["edge-light"]?.presets?.["default"]?.params?.["color"];
    expect(color()).toMatchObject({ type: "conic", stops: [{}, {}] });
    fireEvent.click(inspector().getByRole("button", { name: "+ Add stop" }));
    expect((color() as { stops: unknown[] }).stops).toHaveLength(3);
    expect(validateLook(lastLook(), registry).ok).toBe(true);
  });
});

describe("State bar and playback", () => {
  it("previews states without changing the look", async () => {
    const { onLookChange } = await renderStudio("thinking-indicator");
    fireEvent.click(screen.getByRole("button", { name: "done" }));
    expect(screen.getByRole("status", { name: "Done" })).toBeTruthy();
    expect(onLookChange).not.toHaveBeenCalled();
  });

  it("shows trigger controls only for a triggered effect", async () => {
    await renderStudio("edge-light");
    expect(screen.queryByRole("button", { name: "On" })).toBeNull();
    fireEvent.click(inspector().getByRole("radio", { name: "hover" }));
    fireEvent.click(screen.getByRole("button", { name: "On" }));
    expect(screen.getByRole("button", { name: "On" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("pauses, plays and scrubs the stage", async () => {
    await renderStudio("thinking-indicator");
    const canvas = () => {
      const element = screen.getByTestId("stage").querySelector("canvas");
      if (!element) throw new Error("no canvas");
      return element.toDataURL();
    };
    await act(() => sleep(100));
    const playing = canvas();
    await act(() => sleep(150));
    expect(canvas()).not.toBe(playing);

    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    await act(() => sleep(50));
    const held = canvas();
    await act(() => sleep(150));
    expect(canvas()).toBe(held);

    const scrubber = within(screen.getByRole("group", { name: "Playback" })).getByRole("slider");
    fireEvent.change(scrubber, { target: { value: "1200" } });
    expect(screen.getByText("1.2s")).toBeTruthy();
    const at1200 = canvas();
    fireEvent.change(scrubber, { target: { value: "1800" } });
    await act(() => sleep(30));
    expect(canvas()).not.toBe(at1200);

    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    expect(screen.getByText("live")).toBeTruthy();
  });

  it("drives a voice effect from the level bar, which other effects don't have", async () => {
    await renderStudio("voice-glow");
    const levelBar = within(screen.getByRole("group", { name: "Level" }));
    expect(
      levelBar.getByRole("button", { name: "Made-up voice" }).getAttribute("aria-pressed"),
    ).toBe("true");
    const glow = () => {
      const layer = screen
        .getByTestId("stage")
        .querySelector<HTMLElement>('[data-mihawk-layer="voice-glow"]');
      if (!layer) throw new Error("no glow");
      return Number(layer.style.opacity);
    };
    fireEvent.click(levelBar.getByRole("button", { name: "Slider" }));
    const slider = levelBar.getByRole("slider", { name: "Level value" });
    fireEvent.change(slider, { target: { value: "1" } });
    await waitFor(() => expect(glow()).toBeGreaterThan(0.7));
    fireEvent.change(slider, { target: { value: "0" } });
    await waitFor(() => expect(glow()).toBeLessThan(0.2));
    cleanup();

    await renderStudio("thinking-indicator");
    expect(screen.queryByRole("group", { name: "Level" })).toBeNull();
  });

  it("plays the reveal from the state bar, and covers again for loading", async () => {
    const { onLookChange } = await renderStudio("reveal-loader");
    const layer = () =>
      screen.getByTestId("stage").querySelector('[data-mihawk-layer="reveal-loader"]');
    expect(layer()).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "revealed" }));
    expect(layer()).not.toBeNull();
    await waitFor(() => expect(layer()).toBeNull(), { timeout: 3000 });
    expect(screen.getByRole("img", { name: "Sample picture" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "loading" }));
    expect(layer()).not.toBeNull();
    expect(onLookChange).not.toHaveBeenCalled();
  });

  it("plays the screen wave from the sample screen's button", async () => {
    const { onLookChange } = await renderStudio("screen-wave");
    const stage = within(screen.getByTestId("stage"));
    const layer = () =>
      screen.getByTestId("stage").querySelector('[data-mihawk-layer="screen-wave"]');
    expect(layer()).toBeNull();
    fireEvent.click(stage.getByRole("button", { name: "Open" }));
    expect(layer()).not.toBeNull();
    await waitFor(() => expect(stage.getByText("Message")).toBeTruthy(), { timeout: 3000 });
    await waitFor(() => expect(layer()).toBeNull(), { timeout: 3000 });
    expect(onLookChange).not.toHaveBeenCalled();
  });

  it("applies stage options", async () => {
    await renderStudio("material-surface");
    const stage = screen.getByTestId("stage");
    fireEvent.change(screen.getByLabelText("Mode"), { target: { value: "dark" } });
    fireEvent.click(screen.getByLabelText("RTL"));
    fireEvent.change(screen.getByLabelText("Place"), { target: { value: "card" } });
    expect(stage.dataset["mode"]).toBe("dark");
    expect(stage.getAttribute("dir")).toBe("rtl");
    expect(stage.querySelector('[data-placement="card"]')).toBeTruthy();
  });
});
