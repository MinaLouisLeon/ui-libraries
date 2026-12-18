import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { STORAGE_PREFIX } from "./browserApi";
import { StandaloneStudio } from "./StandaloneStudio";

function clearStorage() {
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith(STORAGE_PREFIX)) localStorage.removeItem(key);
  }
}

afterEach(() => {
  cleanup();
  clearStorage();
  history.replaceState(null, "", location.pathname + location.search);
});

async function renderApp() {
  render(
    <div style={{ height: 800 }}>
      <StandaloneStudio />
    </div>,
  );
  await waitFor(() => expect(screen.queryByText("Loading looks…")).toBeNull());
}

const header = () => within(screen.getByRole("banner"));

describe("Standalone app", () => {
  it("keeps its place in the URL hash and its looks in local storage", async () => {
    clearStorage();
    await renderApp();

    fireEvent.click(screen.getByRole("button", { name: "Edge light" }));
    await waitFor(() => expect(location.hash).toBe("#/effect/edge-light"));
    const inspector = within(await screen.findByRole("complementary", { name: "Inspector" }));
    fireEvent.change(inspector.getByLabelText("ms-field-edge-light-width value"), {
      target: { value: "5" },
    });
    fireEvent.click(header().getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(header().getByRole("button", { name: "Save" })).toHaveProperty("disabled", true),
    );

    fireEvent.click(screen.getByRole("button", { name: "Looks" }));
    await waitFor(() => expect(location.hash).toBe("#/looks"));
    expect(await screen.findByRole("region", { name: "Saved looks" })).toBeTruthy();

    // A reload: same hash, a new app, looks read back from local storage.
    cleanup();
    await renderApp();
    expect(screen.getByRole("region", { name: "Saved looks" })).toBeTruthy();
    expect(screen.getByRole("listitem", { name: "Untitled look" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Effects" }));
    await waitFor(() => expect(location.hash).toBe(""));
    fireEvent.click(screen.getByRole("button", { name: "Edge light" }));
    const reloaded = within(await screen.findByRole("complementary", { name: "Inspector" }));
    expect(reloaded.getByLabelText<HTMLInputElement>("ms-field-edge-light-width value").value).toBe(
      "5",
    );
  });
});
