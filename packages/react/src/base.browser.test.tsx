import type { ColorMode } from "@mihawksolutions/core";
import { DEFAULT_TOKENS, resolveColor } from "@mihawksolutions/core";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Button } from "./Button";
import { Card } from "./Card";
import { TextField } from "./TextField";
import { MihawkThemeProvider } from "./theme";

afterEach(cleanup);

/** Computed colours come back as rgb(); the tokens are hex. */
function rgb(token: string, mode: ColorMode = "light") {
  const hex = resolveColor(token, DEFAULT_TOKENS, mode).slice(1);
  const [r, g, b] = [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
}

const css = (element: Element) => getComputedStyle(element);

const Plus = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M8 3v10M3 8h10" />
  </svg>
);

function Sheet({
  mode,
  width = 520,
  children,
}: {
  mode: ColorMode;
  width?: number;
  children: ReactNode;
}) {
  return (
    <MihawkThemeProvider mode={mode}>
      <div
        style={{
          padding: 16,
          display: "flex",
          flexDirection: "column",
          gap: 12,
          width,
          background: resolveColor("$color.background", DEFAULT_TOKENS, mode),
          fontFamily: "system-ui, sans-serif",
        }}
      >
        {children}
      </div>
    </MihawkThemeProvider>
  );
}

describe("Button (web)", () => {
  it("is a real button that doesn't submit forms by default", () => {
    const onClick = vi.fn();
    render(<Button label="Save" onClick={onClick} />);
    const button = screen.getByRole("button", { name: "Save" });
    expect(button.getAttribute("type")).toBe("button");
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("can't be pressed when disabled, and fades like the kit", () => {
    const onClick = vi.fn();
    render(<Button label="Save" disabled onClick={onClick} />);
    const button = screen.getByRole<HTMLButtonElement>("button", { name: "Save" });
    expect(button.disabled).toBe(true);
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
    expect(css(button).opacity).toBe("0.4");
  });

  it("takes the kit's colours and sizes", () => {
    render(
      <>
        <Button label="Primary" />
        <Button label="Secondary" kind="secondary" size="sm" />
        <Button label="Danger" kind="danger" />
      </>,
    );
    const primary = screen.getByRole("button", { name: "Primary" });
    expect(css(primary).backgroundColor).toBe(rgb("$color.primary"));
    expect(css(primary).height).toBe("36px");
    expect(css(primary).paddingInlineStart).toBe("24px");
    const secondary = screen.getByRole("button", { name: "Secondary" });
    expect(css(secondary).backgroundColor).toBe(rgb("$color.primaryContainer"));
    expect(css(secondary).color).not.toBe(""); // label colour is on the label span
    expect(css(secondary).height).toBe("29px");
    expect(css(screen.getByText("Secondary")).color).toBe(rgb("$color.primary"));
    expect(css(screen.getByText("Secondary")).fontSize).toBe("12px");
    expect(css(screen.getByRole("button", { name: "Danger" })).backgroundColor).toBe(
      rgb("$color.danger"),
    );
  });

  it("asks for Inter, then the system font (generic names unquoted)", () => {
    render(<Button label="Save" />);
    expect(css(screen.getByText("Save")).fontFamily).toBe(
      '"Inter Variable", Inter, system-ui, sans-serif',
    );
  });

  it("shows no focus ring after a mouse click", async () => {
    render(<Button label="Save" />);
    const button = screen.getByRole("button", { name: "Save" });
    await userEvent.click(button);
    expect(document.activeElement).toBe(button);
    expect(css(button).outlineStyle).toBe("none");
  });

  it("shows a focus ring for the keyboard only", async () => {
    render(<Button label="Save" />);
    const button = screen.getByRole("button", { name: "Save" });
    fireEvent.pointerDown(button);
    button.focus({ focusVisible: false } as FocusOptions);
    await userEvent.keyboard("{Tab}");
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    expect(document.activeElement).toBe(button);
    expect(css(button).outlineStyle).toBe("solid");
    expect(css(button).outlineColor).toBe(rgb("$color.primary"));
  });

  it("looks like the kit in every kind and size", async () => {
    render(
      <div data-testid="buttons" style={{ display: "inline-flex", flexDirection: "column" }}>
        {(["light", "dark"] as const).map((mode) => (
          <Sheet key={mode} mode={mode} width={660}>
            {(["md", "sm"] as const).map((size) => (
              <div key={size} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                {(["primary", "secondary", "ghost", "danger"] as const).map((kind) => (
                  <Button key={kind} kind={kind} size={size} label={kind} icon={<Plus />} />
                ))}
                <Button size={size} label="disabled" disabled />
              </div>
            ))}
          </Sheet>
        ))}
      </div>,
    );
    await expect.element(page.getByTestId("buttons")).toMatchScreenshot("buttons");
  });
});

describe("Kits", () => {
  it("sizes the components for mihawk-design's iOS, Material and Desktop kits", () => {
    const sizes = (["ios", "material", "desktop"] as const).map((kit) => {
      render(
        <MihawkThemeProvider kit={kit}>
          <Button label={kit} />
          <TextField label={`${kit} field`} />
        </MihawkThemeProvider>,
      );
      const button = css(screen.getByRole("button", { name: kit }));
      const box = css(screen.getByLabelText(`${kit} field`).parentElement as Element);
      return [kit, button.height, button.borderTopLeftRadius, box.height, box.backgroundColor];
    });
    expect(sizes).toEqual([
      ["ios", "50px", "12px", "50px", "rgb(233, 233, 238)"], // filled field
      ["material", "40px", "9999px", "40px", "rgba(0, 0, 0, 0)"],
      ["desktop", "36px", "6px", "36px", "rgba(0, 0, 0, 0)"],
    ]);
  });

  it("looks like each kit", async () => {
    render(
      <div data-testid="kits" style={{ display: "inline-flex", flexDirection: "column" }}>
        {(["ios", "material", "desktop"] as const).map((kit) => (
          <MihawkThemeProvider key={kit} kit={kit}>
            <div
              style={{ display: "flex", gap: 8, alignItems: "flex-start", padding: 12, width: 640 }}
            >
              <Button label={kit} icon={<Plus />} />
              <Button label="sm" kind="secondary" size="sm" />
              <TextField label="Email" placeholder="you@example.com" style={{ width: 240 }} />
            </div>
          </MihawkThemeProvider>
        ))}
      </div>,
    );
    await expect.element(page.getByTestId("kits")).toMatchScreenshot("kits");
  });
});

describe("Card (web)", () => {
  it("is raised with the card shadow, or outlined with a border", () => {
    render(
      <>
        <Card data-testid="raised">Raised</Card>
        <Card data-testid="outlined" variant="outlined">
          Outlined
        </Card>
      </>,
    );
    const raised = css(screen.getByTestId("raised"));
    expect(raised.boxShadow).toContain("0px 1px 2px");
    expect(raised.borderRadius).toBe("10px");
    expect(raised.padding).toBe("16px");
    const outlined = css(screen.getByTestId("outlined"));
    expect(outlined.boxShadow).toBe("none");
    expect(outlined.borderTopWidth).toBe("1px");
    expect(outlined.borderTopColor).toBe(rgb("$color.border"));
  });

  it("looks like the kit", async () => {
    render(
      <div data-testid="cards" style={{ display: "inline-flex", flexDirection: "column" }}>
        {(["light", "dark"] as const).map((mode) => (
          <Sheet key={mode} mode={mode}>
            {(["raised", "outlined"] as const).map((variant) => (
              <Card key={variant} variant={variant}>
                <strong style={{ color: resolveColor("$color.text", DEFAULT_TOKENS, mode) }}>
                  {variant}
                </strong>
                <span style={{ color: resolveColor("$color.textMuted", DEFAULT_TOKENS, mode) }}>
                  A card holds related content.
                </span>
              </Card>
            ))}
          </Sheet>
        ))}
      </div>,
    );
    await expect.element(page.getByTestId("cards")).toMatchScreenshot("cards");
  });
});

describe("TextField (web)", () => {
  it("links the label and the helper to the input", () => {
    render(<TextField label="Email" helper="We never share it." placeholder="you@example.com" />);
    const input = screen.getByLabelText("Email");
    expect(input.tagName).toBe("INPUT");
    expect(input.getAttribute("placeholder")).toBe("you@example.com");
    const helper = document.getElementById(input.getAttribute("aria-describedby") ?? "");
    expect(helper?.textContent).toBe("We never share it.");
    expect(input.getAttribute("aria-invalid")).toBeNull();
  });

  it("shows an error in place of the helper, in the danger colour", () => {
    render(<TextField label="Email" helper="We never share it." error="Enter a valid email." />);
    const input = screen.getByLabelText("Email");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    const message = document.getElementById(input.getAttribute("aria-describedby") ?? "");
    expect(message?.textContent).toBe("Enter a valid email.");
    expect(css(message as Element).color).toBe(rgb("$color.danger"));
    expect(css(input.parentElement as Element).borderTopColor).toBe(rgb("$color.danger"));
  });

  it("is disabled and fades like the kit, and edits like a normal input", async () => {
    const onChange = vi.fn();
    render(
      <>
        <TextField label="Off" disabled />
        <TextField label="On" onChange={onChange} />
      </>,
    );
    const off = screen.getByLabelText<HTMLInputElement>("Off");
    expect(off.disabled).toBe(true);
    expect(css(off.closest("[data-mihawk-component]") as Element).opacity).toBe("0.5");
    const on = screen.getByLabelText<HTMLInputElement>("On");
    await userEvent.type(on, "hi");
    expect(on.value).toBe("hi");
    expect(onChange).toHaveBeenCalled();
    expect(css(on.parentElement as Element).borderTopColor).toBe(rgb("$color.primary"));
  });

  it("looks like the kit in every state", async () => {
    render(
      <div data-testid="fields" style={{ display: "inline-flex", flexDirection: "column" }}>
        {(["light", "dark"] as const).map((mode) => (
          <Sheet key={mode} mode={mode}>
            <TextField label="Default" placeholder="Placeholder" helper="Helper text" />
            <TextField label="Error" defaultValue="wrong" error="Something is wrong" />
            <TextField label="Disabled" defaultValue="Can't change this" disabled />
          </Sheet>
        ))}
      </div>,
    );
    await expect.element(page.getByTestId("fields")).toMatchScreenshot("text-fields");
  });
});
