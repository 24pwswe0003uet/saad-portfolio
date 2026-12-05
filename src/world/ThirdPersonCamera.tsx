/**
 * src/world/ThirdPersonCamera.tsx
 * Smooth third-person camera that follows the character from behind and above.
 * Lerps position and always looks at the character.
 */
import { useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";

interface ThirdPersonCameraProps {
  /** Character's world position (updated every frame by Character) */
  targetRef: React.MutableRefObject<THREE.Vector3>;
  /** Camera offset from character: [behind, up, right] */
  offset?: [number, number, number];
  /** How fast camera catches up (0-1, higher = snappier) */
  smoothing?: number;
}

const _idealPosition = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();

export function ThirdPersonCamera({
  targetRef,
  offset = [0, 3, 6],
  smoothing = 0.08,
}: ThirdPersonCameraProps) {
  const { camera } = useThree();
  const initialized = useRef(false);

  useFrame((_state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.1);
    const target = targetRef.current;

    // Desired camera position: behind and above character
    _idealPosition.set(
      target.x,
      target.y + offset[1],
      target.z + offset[2],
    );

    // On first frame, snap to position
    if (!initialized.current) {
      camera.position.copy(_idealPosition);
      initialized.current = true;
    }

    // Smooth follow with frame-rate independent lerp
    const lerpFactor = 1 - Math.pow(1 - smoothing, dt * 60);
    camera.position.lerp(_idealPosition, lerpFactor);

    // Look at character (slightly above ground level)
    _lookTarget.set(target.x, target.y + 1.2, target.z);
    camera.lookAt(_lookTarget);
  });

  return null; // No visual — just controls the camera
}
