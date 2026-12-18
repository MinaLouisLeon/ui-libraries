// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createBrowserApi, STORAGE_PREFIX } from "./browserApi";
import { emptyLook } from "./looks/ops";

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("browser api", () => {
  it("saves, lists and deletes looks in local storage", async () => {
    const api = createBrowserApi();
    const saved = await api.saveLook("a", emptyLook("Brand"));
    expect(saved.look).toEqual(emptyLook("Brand"));
    localStorage.setItem("someone-else", "{}");
    expect(await api.listLooks()).toEqual([saved]);
    expect(localStorage.getItem(`${STORAGE_PREFIX}look/a`)).toContain('"Brand"');

    await api.deleteLook("a");
    expect(await api.listLooks()).toEqual([]);
    expect(localStorage.getItem("someone-else")).toBe("{}");
  });

  it("still lists a damaged entry, so it can be deleted", async () => {
    localStorage.setItem(`${STORAGE_PREFIX}look/broken`, "{ not json");
    expect(await createBrowserApi().listLooks()).toEqual([
      { id: "broken", savedAt: "", look: undefined },
    ]);
  });

  it("keeps the imported tokens file", async () => {
    const api = createBrowserApi();
    expect(await api.loadTokens()).toBeUndefined();
    await api.saveTokens({ name: "tokens.json", text: "{}" });
    expect(await api.loadTokens()).toEqual({ name: "tokens.json", text: "{}" });
    await api.saveTokens(undefined);
    expect(await api.loadTokens()).toBeUndefined();
  });

  it("exports as a download", async () => {
    const createObjectURL = vi.fn(() => "blob:look");
    Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    await createBrowserApi().exportFile?.({ name: "brand.look.json", text: "{}" });
    expect(click).toHaveBeenCalledOnce();
    const link = click.mock.contexts[0] as HTMLAnchorElement;
    expect(link.download).toBe("brand.look.json");
    expect(link.href).toBe("blob:look");
  });

  it("imports with a file picker, and gives nothing on cancel", async () => {
    const click = vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(() => {});
    const api = createBrowserApi();
    const lastInput = () => click.mock.contexts.at(-1) as HTMLInputElement | undefined;

    const picked = api.openFile?.("look");
    let input = lastInput();
    expect(input?.type).toBe("file");
    Object.defineProperty(input, "files", {
      value: [new File(['{"a":1}'], "brand.look.json")],
    });
    input?.dispatchEvent(new Event("change"));
    expect(await picked).toEqual({ name: "brand.look.json", text: '{"a":1}' });

    const cancelled = api.openFile?.("tokens");
    input = lastInput();
    input?.dispatchEvent(new Event("cancel"));
    expect(await cancelled).toBeUndefined();
  });
});
