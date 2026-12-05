import { beforeAll, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { EVENT_EVENT, INTENT_EVENT } from "../input/actionBus";
import type { WorldEvent, WorldIntent } from "../contracts/types";
import { WorldView } from "./WorldView";

// Never instantiate React Three Fiber / WebGL under jsdom.
vi.mock("../world/WorldScene", () => ({
  WorldScene: () => <div data-testid="world-scene-mock" />,
}));

// jsdom does not implement matchMedia; ControlsGuide's useReducedMotion reads it.
beforeAll(() => {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
});

function dispatchIntent(detail: WorldIntent) {
  act(() => {
    window.dispatchEvent(
      new CustomEvent<WorldIntent>(INTENT_EVENT, { detail })
    );
  });
}

function dispatchWorldEvent(detail: WorldEvent) {
  act(() => {
    window.dispatchEvent(
      new CustomEvent<WorldEvent>(EVENT_EVENT, { detail })
    );
  });
}

function renderWorld() {
  return render(<WorldView onNavigate={vi.fn()} />);
}

function menuDialog() {
  return screen.getByRole("dialog", { name: "Navigation menu" });
}

describe("WorldView intent wiring", () => {
  it("opens and closes the menu on toggleMenu intents", () => {
    renderWorld();

    expect(
      screen.queryByRole("dialog", { name: "Navigation menu" })
    ).toBeNull();

    dispatchIntent({ type: "toggleMenu" });
    expect(menuDialog()).toBeDefined();

    dispatchIntent({ type: "toggleMenu" });
    expect(
      screen.queryByRole("dialog", { name: "Navigation menu" })
    ).toBeNull();
  });

  it("toggles the menu from the M keyboard shortcut", () => {
    renderWorld();

    fireEvent.keyDown(window, { code: "KeyM", key: "m" });
    expect(menuDialog()).toBeDefined();

    fireEvent.keyDown(window, { code: "KeyM", key: "m" });
    expect(
      screen.queryByRole("dialog", { name: "Navigation menu" })
    ).toBeNull();
  });

  it("still opens the menu from its trigger button", () => {
    renderWorld();

    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    const dialog = menuDialog();

    fireEvent.click(
      within(dialog).getByRole("button", { name: "Close menu" })
    );
    expect(
      screen.queryByRole("dialog", { name: "Navigation menu" })
    ).toBeNull();
  });

  it("shows the controls guide on showControls intents after dismissal", () => {
    renderWorld();

    // Any interaction dismisses the initial guide.
    fireEvent.pointerDown(document);
    expect(screen.queryByRole("status")).toBeNull();

    dispatchIntent({ type: "showControls" });
    expect(screen.getByRole("status")).toBeDefined();
  });
});

describe("WorldView Escape ordering", () => {
  it("closes an open panel first and only then the menu", () => {
    renderWorld();

    dispatchIntent({ type: "toggleMenu" });
    fireEvent.click(within(menuDialog()).getByText("01 / ABOUT"));

    // Panel opened on top of the still-open menu.
    expect(
      screen.getByRole("dialog", { name: "PROFILE CORE" })
    ).toBeDefined();
    expect(menuDialog()).toBeDefined();

    // First Escape closes the panel and leaves the menu alone.
    dispatchIntent({ type: "back" });
    expect(
      screen.queryByRole("dialog", { name: "PROFILE CORE" })
    ).toBeNull();
    expect(menuDialog()).toBeDefined();

    // Second Escape closes the menu.
    dispatchIntent({ type: "back" });
    expect(
      screen.queryByRole("dialog", { name: "Navigation menu" })
    ).toBeNull();
  });

  it("closes the menu on Escape when no panel is open", () => {
    renderWorld();

    dispatchIntent({ type: "toggleMenu" });
    expect(menuDialog()).toBeDefined();

    dispatchIntent({ type: "back" });
    expect(
      screen.queryByRole("dialog", { name: "Navigation menu" })
    ).toBeNull();
  });
});

describe("WorldView transition-state closure", () => {
  it("clears isTransitioning after camera:transitionEnd", () => {
    renderWorld();

    dispatchIntent({ type: "toggleMenu" });
    fireEvent.click(within(menuDialog()).getByText("02 / SKILLS"));

    const worldContent = document.getElementById("world-content");
    expect(worldContent).not.toBeNull();
    expect(worldContent?.getAttribute("aria-busy")).toBe("true");

    dispatchWorldEvent({ type: "camera:transitionEnd" });
    expect(worldContent?.getAttribute("aria-busy")).toBe("false");
  });
});

describe("WorldView live region", () => {
  it("announces station arrivals politely", () => {
    renderWorld();

    const announcer = screen.getByTestId("world-announcer");
    expect(announcer.getAttribute("aria-live")).toBe("polite");
    expect(announcer.textContent).toBe("");

    dispatchWorldEvent({ type: "station:arrived", id: "projects" });

    expect(screen.getByTestId("world-announcer").textContent).toContain(
      "PROJECTS"
    );
  });

  it("announces quality tier changes", () => {
    renderWorld();

    dispatchWorldEvent({ type: "quality:changed", tier: "reduced" });
    expect(screen.getByTestId("world-announcer").textContent).toContain(
      "reduced"
    );
  });
});

describe("WorldView content", () => {
  it("renders plain ASCII link indicators and no mojibake", () => {
    renderWorld();

    dispatchIntent({ type: "toggleMenu" });
    fireEvent.click(within(menuDialog()).getByText("04 / CONTACT"));

    const contact = screen.getByRole("dialog", { name: "SIGNAL RELAY" });
    expect(within(contact).getByText("GITHUB >")).toBeDefined();
    expect(within(contact).getByText("LINKEDIN >")).toBeDefined();
    expect(document.body.textContent).not.toContain("???");
  });
});
