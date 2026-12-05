import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { SkipLink, VisuallyHidden } from "../src";

afterEach(cleanup);

describe("SkipLink", () => {
  it("links to the target landmark by id", () => {
    render(<SkipLink targetId="main-content">Skip to content</SkipLink>);
    const link = screen.getByRole("link", { name: "Skip to content" });
    expect(link.getAttribute("href")).toBe("#main-content");
  });
});

describe("VisuallyHidden", () => {
  it("keeps its text available to assistive technology", () => {
    render(
      <button type="button">
        <VisuallyHidden>Close dialog</VisuallyHidden>
      </button>,
    );
    expect(screen.getByRole("button", { name: "Close dialog" })).toBeTruthy();
  });
});
