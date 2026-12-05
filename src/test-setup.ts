import { vi } from "vitest";

// jsdom does not implement ResizeObserver
globalThis.ResizeObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
})) as unknown as typeof ResizeObserver;

globalThis.scrollTo = (() => {}) as unknown as typeof globalThis.scrollTo;
