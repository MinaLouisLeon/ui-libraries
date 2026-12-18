import type { KitId, Tokens } from "@mihawksolutions/core";
import {
  COMPONENTS,
  DEFAULT_TOKENS,
  KIT_TOKENS,
  builtInEffects,
  createRegistry,
  resolveColor,
} from "@mihawksolutions/core";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { ComponentPage } from "./components/ComponentPage";
import type { ComponentStage } from "./components/componentStage";
import { DEFAULT_COMPONENT_STAGE, KIT_IDS, variantCombinations } from "./components/componentStage";
import { emptyLook } from "./looks/ops";
import { Studio } from "./Studio";

const registry = createRegistry(builtInEffects);

afterEach(cleanup);

function rgb(token: string, tokens: Tokens, mode: "light" | "dark" = "light") {
  const hex = resolveColor(token, tokens, mode).slice(1);
  const [r, g, b] = [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
}

async function renderStudio(location: string, tokens?: Tokens) {
  const onNavigate = vi.fn<(location: string) => void>();
  const view = render(
    <div style={{ height: 900 }}>
      <Studio
        registry={registry}
        location={location}
        onNavigate={onNavigate}
        {...(tokens ? { tokens } : {})}
      />
    </div>,
  );
  await waitFor(() => expect(screen.queryByText("Loading looks…")).toBeNull());
  return { onNavigate, view };
}

const kitSelect = () => screen.getByRole("combobox", { name: "Kit" });

describe("Components gallery", () => {
  it("has a tab, and a live tile for every component", async () => {
    const { onNavigate } = await renderStudio("/components");
    expect(screen.getByRole("button", { name: "Components" }).getAttribute("aria-current")).toBe(
      "page",
    );
    expect(screen.getByText(`${COMPONENTS.length} components`)).toBeTruthy();
    for (const definition of COMPONENTS) {
      expect(screen.getByRole("button", { name: definition.name })).toBeTruthy();
    }
    fireEvent.click(screen.getByRole("button", { name: "Tab bar" }));
    expect(onNavigate).toHaveBeenLastCalledWith("/component/tab-bar");
  });

  it("keeps the tiles' own controls out of reach", async () => {
    await renderStudio("/components");
    const tile = screen.getByTestId("tile-button");
    expect(tile.inert).toBe(true);
    // Browsers leave inert content out of the accessibility tree and focus order, so the
    // toasts don't announce themselves and the samples' controls can't be reached.
    const statuses = screen.getAllByRole("status");
    expect(statuses.length).toBeGreaterThan(0);
    for (const status of statuses) expect(status.closest("[inert]")).not.toBeNull();
    const sample = within(tile).getByRole("button", { name: "Continue" });
    expect(sample.closest("[inert]")).toBe(tile);
    // The dialog tile draws its panel in place, not as a modal over the Studio.
    expect(document.querySelector(":modal")).toBeNull();
  });

  it("switches kit, with the kit's own tokens", async () => {
    await renderStudio("/components");
    const primary = () =>
      getComputedStyle(
        within(screen.getByTestId("tile-button")).getByText("Continue").parentElement as Element,
      ).backgroundColor;
    expect(primary()).toBe(rgb("$color.primary", DEFAULT_TOKENS));
    fireEvent.change(kitSelect(), { target: { value: "ios" } });
    expect(primary()).toBe(rgb("$color.primary", KIT_TOKENS.ios));
    expect(screen.getAllByText(/Only in mihawk-design's Desktop \/ Web kit/)).toHaveLength(2);
  });

  it("keeps the project's tokens in every kit", async () => {
    const tokens = KIT_TOKENS.material;
    await renderStudio("/components", tokens);
    expect(screen.getByText("Project tokens")).toBeTruthy();
    fireEvent.change(kitSelect(), { target: { value: "ios" } });
    const button = within(screen.getByTestId("tile-button")).getByText("Continue")
      .parentElement as Element;
    expect(getComputedStyle(button).backgroundColor).toBe(rgb("$color.primary", tokens));
  });
});

describe("Component page", () => {
  it("shows every variant, live, and goes back", async () => {
    const { onNavigate } = await renderStudio("/component/button");
    const variants = within(screen.getByRole("list", { name: "Variants" })).getAllByRole(
      "listitem",
    );
    expect(variants).toHaveLength(4 * 2 * 2);
    expect(variants[0]?.getAttribute("aria-label")).toBe("primary · md · default");
    const disabled = within(screen.getByRole("listitem", { name: "danger · sm · disabled" }));
    expect((disabled.getByRole("button") as HTMLButtonElement).disabled).toBe(true);
    // Samples are live here: focus reaches them.
    await userEvent.tab();
    fireEvent.click(screen.getByRole("button", { name: "← All components" }));
    expect(onNavigate).toHaveBeenLastCalledWith("/components");
  });

  it("applies the stage: mode and RTL", async () => {
    await renderStudio("/component/top-bar");
    fireEvent.change(screen.getByRole("combobox", { name: "Mode" }), {
      target: { value: "dark" },
    });
    fireEvent.click(screen.getByRole("checkbox", { name: "RTL" }));
    const stage = screen.getByTestId("stage");
    expect([stage.dataset["mode"], stage.dir]).toEqual(["dark", "rtl"]);
    const bar = screen.getAllByRole("banner").at(-1) as Element;
    expect(getComputedStyle(bar).backgroundColor).toBe(
      rgb("$color.surface", DEFAULT_TOKENS, "dark"),
    );
  });

  it("says so for a component that doesn't exist", async () => {
    await renderStudio("/component/nope");
    expect(screen.getByText("No component called “nope”.")).toBeTruthy();
  });

  it.each(KIT_IDS)("draws every variant of every component in the %s kit", (kit: KitId) => {
    const stage: ComponentStage = { ...DEFAULT_COMPONENT_STAGE, kit };
    for (const definition of COMPONENTS) {
      const { unmount } = render(
        <ComponentPage
          definition={definition}
          stage={stage}
          onStage={() => {}}
          projectTokens={undefined}
          look={emptyLook()}
          onLookChange={() => {}}
          registry={registry}
        />,
      );
      expect(
        screen.getAllByTestId("variant-label").map((label) => label.textContent),
        definition.id,
      ).toHaveLength(variantCombinations(definition.axes).length);
      unmount();
    }
  });
});

describe("Component styles panel", () => {
  const panel = () => within(screen.getByRole("complementary", { name: "Component styles" }));
  const sample = (label: string) =>
    within(screen.getByRole("listitem", { name: label })).getByRole("button");
  const tokens = KIT_TOKENS.desktop;

  it("restyles only the chosen variants, and resets", async () => {
    await renderStudio("/component/button");
    const primaryBefore = getComputedStyle(sample("primary · md · default")).backgroundColor;
    const secondaryBefore = getComputedStyle(sample("secondary · md · default")).backgroundColor;

    fireEvent.change(panel().getByRole("combobox", { name: "kind" }), {
      target: { value: "primary" },
    });
    fireEvent.change(panel().getByRole("combobox", { name: "ms-style-button-root-fill token" }), {
      target: { value: "$color.danger" },
    });

    await waitFor(() =>
      expect(getComputedStyle(sample("primary · md · default")).backgroundColor).toBe(
        rgb("$color.danger", tokens),
      ),
    );
    expect(getComputedStyle(sample("primary · sm · default")).backgroundColor).toBe(
      rgb("$color.danger", tokens),
    );
    expect(getComputedStyle(sample("secondary · md · default")).backgroundColor).toBe(
      secondaryBefore,
    );
    expect(panel().getByRole("list", { name: "Changes in this look" }).textContent).toContain(
      "kind: primary",
    );

    fireEvent.click(panel().getByRole("button", { name: "Reset Background" }));
    await waitFor(() =>
      expect(getComputedStyle(sample("primary · md · default")).backgroundColor).toBe(
        primaryBefore,
      ),
    );
    expect(panel().queryByRole("button", { name: "Reset Background" })).toBeNull();
  });

  it("starts afresh on another component", async () => {
    const { view } = await renderStudio("/component/button");
    const kind = () => panel().getByRole("combobox", { name: "kind" }) as HTMLSelectElement;
    fireEvent.change(kind(), { target: { value: "primary" } });
    expect(kind().value).toBe("primary");
    // The icon button also has a "kind" axis, but no "primary" value.
    view.rerender(
      <div style={{ height: 900 }}>
        <Studio registry={registry} location="/component/icon-button" onNavigate={() => {}} />
      </div>,
    );
    await waitFor(() => expect(screen.getByRole("listitem", { name: "filled" })).toBeTruthy());
    expect(kind().value).toBe("");
    fireEvent.change(
      panel().getByRole("combobox", { name: "ms-style-icon-button-root-fill token" }),
      {
        target: { value: "$color.danger" },
      },
    );
    expect(panel().queryByRole("alert")).toBeNull();
    expect(panel().getByRole("list", { name: "Changes in this look" }).textContent).toContain(
      "every variant",
    );
  });

  const layersIn = (label: string, effect: string) =>
    sample(label).querySelectorAll(`[data-mihawk-layer="${effect}"]`);

  it("puts effects on the chosen variants, sets them up and takes them off", async () => {
    await renderStudio("/component/button");
    fireEvent.change(panel().getByRole("combobox", { name: "kind" }), {
      target: { value: "primary" },
    });
    fireEvent.change(panel().getByRole("combobox", { name: "Add an effect" }), {
      target: { value: "edge-light" },
    });
    await waitFor(() => expect(layersIn("primary · md · default", "edge-light").length).toBe(2));
    expect(layersIn("primary · sm · disabled", "edge-light").length).toBe(2);
    expect(layersIn("secondary · md · default", "edge-light").length).toBe(0);

    // Glow 0 draws the ring alone. The corner radius isn't offered: it follows the button.
    const edge = within(panel().getByRole("region", { name: "Edge light" }));
    expect(edge.queryByLabelText("Radius")).toBeNull();
    fireEvent.change(edge.getByRole("spinbutton", { name: /glow/i }), { target: { value: "0" } });
    await waitFor(() => expect(layersIn("primary · md · default", "edge-light").length).toBe(1));
    expect(edge.getByRole("button", { name: "Reset Edge light Glow" })).toBeTruthy();
    expect(panel().getByRole("list", { name: "Changes in this look" }).textContent).toContain(
      "Edge light",
    );

    fireEvent.click(edge.getByRole("button", { name: "Remove Edge light" }));
    await waitFor(() => expect(layersIn("primary · md · default", "edge-light").length).toBe(0));
    expect(panel().getByText("None yet.")).toBeTruthy();
  });

  it("draws a material surface on all sixteen buttons from one WebGL context", async () => {
    await renderStudio("/component/button");
    fireEvent.change(panel().getByRole("combobox", { name: "Add an effect" }), {
      target: { value: "material-surface" },
    });
    await waitFor(() => {
      const surfaces = document.querySelectorAll<HTMLElement>(
        '[aria-label="Variants"] [data-mihawk-layer="material-surface"]',
      );
      expect(surfaces).toHaveLength(16);
      for (const surface of surfaces) expect(surface.dataset["renderer"]).toBe("webgl");
    });
  });

  it("keeps tab bar effects on the whole bar", async () => {
    await renderStudio("/component/tab-bar");
    fireEvent.change(panel().getByRole("combobox", { name: "active" }), {
      target: { value: "second" },
    });
    expect(panel().getByText(/Effects go round the whole tab bar/)).toBeTruthy();
    expect(panel().queryByRole("combobox", { name: "Add an effect" })).toBeNull();
  });
});
