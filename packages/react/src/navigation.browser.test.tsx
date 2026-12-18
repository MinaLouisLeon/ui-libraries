import type { ColorMode } from "@mihawksolutions/core";
import { DEFAULT_TOKENS, KIT_TOKENS, resolveColor } from "@mihawksolutions/core";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Dialog } from "./Dialog";
import { Sidebar, SidebarItem } from "./Sidebar";
import { TabBar } from "./TabBar";
import { MihawkThemeProvider } from "./theme";
import { TopBar } from "./TopBar";

afterEach(cleanup);

function rgb(token: string, mode: ColorMode = "light", tokens = DEFAULT_TOKENS) {
  const hex = resolveColor(token, tokens, mode).slice(1);
  const [r, g, b] = [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
}

const css = (element: Element) => getComputedStyle(element);

const Folder = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M3 6h6l2 2h10v11H3z" />
  </svg>
);

const TABS = [{ label: "Home" }, { label: "Explore" }, { label: "Profile" }];

describe("TopBar (web)", () => {
  it("is a header with the title as its heading, and named buttons", async () => {
    const onBack = vi.fn();
    const onMore = vi.fn();
    render(<TopBar title="Inbox" onBack={onBack} onMore={onMore} />);
    const bar = screen.getByRole("banner");
    expect([css(bar).height, css(bar).backgroundColor]).toEqual(["56px", rgb("$color.surface")]);
    expect(screen.getByRole("heading", { level: 1, name: "Inbox" })).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Back" }));
    await userEvent.click(screen.getByRole("button", { name: "More" }));
    expect([onBack, onMore].map((fn) => fn.mock.calls.length)).toEqual([1, 1]);
  });

  it("has no back button without onBack, and takes the app's actions", () => {
    render(<TopBar title="Home" actions={<button type="button">Edit</button>} />);
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
    expect(screen.queryByRole("button", { name: "More" })).toBeNull();
    expect(screen.getByRole("button", { name: "Edit" })).toBeTruthy();
  });

  it("centres the title in the iOS kit, in the primary colour's buttons", () => {
    render(
      <MihawkThemeProvider kit="ios">
        <TopBar title="Settings" onBack={() => {}} />
      </MihawkThemeProvider>,
    );
    expect(css(screen.getByRole("heading")).textAlign).toBe("center");
    expect(css(screen.getByRole("banner")).height).toBe("52px");
    const back = screen.getByRole("button", { name: "Back" }).querySelector("svg") as Element;
    expect(back.getAttribute("stroke")).toBe(
      resolveColor("$color.primary", KIT_TOKENS.ios, "light"),
    );
  });

  it("keeps the iOS title centred when there is nothing at the end", () => {
    render(
      <MihawkThemeProvider kit="ios">
        <div style={{ width: 390 }}>
          <TopBar title="Settings" onBack={() => {}} />
        </div>
      </MihawkThemeProvider>,
    );
    const bar = screen.getByRole("banner").getBoundingClientRect();
    const title = screen.getByRole("heading").getBoundingClientRect();
    expect(title.left - bar.left).toBeCloseTo(bar.right - title.right, 0);
  });

  it("flips the back chevron in right-to-left layouts", () => {
    render(
      <div dir="rtl">
        <TopBar title="RTL" onBack={() => {}} />
      </div>,
    );
    const back = screen.getByRole("button", { name: "Back" }).querySelector("svg") as Element;
    expect(css(back).transform).toBe("matrix(-1, 0, 0, 1, 0, 0)");
  });
});

function Tabs({ onChange }: { onChange?: (index: number) => void }) {
  const [active, setActive] = useState(0);
  return (
    <TabBar
      tabs={TABS}
      active={active}
      onChange={(index) => {
        setActive(index);
        onChange?.(index);
      }}
    />
  );
}

describe("TabBar (web)", () => {
  it("is a tab list with one selected tab", async () => {
    const onChange = vi.fn();
    render(<Tabs onChange={onChange} />);
    expect(screen.getByRole("tablist")).toBeTruthy();
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((tab) => tab.getAttribute("aria-selected"))).toEqual([
      "true",
      "false",
      "false",
    ]);
    await userEvent.click(screen.getByRole("tab", { name: "Profile" }));
    expect(onChange).toHaveBeenLastCalledWith(2);
    expect(screen.getByRole("tab", { name: "Profile" }).getAttribute("aria-selected")).toBe("true");
  });

  it("moves with the arrow keys, Home and End, as one tab stop", async () => {
    render(<Tabs />);
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((tab) => tab.tabIndex)).toEqual([0, -1, -1]);
    tabs[0]?.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(tabs[1]);
    expect(tabs[1]?.getAttribute("aria-selected")).toBe("true");
    await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(document.activeElement).toBe(tabs[2]); // wraps around
    await userEvent.keyboard("{Home}");
    expect(document.activeElement).toBe(tabs[0]);
    await userEvent.keyboard("{End}");
    expect(document.activeElement).toBe(tabs[2]);
  });

  it("keeps its own selection when `active` isn't given", async () => {
    const onChange = vi.fn();
    render(<TabBar tabs={TABS} defaultActive={1} onChange={onChange} />);
    const tabs = screen.getAllByRole("tab");
    expect(tabs[1]?.getAttribute("aria-selected")).toBe("true");
    await userEvent.click(tabs[2] as Element);
    expect(tabs[2]?.getAttribute("aria-selected")).toBe("true");
    expect(onChange).toHaveBeenLastCalledWith(2);
  });

  it("keeps moving focus when the app holds `active` back", async () => {
    render(<TabBar tabs={TABS} active={0} />);
    const tabs = screen.getAllByRole("tab");
    tabs[0]?.focus();
    await userEvent.keyboard("{ArrowRight}{ArrowRight}");
    expect(document.activeElement).toBe(tabs[2]);
    expect(tabs[0]?.getAttribute("aria-selected")).toBe("true");
  });

  it("mirrors the arrow keys in right-to-left layouts", async () => {
    render(
      <div dir="rtl">
        <Tabs />
      </div>,
    );
    const tabs = screen.getAllByRole("tab");
    tabs[0]?.focus();
    await userEvent.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(tabs[1]);
  });

  it("underlines the selected tab on desktop", () => {
    render(<TabBar tabs={TABS} active={1} />);
    const [home, explore] = screen.getAllByRole("tab");
    expect(css(screen.getByRole("tablist")).height).toBe("44px");
    expect(home?.querySelectorAll("span").length).toBe(1);
    const line = explore?.querySelectorAll("span")[1] as Element;
    expect([css(line).height, css(line).backgroundColor]).toEqual(["2px", rgb("$color.primary")]);
  });

  it("is a bottom bar of icon tabs on phones, with the kit's icons by default", () => {
    render(
      <MihawkThemeProvider kit="material">
        <TabBar tabs={[...TABS, { label: "Files", icon: <Folder /> }]} />
      </MihawkThemeProvider>,
    );
    const tokens = KIT_TOKENS.material;
    expect(css(screen.getByRole("tablist")).height).toBe("80px");
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((tab) => tab.querySelectorAll("svg").length)).toEqual([1, 1, 1, 1]);
    const pill = tabs[0]?.querySelector("span") as Element;
    expect([css(pill).width, css(pill).backgroundColor]).toEqual([
      "64px",
      rgb("$color.primaryContainer", "light", tokens),
    ]);
    expect(css(tabs[1]?.querySelector("span") as Element).backgroundColor).toBe("rgba(0, 0, 0, 0)");
  });
});

describe("Sidebar (web)", () => {
  it("is a named navigation of links and buttons, marking the current page", async () => {
    const onClick = vi.fn();
    render(
      <Sidebar title="Mihawk">
        <SidebarItem label="Files" icon={<Folder />} href="#files" active />
        <SidebarItem label="Shared" onClick={onClick} />
      </Sidebar>,
    );
    const nav = screen.getByRole("navigation", { name: "Mihawk" });
    expect([css(nav).width, css(nav).backgroundColor]).toEqual(["240px", rgb("$color.surface")]);
    const files = screen.getByRole("link", { name: "Files" });
    expect(files.getAttribute("aria-current")).toBe("page");
    expect(css(files).backgroundColor).toBe(rgb("$color.primaryContainer"));
    expect(css(screen.getByText("Files")).color).toBe(rgb("$color.primary"));
    const shared = screen.getByRole("button", { name: "Shared" });
    expect(shared.getAttribute("aria-current")).toBeNull();
    await userEvent.click(shared);
    expect(onClick).toHaveBeenCalledOnce();
  });
});

function Confirm({ onConfirm }: { onConfirm?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Delete…
      </button>
      <Dialog
        open={open}
        title="Delete file?"
        message="This can't be undone."
        confirmLabel="Delete"
        onConfirm={() => {
          onConfirm?.();
          setOpen(false);
        }}
        onCancel={() => setOpen(false)}
      />
    </>
  );
}

describe("Dialog (web)", () => {
  it("is hidden until open, then a modal named by its title and message", async () => {
    render(<Confirm />);
    expect(screen.queryByRole("dialog")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Delete…" }));
    const dialog = screen.getByRole("dialog", { name: "Delete file?" });
    expect(dialog.getAttribute("aria-describedby")).toBe(
      screen.getByText("This can't be undone.").id,
    );
    expect([css(dialog).width, css(dialog).backgroundColor, css(dialog).display]).toEqual([
      "400px",
      rgb("$color.surface"),
      "flex",
    ]);
    // Focus moves in; the page behind is out of reach.
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(document.querySelector(":modal")).toBe(dialog);
  });

  it("cancels with Escape and the Cancel button, and confirms with OK", async () => {
    const onConfirm = vi.fn();
    render(<Confirm onConfirm={onConfirm} />);
    const open = () => userEvent.click(screen.getByRole("button", { name: "Delete…" }));
    await open();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await open();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    await open();
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("cancels on a press on the dimmed page", async () => {
    const onCancel = vi.fn();
    render(<Dialog open title="Title" onCancel={onCancel} />);
    await userEvent.click(document.body, { position: { x: 5, y: 5 } });
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it("can draw the panel in place, without a modal or moving focus", () => {
    const view = (open: boolean) => (
      <>
        <button type="button">Elsewhere</button>
        <Dialog open={open} modal={false} title="Preview" />
      </>
    );
    const { rerender } = render(view(false));
    const elsewhere = screen.getByRole("button", { name: "Elsewhere" });
    elsewhere.focus();
    rerender(view(true));
    expect(css(screen.getByRole("dialog", { name: "Preview" })).display).toBe("flex");
    expect(document.querySelector(":modal")).toBeNull();
    expect(document.activeElement).toBe(elsewhere);
  });

  it("uses the kit's Button variants for its actions", () => {
    render(<Dialog open title="Title" />);
    const [cancel, ok] = ["Cancel", "OK"].map((name) => screen.getByRole("button", { name }));
    expect(css(cancel as Element).backgroundColor).toBe("rgba(0, 0, 0, 0)");
    expect(css(ok as Element).backgroundColor).toBe(rgb("$color.primary"));
  });
});

function Navigation() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <TopBar title="Inbox" onBack={() => {}} onMore={() => {}} />
      <TabBar tabs={TABS} active={1} />
      <div style={{ display: "flex", gap: 12, height: 168 }}>
        <Sidebar title="Mihawk">
          <SidebarItem label="Files" icon={<Folder />} active />
          <SidebarItem label="Shared" icon={<Folder />} />
          <SidebarItem label="Trash" icon={<Folder />} />
        </Sidebar>
      </div>
    </div>
  );
}

/** Moves the real pointer off the components, so nothing shows its hover tint. */
async function parkPointer() {
  await userEvent.hover(screen.getByTestId("park"));
}

const Park = () => <div data-testid="park" style={{ width: 40, height: 40 }} />;

describe("Navigation components look like the kit", () => {
  it.each(["light", "dark"] as const)("in %s", async (mode) => {
    render(
      <>
        <Park />
        <MihawkThemeProvider mode={mode}>
          <div
            data-testid="navigation"
            style={{
              padding: 16,
              width: 560,
              background: resolveColor("$color.background", DEFAULT_TOKENS, mode),
              fontFamily: "system-ui, sans-serif",
            }}
          >
            <Navigation />
          </div>
        </MihawkThemeProvider>
      </>,
    );
    await parkPointer();
    await expect.element(page.getByTestId("navigation")).toMatchScreenshot(`navigation-${mode}`);
  });

  it.each(["ios", "material"] as const)("in the %s kit", async (kit) => {
    render(
      <>
        <Park />
        <MihawkThemeProvider kit={kit}>
          <div
            data-testid="kit"
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 12,
              padding: 16,
              width: 390,
              background: resolveColor("$color.background", KIT_TOKENS[kit], "light"),
              fontFamily: "system-ui, sans-serif",
            }}
          >
            <TopBar title="Inbox" onBack={() => {}} onMore={() => {}} />
            <TabBar tabs={TABS} active={0} />
          </div>
        </MihawkThemeProvider>
      </>,
    );
    await parkPointer();
    await expect.element(page.getByTestId("kit")).toMatchScreenshot(`navigation-${kit}`);
  });

  it.each(["desktop", "ios"] as const)("dialog in the %s kit", async (kit) => {
    render(
      <MihawkThemeProvider kit={kit}>
        <Dialog open title="Delete file?" message="This can't be undone." confirmLabel="Delete" />
      </MihawkThemeProvider>,
    );
    const dialog = page.getByRole("dialog");
    // The focused Cancel button would show no ring (focus came from script), but blur it anyway.
    (document.activeElement as HTMLElement | null)?.blur();
    await expect.element(dialog).toMatchScreenshot(`dialog-${kit}`);
  });
});
