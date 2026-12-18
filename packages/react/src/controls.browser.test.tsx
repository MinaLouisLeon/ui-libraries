import type { ColorMode } from "@mihawksolutions/core";
import { DEFAULT_TOKENS, resolveColor } from "@mihawksolutions/core";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Checkbox } from "./Checkbox";
import { Chip } from "./Chip";
import { IconButton } from "./IconButton";
import { MihawkMotionProvider } from "./motion";
import { Radio, RadioGroup } from "./Radio";
import { SearchField } from "./SearchField";
import { Switch } from "./Switch";
import { MihawkThemeProvider } from "./theme";

afterEach(cleanup);

function rgb(token: string, mode: ColorMode = "light") {
  const hex = resolveColor(token, DEFAULT_TOKENS, mode).slice(1);
  const [r, g, b] = [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
}

const css = (element: Element) => getComputedStyle(element);
/** The drawn box or track of a toggle: the first element after its input, or its first span. */
const knobOf = (toggle: Element) => toggle.querySelector("span[aria-hidden] > span") as Element;

const Star = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
    <path d="M8 1l2 5h5l-4 3 2 6-5-4-5 4 2-6-4-3h5z" />
  </svg>
);

describe("IconButton (web)", () => {
  it("is a round button named by its label, the size of a control", () => {
    render(<IconButton label="Add item" />);
    const button = screen.getByRole("button", { name: "Add item" });
    expect(button.getAttribute("title")).toBe("Add item");
    expect([css(button).width, css(button).height, css(button).borderTopLeftRadius]).toEqual([
      "36px",
      "36px",
      "9999px",
    ]);
    expect(button.querySelector("svg")).not.toBeNull(); // the built-in plus
  });

  it("is filled in the primary colour, and fades when disabled", () => {
    const onClick = vi.fn();
    render(<IconButton label="Add" kind="filled" disabled onClick={onClick} />);
    const button = screen.getByRole("button", { name: "Add" });
    expect(css(button).backgroundColor).toBe(rgb("$color.primary"));
    expect(css(button).opacity).toBe("0.4");
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe("SearchField (web)", () => {
  it("is a search input in a search landmark", async () => {
    render(<SearchField />);
    expect(screen.getByRole("search")).toBeTruthy();
    const input = screen.getByRole<HTMLInputElement>("searchbox", { name: "Search" });
    await userEvent.type(input, "lamps");
    expect(input.value).toBe("lamps");
  });

  it("shows a primary ring while typing", async () => {
    render(<SearchField label="Find" />);
    const box = screen.getByRole("search");
    expect(css(box).boxShadow).toBe("none");
    await userEvent.click(screen.getByRole("searchbox", { name: "Find" }));
    expect(css(box).boxShadow).toContain(rgb("$color.primary"));
  });

  it("is sized per kit: a pill on phones", () => {
    const sizes = (["ios", "material", "desktop"] as const).map((kit) => {
      render(
        <MihawkThemeProvider kit={kit}>
          <SearchField label={kit} />
        </MihawkThemeProvider>,
      );
      const box = css(screen.getByRole("searchbox", { name: kit }).parentElement as Element);
      return [kit, box.height, box.borderTopLeftRadius];
    });
    expect(sizes).toEqual([
      ["ios", "36px", "9999px"],
      ["material", "56px", "9999px"],
      ["desktop", "36px", "6px"],
    ]);
  });
});

describe("Checkbox (web)", () => {
  it("is a real checkbox that toggles by click and Space", async () => {
    const onCheckedChange = vi.fn();
    render(<Checkbox label="Remember me" onCheckedChange={onCheckedChange} />);
    const box = screen.getByRole<HTMLInputElement>("checkbox", { name: "Remember me" });
    expect(box.checked).toBe(false);
    await userEvent.click(screen.getByText("Remember me"));
    expect(box.checked).toBe(true);
    await userEvent.keyboard(" ");
    expect(box.checked).toBe(false);
    expect(onCheckedChange.mock.calls).toEqual([[true], [false]]);
  });

  it("draws the kit's box: outlined when off, primary with a check when on", async () => {
    render(<Checkbox label="Off" />);
    const drawn = screen.getByText("Off").previousElementSibling as Element;
    expect(css(drawn).borderTopColor).toBe(rgb("$color.textMuted"));
    expect(drawn.querySelector("svg")).toBeNull();
    await userEvent.click(screen.getByText("Off"));
    expect(css(drawn).backgroundColor).toBe(rgb("$color.primary"));
    expect(drawn.querySelector("svg")).not.toBeNull();
  });

  it("follows `checked` when controlled", async () => {
    render(<Checkbox label="Fixed" checked={false} />);
    await userEvent.click(screen.getByText("Fixed"));
    expect(screen.getByRole<HTMLInputElement>("checkbox").checked).toBe(false);
  });

  it("can't change when disabled", async () => {
    render(<Checkbox label="Locked" disabled />);
    const box = screen.getByRole<HTMLInputElement>("checkbox", { name: "Locked" });
    expect(box.disabled).toBe(true);
    expect(css(screen.getByText("Locked").parentElement as Element).opacity).toBe("0.4");
  });
});

describe("Switch (web)", () => {
  it("is a switch that toggles by click and keyboard", async () => {
    render(<Switch label="Wi-Fi" />);
    const toggle = screen.getByRole("switch", { name: "Wi-Fi" });
    expect(toggle.getAttribute("aria-checked")).toBe("false");
    await userEvent.click(toggle);
    expect(toggle.getAttribute("aria-checked")).toBe("true");
    await userEvent.keyboard(" ");
    expect(toggle.getAttribute("aria-checked")).toBe("false");
  });

  it("slides the knob to the end when on, mirrored in RTL", () => {
    render(
      <>
        <Switch aria-label="ltr" defaultChecked />
        <div dir="rtl">
          <Switch aria-label="rtl" defaultChecked />
        </div>
      </>,
    );
    const ltr = knobOf(screen.getByRole("switch", { name: "ltr" }));
    const rtl = knobOf(screen.getByRole("switch", { name: "rtl" }));
    // Desktop kit: track 36 wide, knob 16, 2 from the end.
    expect([css(ltr).left, css(ltr).width]).toEqual(["18px", "16px"]);
    expect(css(rtl).right).toBe("18px");
    expect(css(ltr).backgroundColor).toBe(rgb("$color.onPrimary"));
  });

  it("slides instantly with reduced motion, slower with a time scale", () => {
    render(
      <>
        <MihawkMotionProvider reducedMotion>
          <Switch aria-label="reduced" />
        </MihawkMotionProvider>
        <MihawkMotionProvider timeScale={0.5} reducedMotion={false}>
          <Switch aria-label="slow" />
        </MihawkMotionProvider>
      </>,
    );
    const duration = (name: string) =>
      css(knobOf(screen.getByRole("switch", { name }))).transitionDuration;
    expect(duration("reduced")).toBe("0s, 0s");
    expect(duration("slow")).toBe("0.3s, 0.3s");
  });
});

describe("Radio (web)", () => {
  function Sizes() {
    const [size, setSize] = useState("m");
    return (
      <RadioGroup label="Size" value={size} onValueChange={setSize}>
        <Radio value="s" label="Small" />
        <Radio value="m" label="Medium" />
        <Radio value="l" label="Large" />
      </RadioGroup>
    );
  }

  it("is a radio group where arrow keys move the choice", async () => {
    render(<Sizes />);
    expect(screen.getByRole("radiogroup", { name: "Size" })).toBeTruthy();
    const medium = screen.getByRole<HTMLInputElement>("radio", { name: "Medium" });
    expect(medium.checked).toBe(true);
    await userEvent.click(screen.getByText("Medium"));
    await userEvent.keyboard("{ArrowDown}");
    expect(screen.getByRole<HTMLInputElement>("radio", { name: "Large" }).checked).toBe(true);
    expect(medium.checked).toBe(false);
  });

  it("draws a primary ring and dot when chosen", () => {
    render(<Sizes />);
    const ring = screen.getByText("Medium").previousElementSibling as Element;
    expect(css(ring).borderTopColor).toBe(rgb("$color.primary"));
    expect(css(ring.firstElementChild as Element).width).toBe("10px");
    const small = screen.getByText("Small").previousElementSibling as Element;
    expect(small.firstElementChild).toBeNull();
  });

  it("keeps its own value when uncontrolled", async () => {
    const onValueChange = vi.fn();
    render(
      <RadioGroup label="Plan" defaultValue="a" onValueChange={onValueChange}>
        <Radio value="a" label="A" />
        <Radio value="b" label="B" />
      </RadioGroup>,
    );
    await userEvent.click(screen.getByText("B"));
    expect(screen.getByRole<HTMLInputElement>("radio", { name: "B" }).checked).toBe(true);
    expect(onValueChange).toHaveBeenCalledWith("b");
  });
});

describe("Chip (web)", () => {
  it("is a toggle button, tinted when selected", async () => {
    const onSelectedChange = vi.fn();
    render(<Chip label="Open now" onSelectedChange={onSelectedChange} />);
    const chip = screen.getByRole("button", { name: "Open now" });
    expect(chip.getAttribute("aria-pressed")).toBe("false");
    expect(css(chip).borderTopColor).toBe(rgb("$color.border"));
    await userEvent.click(chip);
    expect(chip.getAttribute("aria-pressed")).toBe("true");
    expect(css(chip).backgroundColor).toBe(rgb("$color.primaryContainer"));
    expect(onSelectedChange).toHaveBeenCalledWith(true);
  });

  it("is square-ish in the Material kit and a pill elsewhere", () => {
    const radii = (["ios", "material", "desktop"] as const).map((kit) => {
      render(
        <MihawkThemeProvider kit={kit}>
          <Chip label={kit} />
        </MihawkThemeProvider>,
      );
      return css(screen.getByRole("button", { name: kit })).borderTopLeftRadius;
    });
    expect(radii).toEqual(["9999px", "4px", "9999px"]);
  });
});

describe("Toggle focus ring (web)", () => {
  it("rings the drawn box and track for the keyboard, not after a click", async () => {
    render(
      <>
        <button type="button">before</button>
        <Checkbox label="Box" />
        <Switch label="Track" />
      </>,
    );
    const box = screen.getByText("Box").previousElementSibling as Element;
    const track = knobOf(screen.getByRole("switch")).parentElement as Element;
    screen.getByRole("button", { name: "before" }).focus();
    await userEvent.keyboard("{Tab}");
    expect(css(box).outlineStyle).toBe("solid");
    expect(css(box).outlineColor).toBe(rgb("$color.primary"));
    await userEvent.keyboard("{Tab}");
    expect(css(box).outlineStyle).toBe("none");
    expect(css(track).outlineStyle).toBe("solid");
    await userEvent.click(screen.getByText("Box"));
    await userEvent.click(screen.getByRole("switch"));
    expect(css(box).outlineStyle).toBe("none");
    expect(css(track).outlineStyle).toBe("none");
  });
});

function Row({ children }: { children: ReactNode }) {
  return <div style={{ display: "flex", gap: 12, alignItems: "center" }}>{children}</div>;
}

function Controls() {
  return (
    <>
      <Row>
        <IconButton label="Add" />
        <IconButton label="Add" kind="filled" />
        <IconButton label="Star" icon={<Star />} />
        <IconButton label="Off" kind="filled" disabled />
        <Chip label="Chip" />
        <Chip label="Selected" icon={<Star />} selected />
        <Chip label="Disabled" disabled />
      </Row>
      <SearchField />
      <Row>
        <Checkbox label="Off" />
        <Checkbox label="On" checked />
        <Checkbox label="Disabled" disabled />
      </Row>
      <Row>
        <RadioGroup label="Pick" defaultValue="b" style={{ flexDirection: "row", gap: 12 }}>
          <Radio value="a" label="Off" />
          <Radio value="b" label="On" />
          <Radio value="c" label="Disabled" disabled />
        </RadioGroup>
      </Row>
      <Row>
        <Switch label="Off" />
        <Switch label="On" checked />
        <Switch aria-label="Disabled" disabled checked />
      </Row>
    </>
  );
}

describe("Controls look like the kit", () => {
  it("in light and dark", async () => {
    render(
      <MihawkMotionProvider reducedMotion>
        <div data-testid="controls" style={{ display: "inline-flex", flexDirection: "column" }}>
          {(["light", "dark"] as const).map((mode) => (
            <MihawkThemeProvider key={mode} mode={mode}>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                  padding: 16,
                  width: 640,
                  background: resolveColor("$color.background", DEFAULT_TOKENS, mode),
                  fontFamily: "system-ui, sans-serif",
                }}
              >
                <Controls />
              </div>
            </MihawkThemeProvider>
          ))}
        </div>
      </MihawkMotionProvider>,
    );
    await expect.element(page.getByTestId("controls")).toMatchScreenshot("controls");
  });

  it.each(["ios", "material", "desktop"] as const)("in the %s kit", async (kit) => {
    render(
      <MihawkMotionProvider reducedMotion>
        <MihawkThemeProvider kit={kit}>
          <div
            data-testid="kit"
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 12,
              padding: 16,
              width: 640,
              fontFamily: "system-ui, sans-serif",
            }}
          >
            <Controls />
          </div>
        </MihawkThemeProvider>
      </MihawkMotionProvider>,
    );
    await expect.element(page.getByTestId("kit")).toMatchScreenshot(`controls-${kit}`);
  });
});
