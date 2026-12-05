import type { StationId } from "../app/views";
import { STATION_POSITIONS } from "../contracts/types";

/**
 * Pure camera-transition math for the Orbital Hub.
 *
 * Nothing in this module touches Three.js, the DOM, or React. That keeps the
 * flight path and timing deterministic and unit-testable without a WebGL canvas.
 */

export type Vec3 = readonly [number, number, number];

export interface CameraViewpoint {
  position: Vec3;
  target: Vec3;
}

/** `--timing-slow` from docs/design/motion.md §1. */
export const CAMERA_TRANSITION_DURATION_MS = 500;

/** Eye height above the platform surface (docs/design/stations.md). */
export const EYE_HEIGHT = 1.7;

/** How far outward from the station anchor the camera holds. */
export const STATION_VIEW_DISTANCE = 3.5;

/** Vertical lift of the quadratic control point; produces a curved flight path. */
export const TRANSITION_ARC_HEIGHT = 1.5;

/**
 * `--ease-in-out` control points from docs/design/motion.md §2:
 * `cubic-bezier(0.45, 0, 0.55, 1)`.
 */
const EASE_IN_OUT: readonly [number, number, number, number] = [0.45, 0, 0.55, 1];

/** Resting viewpoint at the hub centre. Matches the initial Canvas camera. */
export const HUB_VIEWPOINT: CameraViewpoint = {
  position: [0, 2, 8],
  target: [0, 0, 0],
};

function clamp01(value: number): number {
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
}

/** One axis of a cubic bezier whose first control point is 0 and last is 1. */
function bezierAxis(t: number, p1: number, p2: number): number {
  const u = 1 - t;
  return 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t;
}

/** Derivative of {@link bezierAxis} with respect to `t`. */
function bezierAxisSlope(t: number, p1: number, p2: number): number {
  const u = 1 - t;
  return 3 * u * u * p1 + 6 * u * t * (p2 - p1) + 3 * t * t * (1 - p2);
}

/**
 * Evaluate a cubic-bezier easing as a mapping from progress (x) to eased value
 * (y). Deterministic: Newton-Raphson with a bisection fallback.
 */
export function cubicBezierEasing(progress: number): number {
  const x = clamp01(progress);
  if (x === 0) return 0;
  if (x === 1) return 1;

  const [x1, y1, x2, y2] = EASE_IN_OUT;

  let t = x;
  for (let i = 0; i < 8; i += 1) {
    const error = bezierAxis(t, x1, x2) - x;
    if (Math.abs(error) < 1e-7) break;
    const slope = bezierAxisSlope(t, x1, x2);
    if (Math.abs(slope) < 1e-7) break;
    t -= error / slope;
  }

  // Fallback / refinement: bisection is slow but unconditionally stable.
  if (t < 0 || t > 1 || Math.abs(bezierAxis(t, x1, x2) - x) > 1e-5) {
    let low = 0;
    let high = 1;
    t = x;
    for (let i = 0; i < 40; i += 1) {
      const value = bezierAxis(t, x1, x2);
      if (Math.abs(value - x) < 1e-7) break;
      if (value < x) {
        low = t;
      } else {
        high = t;
      }
      t = (low + high) / 2;
    }
  }

  return clamp01(bezierAxis(t, y1, y2));
}

/** Point on a quadratic bezier at parameter `t` (clamped to `[0, 1]`). */
export function quadraticBezier(
  start: Vec3,
  control: Vec3,
  end: Vec3,
  t: number
): Vec3 {
  const p = clamp01(t);
  const u = 1 - p;
  const a = u * u;
  const b = 2 * u * p;
  const c = p * p;
  return [
    a * start[0] + b * control[0] + c * end[0],
    a * start[1] + b * control[1] + c * end[1],
    a * start[2] + b * control[2] + c * end[2],
  ];
}

/** Component-wise linear interpolation between two points. */
export function lerpVec3(from: Vec3, to: Vec3, t: number): Vec3 {
  const p = clamp01(t);
  return [
    from[0] + (to[0] - from[0]) * p,
    from[1] + (to[1] - from[1]) * p,
    from[2] + (to[2] - from[2]) * p,
  ];
}

/**
 * The single control point of the quadratic flight path. It sits above the
 * midpoint of the two endpoints so the camera arcs instead of sliding along a
 * straight line.
 */
export function computeArcControlPoint(
  from: Vec3,
  to: Vec3,
  arcHeight: number
): Vec3 {
  return [
    (from[0] + to[0]) / 2,
    (from[1] + to[1]) / 2 + arcHeight,
    (from[2] + to[2]) / 2,
  ];
}

/**
 * Camera viewpoint at a given linear progress along a transition: the position
 * follows the eased quadratic bezier, the look-at target lerps to its
 * destination. Endpoints are exact (no floating-point drift).
 */
export function computeCameraViewpointAt(
  from: CameraViewpoint,
  to: CameraViewpoint,
  progress: number,
  arcHeight: number = TRANSITION_ARC_HEIGHT
): CameraViewpoint {
  const eased = cubicBezierEasing(progress);
  const control = computeArcControlPoint(from.position, to.position, arcHeight);
  return {
    position: quadraticBezier(from.position, control, to.position, eased),
    target: lerpVec3(from.target, to.target, eased),
  };
}

/**
 * Destination viewpoint for a station (or the hub when `stationId` is null).
 * The camera is offset outward from the anchor, away from the hub centre, at
 * eye height, and looks at the anchor.
 */
export function resolveViewpoint(stationId: StationId | null): CameraViewpoint {
  if (stationId === null) return HUB_VIEWPOINT;

  const anchor = STATION_POSITIONS[stationId];
  const horizontalDistance = Math.hypot(anchor[0], anchor[2]);
  // All station anchors are on the compass points, but fall back to +Z so the
  // function stays total if the layout ever changes.
  const dirX = horizontalDistance === 0 ? 0 : anchor[0] / horizontalDistance;
  const dirZ = horizontalDistance === 0 ? 1 : anchor[2] / horizontalDistance;

  return {
    position: [
      anchor[0] + dirX * STATION_VIEW_DISTANCE,
      EYE_HEIGHT,
      anchor[2] + dirZ * STATION_VIEW_DISTANCE,
    ],
    target: anchor,
  };
}

export interface CameraTransitionOptions {
  durationMs?: number;
  arcHeight?: number;
}

export interface CameraTransition {
  readonly from: CameraViewpoint;
  readonly to: CameraViewpoint;
  readonly elapsedMs: number;
  readonly durationMs: number;
  readonly arcHeight: number;
  /** Latched once the transition has been reported complete. */
  readonly completed: boolean;
}

export interface TransitionTick {
  transition: CameraTransition;
  viewpoint: CameraViewpoint;
  /** True on the first tick that reaches the destination, never again. */
  done: boolean;
}

/** Create a fresh transition. The scheduler starts at `elapsedMs = 0`. */
export function createTransition(
  from: CameraViewpoint,
  to: CameraViewpoint,
  options: CameraTransitionOptions = {}
): CameraTransition {
  const durationMs = options.durationMs ?? CAMERA_TRANSITION_DURATION_MS;
  return {
    from,
    to,
    elapsedMs: 0,
    durationMs: Math.max(0, durationMs),
    arcHeight: options.arcHeight ?? TRANSITION_ARC_HEIGHT,
    completed: false,
  };
}

/**
 * Advance a transition by a delta in milliseconds.
 *
 * `done` is latched: it is true exactly once per transition. Advancing an
 * already-completed transition is a no-op that reports `done: false`.
 */
export function advanceTransition(
  transition: CameraTransition,
  deltaMs: number
): TransitionTick {
  if (transition.completed) {
    return { transition, viewpoint: transition.to, done: false };
  }

  const delta = Number.isFinite(deltaMs) ? Math.max(0, deltaMs) : 0;
  const elapsedMs = Math.min(transition.elapsedMs + delta, transition.durationMs);

  if (elapsedMs >= transition.durationMs) {
    return {
      transition: { ...transition, elapsedMs: transition.durationMs, completed: true },
      viewpoint: transition.to,
      done: true,
    };
  }

  const progress = transition.durationMs === 0 ? 1 : elapsedMs / transition.durationMs;
  return {
    transition: { ...transition, elapsedMs },
    viewpoint: computeCameraViewpointAt(
      transition.from,
      transition.to,
      progress,
      transition.arcHeight
    ),
    done: false,
  };
}
