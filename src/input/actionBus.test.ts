import { afterEach, describe, expect, it, vi } from "vitest";
import type { WorldEvent, WorldIntent } from "../contracts/types";
import {
  EVENT_EVENT,
  INTENT_EVENT,
  emitEvent,
  emitIntent,
  subscribeEvent,
  subscribeIntent,
} from "./actionBus";

describe("actionBus", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("emits and receives intents on hub:intent", () => {
    const received: WorldIntent[] = [];
    const unsubscribe = subscribeIntent((intent) => received.push(intent));

    const intent: WorldIntent = { type: "toggleMenu" };
    emitIntent(intent);

    expect(received).toEqual([intent]);
    unsubscribe();
  });

  it("emits and receives events on hub:event", () => {
    const received: WorldEvent[] = [];
    const unsubscribe = subscribeEvent((event) => received.push(event));

    const event: WorldEvent = { type: "station:arrived", id: "about" };
    emitEvent(event);

    expect(received).toEqual([event]);
    unsubscribe();
  });

  it("returns an unsubscribe function for intents", () => {
    const received: WorldIntent[] = [];
    const unsubscribe = subscribeIntent((intent) => received.push(intent));

    emitIntent({ type: "back" });
    unsubscribe();
    emitIntent({ type: "back" });

    expect(received).toHaveLength(1);
  });

  it("returns an unsubscribe function for events", () => {
    const received: WorldEvent[] = [];
    const unsubscribe = subscribeEvent((event) => received.push(event));

    emitEvent({ type: "world:ready" });
    unsubscribe();
    emitEvent({ type: "world:ready" });

    expect(received).toHaveLength(1);
  });

  it("dispatches on window with the expected event names", () => {
    const intentSpy = vi.fn();
    const eventSpy = vi.fn();
    window.addEventListener(INTENT_EVENT, intentSpy as EventListener);
    window.addEventListener(EVENT_EVENT, eventSpy as EventListener);

    emitIntent({ type: "showControls" });
    emitEvent({ type: "camera:transitionEnd" });

    expect(intentSpy).toHaveBeenCalledTimes(1);
    expect(eventSpy).toHaveBeenCalledTimes(1);

    const intentArg = intentSpy.mock.calls[0]?.[0] as CustomEvent<WorldIntent>;
    const eventArg = eventSpy.mock.calls[0]?.[0] as CustomEvent<WorldEvent>;
    expect(intentArg.detail).toEqual({ type: "showControls" });
    expect(eventArg.detail).toEqual({ type: "camera:transitionEnd" });

    window.removeEventListener(INTENT_EVENT, intentSpy as EventListener);
    window.removeEventListener(EVENT_EVENT, eventSpy as EventListener);
  });

  it("supports multiple subscribers independently", () => {
    const a: WorldIntent[] = [];
    const b: WorldIntent[] = [];
    const unsubA = subscribeIntent((i) => a.push(i));
    const unsubB = subscribeIntent((i) => b.push(i));

    emitIntent({ type: "closePanel" });
    unsubA();
    emitIntent({ type: "back" });

    expect(a).toEqual([{ type: "closePanel" }]);
    expect(b).toEqual([{ type: "closePanel" }, { type: "back" }]);
    unsubB();
  });
});
