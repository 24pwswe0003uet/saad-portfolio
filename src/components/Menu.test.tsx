import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { Menu } from "./Menu";
import type { StationId, ViewId } from "../app/views";

interface HarnessProps {
  initialOpen?: boolean;
  onStation?: (station: StationId) => void;
  onNavigate?: (view: ViewId) => void;
}

function Harness({
  initialOpen = false,
  onStation = () => {},
  onNavigate = () => {},
}: HarnessProps) {
  const [open, setOpen] = useState(initialOpen);
  return (
    <Menu
      currentView="world"
      currentStation={null}
      isOpen={open}
      onOpenChange={setOpen}
      onNavigate={onNavigate}
      onStation={onStation}
    />
  );
}

describe("Menu (controlled)", () => {
  it("requests opening when the trigger button is pressed", () => {
    const onOpenChange = vi.fn();
    render(
      <Menu
        currentView="world"
        currentStation={null}
        isOpen={false}
        onOpenChange={onOpenChange}
        onNavigate={vi.fn()}
        onStation={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it("renders the navigation dialog when isOpen is true", () => {
    render(<Harness initialOpen />);

    const dialog = screen.getByRole("dialog", { name: "Navigation menu" });
    const nav = within(dialog).getByRole("navigation", {
      name: "Main navigation",
    });

    expect(within(nav).getByText("01 / ABOUT")).toBeDefined();
    expect(within(nav).getByText("02 / SKILLS")).toBeDefined();
    expect(within(nav).getByText("03 / PROJECTS")).toBeDefined();
    expect(within(nav).getByText("04 / CONTACT")).toBeDefined();
  });

  it("opens and closes through the controlled trigger button", () => {
    render(<Harness />);

    expect(
      screen.queryByRole("dialog", { name: "Navigation menu" })
    ).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    const dialog = screen.getByRole("dialog", { name: "Navigation menu" });

    fireEvent.click(
      within(dialog).getByRole("button", { name: "Close menu" })
    );

    expect(
      screen.queryByRole("dialog", { name: "Navigation menu" })
    ).toBeNull();
  });

  it("closes when the internal close button is pressed", () => {
    const onOpenChange = vi.fn();
    render(
      <Menu
        currentView="world"
        currentStation={null}
        isOpen
        onOpenChange={onOpenChange}
        onNavigate={vi.fn()}
        onStation={vi.fn()}
      />
    );

    const dialog = screen.getByRole("dialog", { name: "Navigation menu" });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Close menu" })
    );

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("closes when the backdrop is pressed", () => {
    const onOpenChange = vi.fn();
    const { container } = render(
      <Menu
        currentView="world"
        currentStation={null}
        isOpen
        onOpenChange={onOpenChange}
        onNavigate={vi.fn()}
        onStation={vi.fn()}
      />
    );

    const backdrop = container.querySelector('[aria-hidden="true"]');
    expect(backdrop).not.toBeNull();
    fireEvent.click(backdrop as Element);

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("selects a station and keeps the menu open on desktop", () => {
    const onStation = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <Menu
        currentView="world"
        currentStation={null}
        isOpen
        onOpenChange={onOpenChange}
        onNavigate={vi.fn()}
        onStation={onStation}
      />
    );

    const dialog = screen.getByRole("dialog", { name: "Navigation menu" });
    fireEvent.click(within(dialog).getByText("02 / SKILLS"));

    expect(onStation).toHaveBeenCalledWith("skills");
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("navigates to the Classic view", () => {
    const onNavigate = vi.fn();
    render(
      <Menu
        currentView="world"
        currentStation={null}
        isOpen
        onOpenChange={vi.fn()}
        onNavigate={onNavigate}
        onStation={vi.fn()}
      />
    );

    const dialog = screen.getByRole("dialog", { name: "Navigation menu" });
    fireEvent.click(within(dialog).getByText("CLASSIC VIEW"));

    expect(onNavigate).toHaveBeenCalledWith("classic");
  });

  it("marks the current station with aria-current", () => {
    render(
      <Menu
        currentView="world"
        currentStation="projects"
        isOpen
        onOpenChange={vi.fn()}
        onNavigate={vi.fn()}
        onStation={vi.fn()}
      />
    );

    const dialog = screen.getByRole("dialog", { name: "Navigation menu" });
    const current = within(dialog).getByText("03 / PROJECTS");
    expect(current.getAttribute("aria-current")).toBe("true");
  });
});
