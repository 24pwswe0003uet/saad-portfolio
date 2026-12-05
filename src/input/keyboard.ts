import type { Vec2 } from "../contracts/types";
import { emitIntent } from "./actionBus";

export interface MoveVector {
  x: number;
  y: number;
}

const MOVEMENT_CODES = new Set([
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
]);

const pressedCodes = new Set<string>();

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

function hasBlockingModifier(event: KeyboardEvent): boolean {
  return event.ctrlKey || event.metaKey || event.altKey;
}

function computeMoveVector(): MoveVector {
  let x = 0;
  let y = 0;

  if (pressedCodes.has("KeyA") || pressedCodes.has("ArrowLeft")) x -= 1;
  if (pressedCodes.has("KeyD") || pressedCodes.has("ArrowRight")) x += 1;
  if (pressedCodes.has("KeyW") || pressedCodes.has("ArrowUp")) y += 1;
  if (pressedCodes.has("KeyS") || pressedCodes.has("ArrowDown")) y -= 1;

  return { x, y };
}

export function getMoveVector(): MoveVector {
  return computeMoveVector();
}

function emitMoveIntent(): void {
  const { x, y } = computeMoveVector();
  const direction: Vec2 = [x, y];
  emitIntent({ type: "moveIntent", direction });
}

function clearMovementState(): boolean {
  if (pressedCodes.size === 0) return false;
  pressedCodes.clear();
  return true;
}

function handleKeyDown(event: KeyboardEvent): void {
  // Ignore OS key-repeat for all handled intents (movement + discrete nav).
  if (event.repeat) return;

  // Discrete navigation intents (not movement).
  if (event.key === "?" && !event.ctrlKey && !event.metaKey && !event.altKey) {
    if (isEditableTarget(event.target)) return;
    emitIntent({ type: "showControls" });
    return;
  }

  if (event.code === "Escape") {
    emitIntent({ type: "back" });
    return;
  }

  if (event.code === "KeyM" && !event.ctrlKey && !event.metaKey && !event.altKey) {
    if (isEditableTarget(event.target)) return;
    emitIntent({ type: "toggleMenu" });
    return;
  }

  if (!MOVEMENT_CODES.has(event.code)) return;
  if (isEditableTarget(event.target)) return;
  if (hasBlockingModifier(event)) return;

  if (!pressedCodes.has(event.code)) {
    pressedCodes.add(event.code);
    event.preventDefault();
    emitMoveIntent();
  } else {
    // Already pressed; still prevent default to avoid page scroll on arrows.
    event.preventDefault();
  }
}

function handleKeyUp(event: KeyboardEvent): void {
  if (!MOVEMENT_CODES.has(event.code)) return;
  if (!pressedCodes.has(event.code)) return;

  pressedCodes.delete(event.code);
  // Only prevent default when this was an active movement key we owned.
  if (!isEditableTarget(event.target)) {
    event.preventDefault();
  }
  emitMoveIntent();
}

function handleBlur(): void {
  if (clearMovementState()) {
    emitMoveIntent();
  }
}

function handleVisibilityChange(): void {
  if (typeof document !== "undefined" && document.visibilityState === "hidden") {
    if (clearMovementState()) {
      emitMoveIntent();
    }
  }
}

export function attachKeyboard(): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", handleKeyUp);
  window.addEventListener("blur", handleBlur);
  document.addEventListener("visibilitychange", handleVisibilityChange);

  return () => {
    window.removeEventListener("keydown", handleKeyDown);
    window.removeEventListener("keyup", handleKeyUp);
    window.removeEventListener("blur", handleBlur);
    document.removeEventListener("visibilitychange", handleVisibilityChange);
    if (clearMovementState()) {
      // State cleared on detach; no intent emission needed because consumers
      // should detach alongside their subscription lifecycle.
    }
  };
}

/**
 * Test-only helper to reset module-level key state between tests.
 * Not part of the public runtime API contract.
 */
export function __resetKeyboardStateForTests(): void {
  pressedCodes.clear();
}
