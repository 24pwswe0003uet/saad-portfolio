import { type ComponentRef, useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { Camera } from "three";
import type { StationId } from "../app/views";
import { useReducedMotion } from "../ui/useReducedMotion";
import {
  createTransition,
  resolveViewpoint,
  advanceTransition,
  type CameraTransition,
  type CameraViewpoint,
} from "./useCameraTransition";

type OrbitControlsInstance = ComponentRef<typeof OrbitControls>;

interface CameraRigProps {
  /** Desired destination: a station id, or null for the hub. */
  station: StationId | null;
  /** Fired once when the camera arrives at a station (never for the hub). */
  onArrived?: (stationId: StationId) => void;
  /** Fired once when a transition finishes, including the return to hub. */
  onTransitionEnd?: () => void;
}

function applyViewpoint(
  camera: Camera,
  controls: OrbitControlsInstance,
  viewpoint: CameraViewpoint
): void {
  camera.position.set(
    viewpoint.position[0],
    viewpoint.position[1],
    viewpoint.position[2]
  );
  controls.target.set(
    viewpoint.target[0],
    viewpoint.target[1],
    viewpoint.target[2]
  );
  camera.lookAt(viewpoint.target[0], viewpoint.target[1], viewpoint.target[2]);
}

/**
 * Owns the orbit-first camera. OrbitControls is active while idle and disabled
 * during a station transition; the camera flies an eased quadratic bezier from
 * its current pose to the destination, then controls are restored.
 */
export function CameraRig({ station, onArrived, onTransitionEnd }: CameraRigProps) {
  const camera = useThree((state) => state.camera);
  const controlsRef = useRef<OrbitControlsInstance>(null);
  const transitionRef = useRef<CameraTransition | null>(null);
  const pendingStationRef = useRef<StationId | null>(null);
  const lastStationRef = useRef<StationId | null | undefined>(undefined);
  const reducedMotion = useReducedMotion();

  const onArrivedRef = useRef(onArrived);
  const onTransitionEndRef = useRef(onTransitionEnd);
  useEffect(() => {
    onArrivedRef.current = onArrived;
  }, [onArrived]);
  useEffect(() => {
    onTransitionEndRef.current = onTransitionEnd;
  }, [onTransitionEnd]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    // The first render establishes the baseline pose; it is not a transition.
    if (lastStationRef.current === undefined) {
      lastStationRef.current = station;
      return;
    }

    const stationChanged = lastStationRef.current !== station;
    // If motion preference flips to "reduce" mid-flight, cut immediately even
    // though the destination station has not changed.
    const shouldCutInFlight =
      reducedMotion &&
      !stationChanged &&
      (transitionRef.current !== null || pendingStationRef.current !== null);

    if (!stationChanged && !shouldCutInFlight) return;
    if (stationChanged) {
      lastStationRef.current = station;
    }

    const destination = resolveViewpoint(station);

    // Reduced motion: instant cut (docs/design/accessibility.md §6).
    // Also defensively clear any in-flight transition so a mid-flight preference
    // flip cannot keep ticking in useFrame and emit a second arrival/end.
    if (reducedMotion) {
      transitionRef.current = null;
      pendingStationRef.current = null;
      controls.enabled = true;
      applyViewpoint(camera, controls, destination);
      controls.update();
      if (station !== null) onArrivedRef.current?.(station);
      onTransitionEndRef.current?.();
      return;
    }

    const from: CameraViewpoint = {
      position: [camera.position.x, camera.position.y, camera.position.z],
      target: [controls.target.x, controls.target.y, controls.target.z],
    };

    pendingStationRef.current = station;
    transitionRef.current = createTransition(from, destination);
    controls.enabled = false;
  }, [station, reducedMotion, camera]);

  useFrame((_state, delta) => {
    const transition = transitionRef.current;
    const controls = controlsRef.current;
    if (!transition || !controls) return;

    const tick = advanceTransition(transition, delta * 1000);
    transitionRef.current = tick.transition;

    // Controls are disabled, so drive the camera pose directly this frame.
    applyViewpoint(camera, controls, tick.viewpoint);

    if (!tick.done) return;

    transitionRef.current = null;
    controls.enabled = true;
    controls.update();

    const arrivedStation = pendingStationRef.current;
    pendingStationRef.current = null;
    if (arrivedStation !== null) onArrivedRef.current?.(arrivedStation);
    onTransitionEndRef.current?.();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.05}
      maxPolarAngle={Math.PI / 2.2}
      minDistance={3}
      maxDistance={15}
    />
  );
}
