import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { WorldIntent } from "../contracts/types";
import { subscribeIntent } from "./actionBus";
import { __resetKeyboardStateForTests, attachKeyboard, getMoveVector } from "./keyboard";

function dispatchKey(
  type: "keydown" | "keyup",
  init: KeyboardEventInit & { code?: string; key?: string },
  target: EventTarget = window,
): KeyboardEvent {
  const event = new KeyboardEvent(type, { bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
}

function setVisibility(value: DocumentVisibilityState): void {
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    get: () => value,
  });
}

describe("keyboard", () => {
  let received: WorldIntent[];
  let unsubscribeIntent: () => void;
  let detach: () => void;

  beforeEach(() => {
    __resetKeyboardStateForTests();
    received = [];
    unsubscribeIntent = subscribeIntent((intent) => received.push(intent));
    detach = attachKeyboard();
    setVisibility("visible");
  });

  afterEach(() => {
    detach();
    unsubscribeIntent();
    __resetKeyboardStateForTests();
    setVisibility("visible");
    document.body.innerHTML = "";
  });

  it("emits moveIntent with y=1 on KeyW", () => {
    dispatchKey("keydown", { code: "KeyW", key: "w" });
    expect(received).toEqual([{ type: "moveIntent", direction: [0, 1] }]);
    expect(getMoveVector()).toEqual({ x: 0, y: 1 });
  });

  it("emits moveIntent with y=-1 on ArrowDown", () => {
    dispatchKey("keydown", { code: "ArrowDown", key: "ArrowDown" });
    expect(received).toEqual([{ type: "moveIntent", direction: [0, -1] }]);
  });

  it("emits moveIntent with y=-1 on KeyS", () => {
    dispatchKey("keydown", { code: "KeyS", key: "s" });
    expect(received).toEqual([{ type: "moveIntent", direction: [0, -1] }]);
  });

  it("emits moveIntent with x=-1 on KeyA and x=1 on KeyD", () => {
    dispatchKey("keydown", { code: "KeyA", key: "a" });
    dispatchKey("keydown", { code: "KeyD", key: "d" });
    expect(received[0]).toEqual({ type: "moveIntent", direction: [-1, 0] });
    // A+D cancels on x
    expect(received[1]).toEqual({ type: "moveIntent", direction: [0, 0] });
    expect(getMoveVector()).toEqual({ x: 0, y: 0 });
  });

  it("supports arrow keys for horizontal movement", () => {
    dispatchKey("keydown", { code: "ArrowLeft", key: "ArrowLeft" });
    expect(received[0]).toEqual({ type: "moveIntent", direction: [-1, 0] });
    dispatchKey("keyup", { code: "ArrowLeft", key: "ArrowLeft" });
    expect(received[1]).toEqual({ type: "moveIntent", direction: [0, 0] });
  });

  it("emits moveIntent with x=1 on ArrowRight", () => {
    dispatchKey("keydown", { code: "ArrowRight", key: "ArrowRight" });
    expect(received).toEqual([{ type: "moveIntent", direction: [1, 0] }]);
  });

  it("emits a zero moveIntent on keyup", () => {
    dispatchKey("keydown", { code: "KeyW", key: "w" });
    dispatchKey("keyup", { code: "KeyW", key: "w" });
    expect(received).toEqual([
      { type: "moveIntent", direction: [0, 1] },
      { type: "moveIntent", direction: [0, 0] },
    ]);
    expect(getMoveVector()).toEqual({ x: 0, y: 0 });
  });

  it("emits back on Escape", () => {
    dispatchKey("keydown", { code: "Escape", key: "Escape" });
    expect(received).toEqual([{ type: "back" }]);
  });

  it("emits toggleMenu on KeyM", () => {
    dispatchKey("keydown", { code: "KeyM", key: "m" });
    expect(received).toEqual([{ type: "toggleMenu" }]);
  });

  it("emits showControls on ? (Shift+Slash)", () => {
    dispatchKey("keydown", { code: "Slash", key: "?", shiftKey: true });
    expect(received).toEqual([{ type: "showControls" }]);
  });

  it("ignores repeated keydown for Escape, KeyM, and ?", () => {
    dispatchKey("keydown", { code: "Escape", key: "Escape", repeat: true });
    dispatchKey("keydown", { code: "KeyM", key: "m", repeat: true });
    dispatchKey("keydown", { code: "Slash", key: "?", shiftKey: true, repeat: true });

    expect(received).toEqual([]);
  });

  it("emits discrete nav intents once on first non-repeat keydown", () => {
    dispatchKey("keydown", { code: "Escape", key: "Escape", repeat: false });
    dispatchKey("keydown", { code: "KeyM", key: "m", repeat: false });
    dispatchKey("keydown", { code: "Slash", key: "?", shiftKey: true, repeat: false });

    expect(received).toEqual([
      { type: "back" },
      { type: "toggleMenu" },
      { type: "showControls" },
    ]);
  });

  it("does not emit movement when typing in an input", () => {
    const input = document.createElement("input");
    document.body.appendChild(input);
    input.focus();

    const event = dispatchKey("keydown", { code: "KeyW", key: "w" }, input);
    expect(received).toEqual([]);
    expect(event.defaultPrevented).toBe(false);
  });

  it("does not emit movement when typing in a textarea or contenteditable", () => {
    const textarea = document.createElement("textarea");
    document.body.appendChild(textarea);
    dispatchKey("keydown", { code: "KeyA", key: "a" }, textarea);

    const editable = document.createElement("div");
    editable.contentEditable = "true";
    document.body.appendChild(editable);
    // jsdom may not fully compute isContentEditable; set property explicitly.
    Object.defineProperty(editable, "isContentEditable", { value: true, configurable: true });
    dispatchKey("keydown", { code: "KeyD", key: "d" }, editable);

    expect(received).toEqual([]);
  });

  it("suppresses movement when Ctrl/Meta/Alt is held but allows ? with Shift", () => {
    dispatchKey("keydown", { code: "KeyW", key: "w", ctrlKey: true });
    dispatchKey("keydown", { code: "KeyW", key: "w", metaKey: true });
    dispatchKey("keydown", { code: "KeyW", key: "w", altKey: true });
    expect(received).toEqual([]);

    dispatchKey("keydown", { code: "Slash", key: "?", shiftKey: true });
    expect(received).toEqual([{ type: "showControls" }]);
  });

  it("clears movement state on blur and emits zero vector", () => {
    dispatchKey("keydown", { code: "KeyW", key: "w" });
    expect(getMoveVector()).toEqual({ x: 0, y: 1 });

    window.dispatchEvent(new Event("blur"));

    expect(getMoveVector()).toEqual({ x: 0, y: 0 });
    expect(received).toEqual([
      { type: "moveIntent", direction: [0, 1] },
      { type: "moveIntent", direction: [0, 0] },
    ]);
  });

  it("clears movement state on visibilitychange(hidden)", () => {
    dispatchKey("keydown", { code: "ArrowRight", key: "ArrowRight" });
    setVisibility("hidden");
    document.dispatchEvent(new Event("visibilitychange"));

    expect(getMoveVector()).toEqual({ x: 0, y: 0 });
    expect(received[received.length - 1]).toEqual({
      type: "moveIntent",
      direction: [0, 0],
    });
  });

  it("does not emit zero vector on visibilitychange when nothing is pressed", () => {
    setVisibility("hidden");
    document.dispatchEvent(new Event("visibilitychange"));
    expect(received).toEqual([]);
  });

  it("clears state on detach and stops listening", () => {
    dispatchKey("keydown", { code: "KeyW", key: "w" });
    expect(getMoveVector()).toEqual({ x: 0, y: 1 });

    detach();
    // After detach, key state is cleared internally.
    expect(getMoveVector()).toEqual({ x: 0, y: 0 });

    // Further events should not be captured.
    const countBefore = received.length;
    dispatchKey("keydown", { code: "KeyD", key: "d" });
    expect(received).toHaveLength(countBefore);

    // Prevent afterEach from double-detaching in a harmful way; make it a no-op.
    detach = () => {};
  });

  it("prevents default for movement keys when emitting", () => {
    const event = dispatchKey("keydown", { code: "ArrowUp", key: "ArrowUp" });
    expect(event.defaultPrevented).toBe(true);
  });

  it("does not prevent default for Escape/M/?", () => {
    const esc = dispatchKey("keydown", { code: "Escape", key: "Escape" });
    const m = dispatchKey("keydown", { code: "KeyM", key: "m" });
    const q = dispatchKey("keydown", { code: "Slash", key: "?", shiftKey: true });
    expect(esc.defaultPrevented).toBe(false);
    expect(m.defaultPrevented).toBe(false);
    expect(q.defaultPrevented).toBe(false);
  });
});
