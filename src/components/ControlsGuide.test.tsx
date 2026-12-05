import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { ControlsGuide } from "./ControlsGuide";

// jsdom does not implement matchMedia; useReducedMotion reads it on mount.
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

afterEach(() => {
  vi.useRealTimers();
});

describe("ControlsGuide", () => {
  it("renders nothing while not visible", () => {
    render(<ControlsGuide isVisible={false} onDismiss={vi.fn()} />);
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("renders the keyboard hint as a polite live region when visible", () => {
    render(<ControlsGuide isVisible onDismiss={vi.fn()} />);

    const status = screen.getByRole("status");
    expect(status.getAttribute("aria-live")).toBe("polite");
    expect(screen.getByText(/USE/)).toBeDefined();
    expect(screen.getByText("?")).toBeDefined();
  });

  it("auto-dismisses after five seconds", () => {
    vi.useFakeTimers();
    const onDismiss = vi.fn();
    render(<ControlsGuide isVisible onDismiss={onDismiss} />);

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("dismisses on the first pointer interaction", () => {
    const onDismiss = vi.fn();
    render(<ControlsGuide isVisible onDismiss={onDismiss} />);

    fireEvent.pointerDown(document);

    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("dismisses on the first key press", () => {
    const onDismiss = vi.fn();
    render(<ControlsGuide isVisible onDismiss={onDismiss} />);

    fireEvent.keyDown(document, { key: "a" });

    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("shows again when isVisible toggles back to true", () => {
    const onDismiss = vi.fn();
    const { rerender } = render(
      <ControlsGuide isVisible={false} onDismiss={onDismiss} />
    );

    expect(screen.queryByRole("status")).toBeNull();

    rerender(<ControlsGuide isVisible onDismiss={onDismiss} />);
    expect(screen.getByRole("status")).toBeDefined();
  });
});
