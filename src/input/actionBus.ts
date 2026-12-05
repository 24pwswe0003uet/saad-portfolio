import type { WorldEvent, WorldIntent } from "../contracts/types";

export const INTENT_EVENT = "hub:intent";
export const EVENT_EVENT = "hub:event";

type IntentListener = (intent: WorldIntent) => void;
type WorldEventListener = (event: WorldEvent) => void;

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.dispatchEvent === "function";
}

export function emitIntent(intent: WorldIntent): void {
  if (!isBrowser()) return;
  window.dispatchEvent(new CustomEvent<WorldIntent>(INTENT_EVENT, { detail: intent }));
}

export function subscribeIntent(listener: IntentListener): () => void {
  if (!isBrowser()) return () => {};

  const handler = (event: Event) => {
    const customEvent = event as CustomEvent<WorldIntent>;
    listener(customEvent.detail);
  };

  window.addEventListener(INTENT_EVENT, handler as EventListener);
  return () => {
    window.removeEventListener(INTENT_EVENT, handler as EventListener);
  };
}

export function emitEvent(event: WorldEvent): void {
  if (!isBrowser()) return;
  window.dispatchEvent(new CustomEvent<WorldEvent>(EVENT_EVENT, { detail: event }));
}

export function subscribeEvent(listener: WorldEventListener): () => void {
  if (!isBrowser()) return () => {};

  const handler = (event: Event) => {
    const customEvent = event as CustomEvent<WorldEvent>;
    listener(customEvent.detail);
  };

  window.addEventListener(EVENT_EVENT, handler as EventListener);
  return () => {
    window.removeEventListener(EVENT_EVENT, handler as EventListener);
  };
}
