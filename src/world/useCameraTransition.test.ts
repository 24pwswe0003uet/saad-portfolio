import { describe, expect, it } from "vitest";
import {
  CAMERA_TRANSITION_DURATION_MS,
  EYE_HEIGHT,
  HUB_VIEWPOINT,
  STATION_VIEW_DISTANCE,
  TRANSITION_ARC_HEIGHT,
  advanceTransition,
  computeArcControlPoint,
  computeCameraViewpointAt,
  createTransition,
  cubicBezierEasing,
  lerpVec3,
  quadraticBezier,
  resolveViewpoint,
  type CameraViewpoint,
  type Vec3,
} from "./useCameraTransition";

function expectVec3Close(actual: Vec3, expected: Vec3, precision = 6): void {
  expect(actual[0]).toBeCloseTo(expected[0], precision);
  expect(actual[1]).toBeCloseTo(expected[1], precision);
  expect(actual[2]).toBeCloseTo(expected[2], precision);
}

const FROM: CameraViewpoint = {
  position: [0, 2, 8],
  target: [0, 0, 0],
};

const TO: CameraViewpoint = {
  position: [0, 1.7, -8.5],
  target: [0, 0.5, -5],
};

describe("cubicBezierEasing (--ease-in-out)", () => {
  it("pins the endpoints", () => {
    expect(cubicBezierEasing(0)).toBe(0);
    expect(cubicBezierEasing(1)).toBe(1);
  });

  it("is symmetric about the midpoint", () => {
    expect(cubicBezierEasing(0.5)).toBeCloseTo(0.5, 6);
    for (let i = 1; i < 100; i += 1) {
      const t = i / 100;
      expect(cubicBezierEasing(t) + cubicBezierEasing(1 - t)).toBeCloseTo(1, 6);
    }
  });

  it("is monotonically non-decreasing", () => {
    let previous = cubicBezierEasing(0);
    for (let i = 1; i <= 100; i += 1) {
      const current = cubicBezierEasing(i / 100);
      expect(current).toBeGreaterThanOrEqual(previous - 1e-9);
      previous = current;
    }
  });

  it("clamps progress outside [0, 1]", () => {
    expect(cubicBezierEasing(-0.5)).toBe(0);
    expect(cubicBezierEasing(1.5)).toBe(1);
  });

  it("starts slower than linear and ends faster than linear", () => {
    // An ease-in-out curve is below the diagonal in the first half.
    expect(cubicBezierEasing(0.1)).toBeLessThan(0.1);
    expect(cubicBezierEasing(0.9)).toBeGreaterThan(0.9);
  });
});

describe("quadraticBezier", () => {
  it("returns the endpoints exactly", () => {
    const start: Vec3 = [0, 0, 0];
    const control: Vec3 = [0, 2, 0];
    const end: Vec3 = [0, 0, 2];
    expect(quadraticBezier(start, control, end, 0)).toEqual([0, 0, 0]);
    expect(quadraticBezier(start, control, end, 1)).toEqual([0, 0, 2]);
  });

  it("computes the known midpoint", () => {
    expect(quadraticBezier([0, 0, 0], [0, 2, 0], [0, 0, 2], 0.5)).toEqual([0, 1, 0.5]);
  });

  it("clamps the parameter", () => {
    expect(quadraticBezier([1, 2, 3], [4, 5, 6], [7, 8, 9], -1)).toEqual([1, 2, 3]);
    expect(quadraticBezier([1, 2, 3], [4, 5, 6], [7, 8, 9], 2)).toEqual([7, 8, 9]);
  });
});

describe("lerpVec3", () => {
  it("returns the endpoints and the midpoint", () => {
    expect(lerpVec3([0, 0, 0], [10, 20, 30], 0)).toEqual([0, 0, 0]);
    expect(lerpVec3([0, 0, 0], [10, 20, 30], 1)).toEqual([10, 20, 30]);
    expect(lerpVec3([0, 0, 0], [10, 20, 30], 0.5)).toEqual([5, 10, 15]);
  });
});

describe("computeArcControlPoint", () => {
  it("lifts the midpoint by the arc height", () => {
    expect(computeArcControlPoint([0, 0, 0], [10, 0, 0], 2)).toEqual([5, 2, 0]);
  });

  it("keeps the arc height relative to the midpoint elevation", () => {
    expect(computeArcControlPoint([0, 2, 0], [0, 4, 0], 2)).toEqual([0, 5, 0]);
  });
});

describe("resolveViewpoint", () => {
  it("uses the hub viewpoint for null", () => {
    expect(resolveViewpoint(null)).toEqual(HUB_VIEWPOINT);
  });

  it("offsets outward from the about station anchor at eye height", () => {
    expect(resolveViewpoint("about")).toEqual({
      position: [0, EYE_HEIGHT, -(5 + STATION_VIEW_DISTANCE)],
      target: [0, 0.5, -5],
    });
  });

  it("offsets outward from the skills station anchor at eye height", () => {
    expect(resolveViewpoint("skills")).toEqual({
      position: [5 + STATION_VIEW_DISTANCE, EYE_HEIGHT, 0],
      target: [5, 0.5, 0],
    });
  });

  it("keeps every station's target on its anchor and camera at eye height", () => {
    const anchors: Array<[Parameters<typeof resolveViewpoint>[0], Vec3]> = [
      ["about", [0, 0.5, -5]],
      ["skills", [5, 0.5, 0]],
      ["projects", [0, 0.5, 5]],
      ["contact", [-5, 0.5, 0]],
    ];
    for (const [stationId, anchor] of anchors) {
      const viewpoint = resolveViewpoint(stationId);
      expect(viewpoint.target).toEqual(anchor);
      expect(viewpoint.position[1]).toBe(EYE_HEIGHT);
      // The camera sits on the same compass bearing, just further out.
      const radius = Math.hypot(viewpoint.position[0], viewpoint.position[2]);
      expect(radius).toBeCloseTo(5 + STATION_VIEW_DISTANCE, 6);
    }
  });
});

describe("computeCameraViewpointAt", () => {
  it("returns exact endpoints", () => {
    expect(computeCameraViewpointAt(FROM, TO, 0)).toEqual(FROM);
    expect(computeCameraViewpointAt(FROM, TO, 1)).toEqual(TO);
  });

  it("arcs above the straight line between endpoints", () => {
    const straightMidpointY = (FROM.position[1] + TO.position[1]) / 2;
    const midpoint = computeCameraViewpointAt(FROM, TO, 0.5);
    expect(midpoint.position[1]).toBeGreaterThan(straightMidpointY);
  });

  it("lerps the look-at target to the destination", () => {
    const midpoint = computeCameraViewpointAt(FROM, TO, 0.5);
    expectVec3Close(midpoint.target, [0, 0.25, -2.5]);
  });

  it("uses the configured arc height", () => {
    const low = computeCameraViewpointAt(FROM, TO, 0.5, 0.5);
    const high = computeCameraViewpointAt(FROM, TO, 0.5, 3);
    expect(high.position[1]).toBeGreaterThan(low.position[1]);
  });

  it("clamps progress outside [0, 1]", () => {
    expect(computeCameraViewpointAt(FROM, TO, -1)).toEqual(FROM);
    expect(computeCameraViewpointAt(FROM, TO, 2)).toEqual(TO);
  });
});

describe("transition scheduler", () => {
  it("uses --timing-slow (500ms) by default", () => {
    expect(CAMERA_TRANSITION_DURATION_MS).toBe(500);
    const transition = createTransition(FROM, TO);
    expect(transition.durationMs).toBe(500);
    expect(transition.arcHeight).toBe(TRANSITION_ARC_HEIGHT);
    expect(transition.elapsedMs).toBe(0);
    expect(transition.completed).toBe(false);
  });

  it("samples the bezier for a partial tick", () => {
    const tick = advanceTransition(createTransition(FROM, TO), 250);
    expect(tick.done).toBe(false);
    expect(tick.transition.elapsedMs).toBe(250);
    expectVec3Close(tick.viewpoint.position, computeCameraViewpointAt(FROM, TO, 0.5).position);
    expectVec3Close(tick.viewpoint.target, [0, 0.25, -2.5]);
  });

  it("completes exactly once and lands on the destination", () => {
    const first = advanceTransition(createTransition(FROM, TO), 250);
    const second = advanceTransition(first.transition, 250);
    expect(second.done).toBe(true);
    expect(second.transition.completed).toBe(true);
    expect(second.viewpoint).toEqual(TO);

    // Latched: further ticks never report done again.
    const third = advanceTransition(second.transition, 250);
    expect(third.done).toBe(false);
    expect(third.transition.completed).toBe(true);
    expect(third.viewpoint).toEqual(TO);
  });

  it("reports done for exactly one tick across many frames", () => {
    let transition = createTransition(FROM, TO);
    let doneCount = 0;
    // 40 frames at 60fps (~667ms) comfortably exceeds the 500ms duration.
    for (let i = 0; i < 40; i += 1) {
      const tick = advanceTransition(transition, 1000 / 60);
      if (tick.done) doneCount += 1;
      transition = tick.transition;
    }
    expect(doneCount).toBe(1);
  });

  it("clamps overshoot and non-positive deltas", () => {
    const overshoot = advanceTransition(createTransition(FROM, TO), 10_000);
    expect(overshoot.done).toBe(true);
    expect(overshoot.transition.elapsedMs).toBe(CAMERA_TRANSITION_DURATION_MS);

    const negative = advanceTransition(createTransition(FROM, TO), -50);
    expect(negative.done).toBe(false);
    expect(negative.transition.elapsedMs).toBe(0);

    const nan = advanceTransition(createTransition(FROM, TO), Number.NaN);
    expect(nan.done).toBe(false);
    expect(nan.transition.elapsedMs).toBe(0);
  });

  it("completes a zero-duration transition immediately (reduced motion cut)", () => {
    const tick = advanceTransition(createTransition(FROM, TO, { durationMs: 0 }), 0);
    expect(tick.done).toBe(true);
    expect(tick.viewpoint).toEqual(TO);
  });

  it("keeps custom duration and arc height", () => {
    const transition = createTransition(FROM, TO, { durationMs: 200, arcHeight: 4 });
    const tick = advanceTransition(transition, 100);
    expect(tick.transition.durationMs).toBe(200);
    expect(tick.transition.arcHeight).toBe(4);
    expectVec3Close(
      tick.viewpoint.position,
      computeCameraViewpointAt(FROM, TO, 0.5, 4).position
    );
  });
});
