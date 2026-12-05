import { useRef, useMemo } from "react";
import { type Mesh, RingGeometry, MeshStandardMaterial, DoubleSide } from "three";
import type { QualityTier } from "../contracts/types";

interface HubPlatformProps {
  quality: QualityTier;
}

/** The central circular platform of the Orbital Hub */
export function HubPlatform({ quality }: HubPlatformProps) {
  const meshRef = useRef<Mesh>(null);

  const segments = quality === "full" ? 64 : quality === "reduced" ? 32 : 16;

  const geometry = useMemo(
    () => new RingGeometry(1, 5, segments),
    [segments]
  );

  const material = useMemo(
    () =>
      new MeshStandardMaterial({
        color: 0x141414,
        metalness: 0.8,
        roughness: 0.3,
        side: DoubleSide,
      }),
    []
  );

  return (
    <group>
      {/* Main platform */}
      <mesh
        ref={meshRef}
        geometry={geometry}
        material={material}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        receiveShadow={quality === "full"}
      />

      {/* Center glow */}
      <mesh position={[0, 0.1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1, segments]} />
        <meshStandardMaterial
          color={0xd4a843}
          emissive={0xd4a843}
          emissiveIntensity={0.3}
          transparent
          opacity={0.6}
        />
      </mesh>

      {/* Edge ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[4.95, 5, segments]} />
        <meshStandardMaterial
          color={0x22d3ee}
          emissive={0x22d3ee}
          emissiveIntensity={0.2}
          transparent
          opacity={0.3}
        />
      </mesh>
    </group>
  );
}
