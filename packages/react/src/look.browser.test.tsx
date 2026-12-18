import type { LookFile } from "@mihawksolutions/core";
import { DEFAULT_TOKENS, LOOK_VERSION, resolveColor } from "@mihawksolutions/core";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Button } from "./Button";
import { Dialog } from "./Dialog";
import { TabBar } from "./TabBar";
import { MihawkThemeProvider } from "./theme";

afterEach(cleanup);

function rgb(token: string) {
  const hex = resolveColor(token, DEFAULT_TOKENS, "light").slice(1);
  const [r, g, b] = [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
}

const look: LookFile = {
  lookVersion: LOOK_VERSION,
  name: "Test",
  components: {
    button: {
      overrides: [
        { when: { kind: "primary" }, parts: { root: { fill: "$color.success", radius: 2 } } },
      ],
    },
    "tab-bar": {
      overrides: [{ when: { active: "first" }, parts: { line1: { fill: "$color.danger" } } }],
    },
  },
};

const css = (element: Element) => getComputedStyle(element);

describe("A look in the theme (web)", () => {
  it("restyles the base components it overrides", () => {
    render(
      <MihawkThemeProvider look={look}>
        <Button label="Primary" />
        <Button label="Ghost" kind="ghost" />
      </MihawkThemeProvider>,
    );
    const primary = screen.getByRole("button", { name: "Primary" });
    expect([css(primary).backgroundColor, css(primary).borderTopLeftRadius]).toEqual([
      rgb("$color.success"),
      "2px",
    ]);
    expect(css(screen.getByRole("button", { name: "Ghost" })).backgroundColor).toBe(
      "rgba(0, 0, 0, 0)",
    );
  });

  it("reaches buttons inside other components, and the tab bar's tabs", () => {
    render(
      <MihawkThemeProvider look={look}>
        <Dialog open modal={false} title="Title" />
        <TabBar tabs={[{ label: "One" }, { label: "Two" }]} />
      </MihawkThemeProvider>,
    );
    expect(css(screen.getByRole("button", { name: "OK" })).backgroundColor).toBe(
      rgb("$color.success"),
    );
    const line = screen.getByRole("tab", { name: "One" }).querySelectorAll("span")[1] as Element;
    expect(css(line).backgroundColor).toBe(rgb("$color.danger"));
  });

  it("changes nothing without a look", () => {
    render(<Button label="Plain" />);
    expect(css(screen.getByRole("button", { name: "Plain" })).backgroundColor).toBe(
      rgb("$color.primary"),
    );
  });
});
