import type { ColorMode } from "@mihawksolutions/core";
import { DEFAULT_TOKENS, resolveColor } from "@mihawksolutions/core";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Avatar } from "./Avatar";
import { Badge } from "./Badge";
import { ListItem } from "./ListItem";
import { MihawkThemeProvider } from "./theme";
import { Toast } from "./Toast";

afterEach(cleanup);

function rgb(token: string, mode: ColorMode = "light") {
  const hex = resolveColor(token, DEFAULT_TOKENS, mode).slice(1);
  const [r, g, b] = [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
}

const css = (element: Element) => getComputedStyle(element);

const PICTURE =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='8' height='8'><rect width='8' height='4' fill='%23c2410c'/><rect y='4' width='8' height='4' fill='%23fdba74'/></svg>";
const BROKEN = "data:image/png;base64,AAAA";

const Folder = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M3 6h6l2 2h10v11H3z" />
  </svg>
);

describe("Badge (web)", () => {
  it("is a pill in each tone", () => {
    render(
      <>
        <Badge label="Neutral" />
        <Badge label="Primary" tone="primary" />
        <Badge label="Danger" tone="danger" />
      </>,
    );
    const neutral = css(screen.getByText("Neutral"));
    expect([neutral.backgroundColor, neutral.color, neutral.borderTopLeftRadius]).toEqual([
      rgb("$color.surfaceVariant"),
      rgb("$color.textMuted"),
      "9999px",
    ]);
    expect(css(screen.getByText("Primary")).color).toBe(rgb("$color.primary"));
    expect(css(screen.getByText("Danger")).backgroundColor).toBe(rgb("$color.danger"));
  });
});

describe("Avatar (web)", () => {
  it("shows initials on a tint, named for screen readers", () => {
    render(<Avatar initials="MS" label="Mina S." />);
    const avatar = screen.getByRole("img", { name: "Mina S." });
    expect([css(avatar).width, css(avatar).backgroundColor]).toEqual([
      "40px",
      rgb("$color.primaryContainer"),
    ]);
    expect(avatar.textContent).toBe("MS");
  });

  it("covers the initials with the picture, and falls back when it fails", async () => {
    render(
      <>
        <Avatar initials="AB" label="ok" image={PICTURE} size="lg" />
        <Avatar initials="CD" label="broken" image={BROKEN} size="sm" />
      </>,
    );
    const ok = screen.getByRole("img", { name: "ok" });
    expect(css(ok).width).toBe("56px");
    expect(ok.querySelector("img")).not.toBeNull();
    const broken = screen.getByRole("img", { name: "broken" });
    expect(css(broken).width).toBe("32px");
    await waitFor(() => expect(broken.querySelector("img")).toBeNull());
  });
});

describe("ListItem (web)", () => {
  it("is a plain row without onClick, and a button with it", async () => {
    const onClick = vi.fn();
    render(
      <>
        <ListItem title="Static" subtitle="No action" />
        <ListItem title="Settings" subtitle="Wi-Fi, Bluetooth" onClick={onClick} />
      </>,
    );
    expect(screen.queryByRole("button", { name: /Static/ })).toBeNull();
    const row = screen.getByRole("button", { name: /Settings/ });
    await userEvent.click(row);
    expect(onClick).toHaveBeenCalledOnce();
    expect(row.querySelector("svg")).not.toBeNull(); // the chevron
    expect(screen.getByText("Static").closest("div")?.querySelector("svg")).toBeNull();
  });

  it("takes the kit's height and colours, and cuts the subtitle to one line", () => {
    render(
      <div style={{ width: 240 }}>
        <ListItem
          title="Title"
          subtitle="A subtitle that is far too long to fit on a single line"
          icon={<Folder />}
        />
      </div>,
    );
    const row = screen.getByText("Title").parentElement?.parentElement as Element;
    expect([css(row).minHeight, css(row).backgroundColor]).toEqual(["44px", rgb("$color.surface")]);
    const subtitle = screen.getByText(/A subtitle/);
    expect([css(subtitle).whiteSpace, css(subtitle).textOverflow]).toEqual(["nowrap", "ellipsis"]);
    expect(subtitle.scrollWidth).toBeGreaterThan(subtitle.clientWidth);
  });

  it("flips the chevron in right-to-left layouts", () => {
    render(
      <>
        <ListItem title="ltr" onClick={() => {}} />
        <div dir="rtl">
          <ListItem title="rtl" onClick={() => {}} />
        </div>
      </>,
    );
    const chevron = (name: string) =>
      screen.getByRole("button", { name }).querySelector("svg") as Element;
    expect(css(chevron("ltr")).transform).toBe("none");
    expect(css(chevron("rtl")).transform).toBe("matrix(-1, 0, 0, 1, 0, 0)");
  });

  it("can't be pressed when disabled", () => {
    const onClick = vi.fn();
    render(<ListItem title="Off" onClick={onClick} disabled />);
    const row = screen.getByRole("button", { name: /Off/ });
    fireEvent.click(row);
    expect(onClick).not.toHaveBeenCalled();
    expect(css(row).opacity).toBe("0.4");
  });
});

describe("Toast (web)", () => {
  it("is a polite status, or an alert for errors", () => {
    render(
      <>
        <Toast message="Saved" />
        <Toast message="Upload failed" tone="error" />
      </>,
    );
    const saved = screen.getByRole("status");
    expect(saved.textContent).toBe("Saved");
    expect(css(saved).backgroundColor).toBe(rgb("$color.text"));
    expect(css(screen.getByText("Saved")).color).toBe(rgb("$color.background"));
    expect(screen.getByRole("alert").textContent).toBe("Upload failed");
  });

  it("draws the tone's icon in the tone's colour", () => {
    render(<Toast message="Done" tone="success" />);
    const icon = screen.getByRole("status").querySelector("svg") as Element;
    expect(icon.getAttribute("stroke")).toBe(
      resolveColor("$color.success", DEFAULT_TOKENS, "light"),
    );
  });
});

function Display() {
  return (
    <>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <Badge label="New" />
        <Badge label="Primary" tone="primary" />
        <Badge label="Success" tone="success" />
        <Badge label="Danger" tone="danger" />
        <Avatar initials="AB" size="sm" />
        <Avatar initials="MS" />
        <Avatar initials="LG" size="lg" />
        <Avatar initials="IM" image={PICTURE} />
      </div>
      <div>
        <ListItem
          title="Profile"
          subtitle="Name, photo and email"
          icon={<Folder />}
          onClick={() => {}}
        />
        <ListItem title="Plain row" />
        <ListItem title="Disabled" subtitle="Can't open" onClick={() => {}} disabled />
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Toast message="Saved" />
        <Toast message="Uploaded" tone="success" />
        <Toast message="Upload failed" tone="error" />
      </div>
    </>
  );
}

/** Moves the real pointer off the rows, so no row shows its hover tint in a screenshot. */
async function parkPointer() {
  await userEvent.hover(screen.getByTestId("park"));
}

const Park = () => <div data-testid="park" style={{ width: 40, height: 40 }} />;

describe("Display components look like the kit", () => {
  it("in light and dark", async () => {
    render(
      <>
        <Park />
        <div data-testid="display" style={{ display: "inline-flex", flexDirection: "column" }}>
          {(["light", "dark"] as const).map((mode) => (
            <MihawkThemeProvider key={mode} mode={mode}>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                  padding: 16,
                  width: 560,
                  background: resolveColor("$color.background", DEFAULT_TOKENS, mode),
                  fontFamily: "system-ui, sans-serif",
                }}
              >
                <Display />
              </div>
            </MihawkThemeProvider>
          ))}
        </div>
      </>,
    );
    await parkPointer();
    await expect.element(page.getByTestId("display")).toMatchScreenshot("display");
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
              width: 560,
              fontFamily: "system-ui, sans-serif",
            }}
          >
            <Display />
          </div>
        </MihawkThemeProvider>
      </>,
    );
    await parkPointer();
    await expect.element(page.getByTestId("kit")).toMatchScreenshot(`display-${kit}`);
  });
});
