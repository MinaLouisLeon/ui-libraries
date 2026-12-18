import type { LookFile } from "@mihawksolutions/core";
import { builtInEffects, createRegistry } from "@mihawksolutions/core";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { StudioApi, StudioFile } from "./looks/api";
import { createMemoryApi } from "./looks/api";
import { lookFileText } from "./looks/files";
import { emptyLook } from "./looks/ops";
import { Studio } from "./Studio";

const registry = createRegistry(builtInEffects);

afterEach(cleanup);

async function loaded() {
  await waitFor(() => expect(screen.queryByText("Loading looks…")).toBeNull());
}

/** A Studio with host-kept location, so tests can move between screens. */
async function renderStudio(api: StudioApi, location = "/looks") {
  const onLookChange = vi.fn<(look: LookFile) => void>();
  const view = (at: string) => (
    <div style={{ height: 800 }}>
      <Studio
        registry={registry}
        api={api}
        location={at}
        onNavigate={(next) => result.rerender(view(next))}
        onLookChange={onLookChange}
      />
    </div>
  );
  const result = render(view(location));
  await loaded();
  return { ...result, onLookChange, lastLook: () => onLookChange.mock.calls.at(-1)?.[0] };
}

const section = (name: string) => within(screen.getByRole("region", { name }));
const header = () => within(screen.getByRole("banner"));
const inspector = () => within(screen.getByRole("complementary", { name: "Inspector" }));

/** An api whose file picker returns the given files in turn. */
function apiWithFiles(...files: StudioFile[]) {
  const exportFile = vi.fn<(file: StudioFile) => Promise<void>>(() => Promise.resolve());
  const openFile = vi.fn(() => Promise.resolve(files.shift()));
  return { api: createMemoryApi({ exportFile, openFile }), exportFile, openFile };
}

describe("Looks", () => {
  it("saves the open look and finds it again after a reload", async () => {
    const api = createMemoryApi();
    await renderStudio(api, "/effect/edge-light");
    expect(header().queryByText("unsaved")).toBeNull(); // nothing to lose yet
    fireEvent.change(inspector().getByLabelText("ms-field-edge-light-width value"), {
      target: { value: "3" },
    });
    fireEvent.click(header().getByRole("button", { name: "Save" }));
    await waitFor(() => expect(header().queryByText("unsaved")).toBeNull());

    cleanup();
    const { lastLook } = await renderStudio(api, "/effect/edge-light");
    expect(header().queryByText("unsaved")).toBeNull();
    const width = inspector().getByLabelText<HTMLInputElement>("ms-field-edge-light-width value");
    expect(width.value).toBe("3");
    expect(lastLook()?.components).toEqual({
      "edge-light": { presets: { default: { params: { width: 3 } } } },
    }); // the host hears which look opened

    fireEvent.change(width, { target: { value: "4" } });
    expect(header().getByText("unsaved")).toBeTruthy();
  });

  it("renames, duplicates and deletes saved looks", async () => {
    await renderStudio(createMemoryApi());
    const name = section("Open look").getByLabelText("Name");
    fireEvent.change(name, { target: { value: "" } });
    expect(section("Open look").getByRole("alert").textContent).toMatch(/needs a name/);
    fireEvent.change(name, { target: { value: "Brand" } });
    fireEvent.blur(name);
    expect(screen.getByTestId("look-name").textContent).toBe("Brand");
    fireEvent.click(section("Open look").getByRole("button", { name: "Save" }));

    const brand = await screen.findByRole("listitem", { name: "Brand" });
    fireEvent.click(within(brand).getByRole("button", { name: "Duplicate" }));
    const copy = await screen.findByRole("listitem", { name: "Brand copy" });

    fireEvent.click(within(copy).getByRole("button", { name: "Delete" }));
    fireEvent.click(within(copy).getByRole("button", { name: "Delete for good" }));
    await waitFor(() => expect(screen.queryByRole("listitem", { name: "Brand copy" })).toBeNull());
    expect(screen.getByRole("listitem", { name: "Brand" })).toBeTruthy();
  });

  it("asks before throwing away unsaved changes", async () => {
    await renderStudio(createMemoryApi());
    const name = section("Open look").getByLabelText("Name");
    fireEvent.change(name, { target: { value: "Draft" } });
    fireEvent.blur(name);
    fireEvent.click(section("Open look").getByRole("button", { name: "New look" }));
    expect(screen.getByTestId("look-name").textContent).toBe("Draft");
    fireEvent.click(section("Open look").getByRole("button", { name: "Discard changes" }));
    expect(screen.getByTestId("look-name").textContent).toBe("Untitled look");
  });

  it("lists a damaged saved look with its problem, and lets it be deleted", async () => {
    const api = createMemoryApi({
      listLooks: () => Promise.resolve([{ id: "x", savedAt: "", look: { name: 3 } }]),
      deleteLook: vi.fn(() => Promise.resolve()),
    });
    await renderStudio(api);
    const damaged = screen.getByRole("listitem", { name: "Damaged look" });
    expect(within(damaged).getByRole("alert").textContent).toMatch(/lookVersion/);
    fireEvent.click(within(damaged).getByRole("button", { name: "Delete" }));
    fireEvent.click(within(damaged).getByRole("button", { name: "Delete for good" }));
    await waitFor(() => expect(api.deleteLook).toHaveBeenCalledWith("x"));
  });

  it("exports the open look as a .look.json with only its stored values", async () => {
    const { api, exportFile } = apiWithFiles();
    await renderStudio(api, "/effect/edge-light");
    fireEvent.click(inspector().getByRole("radio", { name: "breathe" }));
    fireEvent.click(screen.getByRole("button", { name: "Looks" }));
    fireEvent.click(section("Open look").getByRole("button", { name: "Export…" }));
    const file = exportFile.mock.calls[0]?.[0];
    expect(file?.name).toBe("untitled-look.look.json");
    expect(JSON.parse(file?.text ?? "")).toEqual({
      ...emptyLook(),
      components: { "edge-light": { presets: { default: { params: { mode: "breathe" } } } } },
    });
  });

  it("imports a look, and shows where a bad one goes wrong", async () => {
    const good = {
      ...emptyLook("Imported"),
      components: { "edge-light": { presets: { default: { params: { width: 5 } } } } },
    };
    const bad = {
      ...good,
      components: { "edge-light": { presets: { default: { params: { width: 99 } } } } },
    };
    const { api } = apiWithFiles(
      { name: "bad.look.json", text: JSON.stringify(bad) },
      { name: "good.look.json", text: lookFileText(good) },
    );
    await renderStudio(api);
    fireEvent.click(section("Open look").getByRole("button", { name: "Import look…" }));
    const alert = await section("Open look").findByRole("alert");
    expect(alert.textContent).toContain(
      "components › edge-light › presets › default › params › width",
    );
    expect(screen.getByTestId("look-name").textContent).toBe("Untitled look");

    fireEvent.click(section("Open look").getByRole("button", { name: "Import look…" }));
    await section("Open look").findByRole("status");
    expect(screen.getByTestId("look-name").textContent).toBe("Imported");
    expect(header().getByText("unsaved")).toBeTruthy();
  });

  it("previews with an imported tokens.json, and keeps it", async () => {
    const tokens = JSON.stringify({ color: { background: "#FF0000", primary: "#00AA00" } });
    const { api } = apiWithFiles(
      { name: "broken.json", text: JSON.stringify({ color: { background: "red" } }) },
      { name: "project.tokens.json", text: tokens },
    );
    await renderStudio(api);
    fireEvent.click(section("Tokens").getByRole("button", { name: "Import tokens.json…" }));
    expect((await section("Tokens").findByRole("alert")).textContent).toContain(
      "color › background",
    );

    fireEvent.click(section("Tokens").getByRole("button", { name: "Import tokens.json…" }));
    await section("Tokens").findByText("From “project.tokens.json”");
    fireEvent.click(screen.getByRole("button", { name: "Effects" }));
    fireEvent.click(screen.getByRole("button", { name: "Material surface" }));
    const stage = await screen.findByTestId("stage");
    expect(getComputedStyle(stage).backgroundColor).toBe("rgb(255, 0, 0)");

    cleanup();
    await renderStudio(api);
    expect(section("Tokens").getByText("From “project.tokens.json”")).toBeTruthy();
    fireEvent.click(section("Tokens").getByRole("button", { name: "Use default tokens" }));
    await section("Tokens").findByText("Default (mihawk-design Desktop / Web kit)");
  });
});

describe("Compare", () => {
  it("shows versions side by side and takes one into the open look", async () => {
    const api = createMemoryApi();
    await api.saveLook("wide", {
      ...emptyLook("Wide"),
      components: { "edge-light": { presets: { default: { params: { width: 6 } } } } },
    });
    const { lastLook } = await renderStudio(api, "/compare/edge-light");
    // The saved look opened at start; start from an empty one to compare against.
    fireEvent.click(screen.getByRole("button", { name: "Looks" }));
    fireEvent.click(section("Open look").getByRole("button", { name: "New look" }));
    fireEvent.click(screen.getByRole("button", { name: "Compare" }));

    const versions = () =>
      within(screen.getByRole("list", { name: "Versions" })).getAllByRole("listitem", {
        name: /^Version/,
      });
    const version = (index: number) => {
      const item = versions()[index];
      if (!item) throw new Error(`no version ${index + 1}`);
      return item;
    };
    expect(versions()).toHaveLength(2);
    for (const index of [1, 2]) {
      expect(screen.getByTestId(`version-${index}`).querySelector("*")).toBeTruthy();
    }
    fireEvent.change(screen.getByLabelText("Version 2 look"), { target: { value: "saved:wide" } });
    expect(within(version(1)).getByText("6")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "+ Add version" }));
    fireEvent.click(screen.getByRole("button", { name: "+ Add version" }));
    expect(versions()).toHaveLength(4);
    expect(screen.getByRole("button", { name: "+ Add version" })).toHaveProperty("disabled", true);
    fireEvent.click(screen.getByRole("button", { name: "Remove version 4" }));
    expect(versions()).toHaveLength(3);

    fireEvent.click(within(version(1)).getByRole("button", { name: "Use these settings" }));
    expect(lastLook()?.components["edge-light"]?.presets?.["default"]?.params).toEqual({
      width: 6,
    });
    expect(header().getByText("unsaved")).toBeTruthy();
  });
});
