import { useCallback, useEffect, useMemo, useRef } from "react";
import type { Camera } from "three";
import type { Vec2 } from "../contracts/types";
import { subscribeIntent } from "../input/actionBus";
import { EYE_HEIGHT } from "./useCameraTransition";

/**
 * Heading-relative walkable locomotion for the Orbital Hub.
 *
 * The movement math in this module is pure: it never touches Three.js, the DOM,
 * or React. A thin `useLocomotion` hook reads the camera/OrbitControls pose,
 * feeds the latest `moveIntent` through the pure step, and applies the result.
 * That split keeps the geometry (heading, acceleration, walkable radius, eye
 * height) unit-testable without a WebGL canvas.
 *
 * Design references:
 * - `docs/architecture/input-mapping.md` — WASD/arrows are heading-relative,
 *   accelerated + damped, suspended while a panel is open or a field is focused.
 * - `docs/design/stations.md` "Walkable Zone" — radius 5, gentle resistance at
 *   the platform edge, eye height 1.7, no fall-off.
 * - `docs/design/accessibility.md` §6 — reduced motion keeps direct movement
 *   but drops inertia/glide.
 */

/** Walkable radius of the hub platform (docs/design/stations.md). */
export const WALK_RADIUS = 5;

/** Fraction of the radius where edge resistance starts (4 of 5 units). */
export const EDGE_RESISTANCE_START_RATIO = 0.8;

/** Speed multiplier at the platform edge — resists, never hard-stops. */
export const EDGE_MIN_SPEED_SCALE = 0.25;

/** Top walking speed in units per second [R]. */
export const WALK_SPEED = 3.2;

/** Acceleration in units per second squared [R]. */
export const WALK_ACCELERATION = 12;

/** Exponential damping rate (per second) once input is released [R]. */
export const WALK_DAMPING = 8;

/**
 * Largest frame delta the step will integrate. A backgrounded tab can hand in
 * a multi-second delta; clamping keeps the camera from teleporting.
 */
export const MAX_STEP_SECONDS = 0.1;

/** Below this speed a residual glide is snapped to rest. */
const STOP_EPSILON = 0.001;

const EPSILON = 1e-6;

/** Eye height maintained while walking (re-exported from the camera module). */
export const WALK_EYE_HEIGHT = EYE_HEIGHT;

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
}

function positive(value: number | undefined, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? value
    : fallback;
}

function sanitizePoint(point: Vec2): Vec2 {
  const x = Number.isFinite(point[0]) ? point[0] : 0;
  const z = Number.isFinite(point[1]) ? point[1] : 0;
  return [x, z];
}

/**
 * Horizontal (XZ) projection of a camera look direction, normalised.
 *
 * Falls back to world -Z when the camera looks straight down/up, so a
 * degenerate heading can never produce NaN movement.
 */
export function horizontalForward(
  direction: readonly [number, number, number]
): Vec2 {
  const dx = direction[0];
  const dz = direction[2];
  if (!Number.isFinite(dx) || !Number.isFinite(dz)) return [0, -1];
  const length = Math.hypot(dx, dz);
  if (length < EPSILON) return [0, -1];
  return [dx / length, dz / length];
}

/**
 * Convert a local move intent (`x` strafe right, `y` forward) into a world XZ
 * direction using the camera's current heading.
 *
 * The result has length 0 (no input) or <= 1, so diagonals are not faster than
 * cardinal movement.
 */
export function intentToWorldDirection(forward: Vec2, intent: Vec2): Vec2 {
  const forwardX = Number.isFinite(forward[0]) ? forward[0] : 0;
  const forwardZ = Number.isFinite(forward[1]) ? forward[1] : -1;
  const forwardLength = Math.hypot(forwardX, forwardZ);
  const fx = forwardLength > EPSILON ? forwardX / forwardLength : 0;
  const fz = forwardLength > EPSILON ? forwardZ / forwardLength : -1;

  // Right-hand basis: right = forward x up (up = +Y).
  const rx = -fz;
  const rz = fx;

  let strafe = Number.isFinite(intent[0]) ? intent[0] : 0;
  let forwardAmount = Number.isFinite(intent[1]) ? intent[1] : 0;
  const magnitude = Math.hypot(strafe, forwardAmount);
  if (magnitude > 1) {
    strafe /= magnitude;
    forwardAmount /= magnitude;
  }

  const worldX = fx * forwardAmount + rx * strafe;
  const worldZ = fz * forwardAmount + rz * strafe;
  if (Math.hypot(worldX, worldZ) < EPSILON) return [0, 0];
  return [worldX, worldZ];
}

/**
 * Speed multiplier for a camera at `radius` from the hub centre.
 *
 * Full speed inside 80% of the walkable radius, easing down to
 * {@link EDGE_MIN_SPEED_SCALE} at the boundary. This is the "gentle
 * resistance" from the design brief rather than a hard wall.
 */
export function edgeResistance(
  radius: number,
  maxRadius: number = WALK_RADIUS
): number {
  if (!Number.isFinite(radius) || radius <= 0) return 1;
  const limit = positive(maxRadius, WALK_RADIUS);
  const start = limit * EDGE_RESISTANCE_START_RATIO;
  if (radius <= start) return 1;
  const t = clamp01((radius - start) / (limit - start));
  return 1 - t * (1 - EDGE_MIN_SPEED_SCALE);
}

/**
 * Keep a candidate camera XZ position inside the walkable zone.
 *
 * - Inside the zone the radius is hard-bounded, so a single large step cannot
 *   tunnel through the edge.
 * - A pose that already starts outside the zone (the committed hub establishing
 *   shot at radius 8) is never pushed further out; inward movement is allowed
 *   so the user can walk back onto the platform.
 */
export function constrainToWalkableZone(
  current: Vec2,
  candidate: Vec2,
  maxRadius: number = WALK_RADIUS
): Vec2 {
  const limit = positive(maxRadius, WALK_RADIUS);
  const currentX = Number.isFinite(current[0]) ? current[0] : 0;
  const currentZ = Number.isFinite(current[1]) ? current[1] : 0;
  const nextX = Number.isFinite(candidate[0]) ? candidate[0] : currentX;
  const nextZ = Number.isFinite(candidate[1]) ? candidate[1] : currentZ;

  const currentRadius = Math.hypot(currentX, currentZ);
  const candidateRadius = Math.hypot(nextX, nextZ);
  const allowedRadius = Math.max(limit, currentRadius);

  if (candidateRadius <= allowedRadius || candidateRadius < EPSILON) {
    return [nextX, nextZ];
  }

  const scale = allowedRadius / candidateRadius;
  return [nextX * scale, nextZ * scale];
}

export interface LocomotionState {
  /** Camera position on the platform plane (X, Z). */
  position: Vec2;
  /** Horizontal velocity in units per second. */
  velocity: Vec2;
}

export interface LocomotionInput {
  /** Latest `moveIntent.direction`: x strafes right, y walks forward. */
  intent: Vec2;
  /** Camera heading projected onto the XZ plane. */
  forward: Vec2;
}

export interface LocomotionConfig {
  speed?: number;
  acceleration?: number;
  damping?: number;
  maxRadius?: number;
  /** Reduced motion: instantaneous velocity, no inertia glide. */
  reducedMotion?: boolean;
}

export interface LocomotionStep extends LocomotionState {
  /** True when the camera actually translated during this step. */
  moved: boolean;
  /** Distance travelled this step in world units. */
  distance: number;
  /** Eye height the camera must hold while walking (never drifts). */
  eyeHeight: number;
  /** Speed multiplier applied near the platform edge (1 = free movement). */
  resistance: number;
}

function moveTowards(current: Vec2, target: Vec2, maxDelta: number): Vec2 {
  const dx = target[0] - current[0];
  const dz = target[1] - current[1];
  const distance = Math.hypot(dx, dz);
  if (distance <= maxDelta || distance < EPSILON) {
    return [target[0], target[1]];
  }
  const scale = maxDelta / distance;
  return [current[0] + dx * scale, current[1] + dz * scale];
}

/**
 * Advance locomotion state by one frame.
 *
 * Pure and deterministic: the same inputs always produce the same outputs. The
 * caller supplies the camera's current XZ position and heading, so there is no
 * internal position bookkeeping to drift out of sync with OrbitControls.
 */
export function advanceLocomotion(
  state: LocomotionState,
  input: LocomotionInput,
  deltaSeconds: number,
  config: LocomotionConfig = {}
): LocomotionStep {
  const speed = positive(config.speed, WALK_SPEED);
  const acceleration = positive(config.acceleration, WALK_ACCELERATION);
  const damping = positive(config.damping, WALK_DAMPING);
  const maxRadius = positive(config.maxRadius, WALK_RADIUS);
  const reducedMotion = config.reducedMotion === true;

  const position = sanitizePoint(state.position);
  let velocity = sanitizePoint(state.velocity);
  const radius = Math.hypot(position[0], position[1]);
  const resistance = edgeResistance(radius, maxRadius);

  const delta =
    Number.isFinite(deltaSeconds) && deltaSeconds > 0
      ? Math.min(deltaSeconds, MAX_STEP_SECONDS)
      : 0;

  if (delta === 0) {
    return {
      position,
      velocity,
      moved: false,
      distance: 0,
      eyeHeight: EYE_HEIGHT,
      resistance,
    };
  }

  const direction = intentToWorldDirection(input.forward, input.intent);
  const desiredVelocity: Vec2 = [
    direction[0] * speed * resistance,
    direction[1] * speed * resistance,
  ];
  const hasInput = Math.hypot(desiredVelocity[0], desiredVelocity[1]) > EPSILON;

  if (reducedMotion) {
    // Direct movement: no acceleration ramp, no residual glide on release.
    velocity = hasInput ? desiredVelocity : [0, 0];
  } else if (hasInput) {
    velocity = moveTowards(velocity, desiredVelocity, acceleration * delta);
  } else {
    const decay = Math.exp(-damping * delta);
    velocity = [velocity[0] * decay, velocity[1] * decay];
    if (Math.hypot(velocity[0], velocity[1]) < STOP_EPSILON) {
      velocity = [0, 0];
    }
  }

  const candidate: Vec2 = [
    position[0] + velocity[0] * delta,
    position[1] + velocity[1] * delta,
  ];
  const constrained = constrainToWalkableZone(position, candidate, maxRadius);
  const deltaX = constrained[0] - position[0];
  const deltaZ = constrained[1] - position[1];
  const distance = Math.hypot(deltaX, deltaZ);
  const requested = Math.hypot(candidate[0] - position[0], candidate[1] - position[1]);

  // If the boundary absorbed part of the step, replace the velocity with the
  // effective one so the camera does not keep pushing into the edge.
  if (requested - distance > EPSILON) {
    velocity = [deltaX / delta, deltaZ / delta];
  }

  return {
    position: constrained,
    velocity,
    moved: distance > EPSILON,
    distance,
    eyeHeight: EYE_HEIGHT,
    resistance,
  };
}

/**
 * True for form fields and contenteditable regions.
 *
 * Mirrors the adapter-level guard in `src/input/keyboard.ts`: even if a key was
 * pressed before focus moved into a field, walking must stop.
 */
export function isEditableElement(element: unknown): boolean {
  if (element === null || typeof element !== "object") return false;
  const candidate = element as { tagName?: unknown; isContentEditable?: unknown };
  if (candidate.isContentEditable === true) return true;
  if (typeof candidate.tagName !== "string") return false;
  const tag = candidate.tagName.toUpperCase();
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

/** Minimum OrbitControls surface the locomotion step needs. */
export interface LocomotionControls {
  target: { x: number; y: number; z: number };
  update: () => void;
}

export interface UseLocomotionOptions {
  camera: Camera;
  /** Live OrbitControls instance (null until drei mounts it). */
  getControls: () => LocomotionControls | null;
  /** True while a station panel is open (owned by the UI/store). */
  suspended?: boolean;
  /** True when the user prefers reduced motion. */
  reducedMotion?: boolean;
  config?: LocomotionConfig;
}

export interface LocomotionFrameApi {
  /** Advance one frame. Call from the rig's own `useFrame` after transitions. */
  step: (deltaSeconds: number) => void;
  /** Drop accumulated momentum (transition start, mount, teardown). */
  reset: () => void;
}

/**
 * Camera heading projected onto XZ, read from the camera quaternion.
 *
 * Reading the quaternion (set synchronously by `lookAt`/OrbitControls) avoids
 * allocating a Vector3 per frame and is one frame fresher than `matrixWorld`.
 */
function readCameraForward(camera: Camera): Vec2 {
  const { x, y, z, w } = camera.quaternion;
  const forwardX = -(2 * (x * z + w * y));
  const forwardZ = -(1 - 2 * (x * x + y * y));
  return horizontalForward([forwardX, 0, forwardZ]);
}

function sanitizeIntent(direction: unknown): Vec2 {
  if (!Array.isArray(direction) || direction.length < 2) return [0, 0];
  const x = direction[0];
  const y = direction[1];
  return [
    typeof x === "number" && Number.isFinite(x) ? x : 0,
    typeof y === "number" && Number.isFinite(y) ? y : 0,
  ];
}

/**
 * React/R3F glue for {@link advanceLocomotion}.
 *
 * Movement is inert while `suspended` is true or an editable field has focus.
 * The camera and the OrbitControls target are translated by the same delta so
 * the orbit pivot never snaps back, and `controls.update()` re-derives the
 * orbit from the moved pose.
 */
export function useLocomotion({
  camera,
  getControls,
  suspended = false,
  reducedMotion = false,
  config,
}: UseLocomotionOptions): LocomotionFrameApi {
  const velocityRef = useRef<Vec2>([0, 0]);
  const intentRef = useRef<Vec2>([0, 0]);
  const editableFocusRef = useRef(false);
  const suspendedRef = useRef(suspended);
  const reducedMotionRef = useRef(reducedMotion);

  useEffect(() => {
    suspendedRef.current = suspended;
    if (suspended) velocityRef.current = [0, 0];
  }, [suspended]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  // Input adapters emit intents only; the world subscribes and owns the camera
  // response. Keyboard emits on press/release transitions, so the latest value
  // is cached and re-read every frame.
  useEffect(() => {
    return subscribeIntent((intent) => {
      if (intent.type !== "moveIntent") return;
      intentRef.current = sanitizeIntent(intent.direction);
    });
  }, []);

  // Suspend walking while a text field has focus, even if keys were pressed
  // before focus moved into the field.
  useEffect(() => {
    if (typeof document === "undefined") return;

    const update = () => {
      editableFocusRef.current = isEditableElement(document.activeElement);
      if (editableFocusRef.current) velocityRef.current = [0, 0];
    };

    update();
    document.addEventListener("focusin", update);
    document.addEventListener("focusout", update);
    window.addEventListener("blur", update);

    return () => {
      document.removeEventListener("focusin", update);
      document.removeEventListener("focusout", update);
      window.removeEventListener("blur", update);
    };
  }, []);

  const reset = useCallback(() => {
    velocityRef.current = [0, 0];
  }, []);

  const step = useCallback(
    (deltaSeconds: number) => {
      const controls = getControls();
      if (!controls) return;

      if (suspendedRef.current || editableFocusRef.current) {
        velocityRef.current = [0, 0];
        return;
      }

      const forward = readCameraForward(camera);
      const current: LocomotionState = {
        position: [camera.position.x, camera.position.z],
        velocity: velocityRef.current,
      };

      const next = advanceLocomotion(
        current,
        { intent: intentRef.current, forward },
        deltaSeconds,
        { ...config, reducedMotion: reducedMotionRef.current }
      );

      velocityRef.current = next.velocity;
      if (!next.moved) return;

      const deltaX = next.position[0] - camera.position.x;
      const deltaZ = next.position[1] - camera.position.z;
      // Keep eye height exact; shift the orbit target by the same amount so the
      // look direction is preserved and OrbitControls cannot pull the pose back.
      const eyeDelta = next.eyeHeight - camera.position.y;

      camera.position.x += deltaX;
      camera.position.z += deltaZ;
      camera.position.y = next.eyeHeight;

      controls.target.x += deltaX;
      controls.target.z += deltaZ;
      controls.target.y += eyeDelta;

      controls.update();
    },
    [camera, getControls, config]
  );

  return useMemo(() => ({ step, reset }), [step, reset]);
}
