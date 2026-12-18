import type { ComponentId } from "@mihawksolutions/core";
import { builtInEffects, createRegistry } from "@mihawksolutions/core";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { Studio } from "./Studio";

// Screenshot tests, kept apart from Components.browser.test.tsx: tsconfig.json leaves this file
// out (see there), and Vitest runs it without typechecking.

const registry = createRegistry(builtInEffects);

afterEach(cleanup);

async function renderStudio(location: string) {
  render(
    <div style={{ height: 900 }}>
      <Studio registry={registry} location={location} onNavigate={() => {}} />
    </div>,
  );
  await waitFor(() => expect(screen.queryByText("Loading looks…")).toBeNull());
}

const kitSelect = () => screen.getByRole("combobox", { name: "Kit" });

describe("Components look right", () => {
  it.each([
    ["desktop", "light"],
    ["ios", "dark"],
  ] as const)("gallery tiles in the %s kit, %s", async (kit, mode) => {
    await renderStudio("/components");
    fireEvent.change(kitSelect(), { target: { value: kit } });
    fireEvent.change(screen.getByRole("combobox", { name: "Mode" }), { target: { value: mode } });
    // A few tiles, each on its own: the whole grid is taller than the test window.
    for (const id of ["card", "top-bar", "dialog"] satisfies ComponentId[]) {
      await expect
        .element(page.getByTestId(`tile-${id}`))
        .toMatchScreenshot(`components-tile-${id}-${kit}-${mode}`);
    }
  });

  it.each(["button", "tab-bar", "dialog"] satisfies ComponentId[])(
    "%s page",
    async (componentId) => {
      await renderStudio(`/component/${componentId}`);
      await expect.element(page.getByTestId("stage")).toMatchScreenshot(`component-${componentId}`);
    },
  );
});
