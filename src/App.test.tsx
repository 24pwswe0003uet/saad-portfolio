import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { App } from "./App";

describe("App", () => {
  it("renders the landing view by default", () => {
    render(<App />);
    expect(screen.getByText("SAAD")).toBeDefined();
    expect(screen.getByText("ENTER")).toBeDefined();
    expect(screen.getByText("SKIP")).toBeDefined();
  });

  it("navigates to classic view", () => {
    render(<App />);
    fireEvent.click(screen.getByText("CLASSIC VIEW"));
    expect(screen.getByText("01 / ABOUT")).toBeDefined();
    expect(screen.getByText("02 / SKILLS")).toBeDefined();
  });
});
