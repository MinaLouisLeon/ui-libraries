// @vitest-environment jsdom
import { createRegistry } from "@mihawksolutions/core";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Studio } from "./Studio";

afterEach(cleanup);

describe("Studio", () => {
  it("renders inside its scoped root", () => {
    const { container } = render(<Studio registry={createRegistry([])} />);
    expect(screen.getByRole("heading", { name: "Mihawk Studio" })).toBeTruthy();
    expect(container.firstElementChild?.classList.contains("mihawk-studio")).toBe(true);
    expect(screen.getByText("No effects yet")).toBeTruthy();
  });
});
