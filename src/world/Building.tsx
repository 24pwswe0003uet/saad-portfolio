/**
 * src/world/Building.tsx
 * Loads real GLB models for each portfolio destination.
 * Uses voxel horror assets (CC0) + abandoned house.
 */
import { useCallback, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useGLTF, Html, Clone } from "@react-three/drei";
import type { QualityTier } from "../contracts/types";
import type { StationId } from "../app/views";

export interface BuildingConfig {
  id: StationId;
  label: string;
  position: [number, number, number];
  rotation?: number;
  color: number;
  models: { path: string; offset: [number, number, number]; scale?: number; rotY?: number }[];
  props?: { path: string; offset: [number, number, number]; scale?: number; rotY?: number }[];
}

interface BuildingProps {
  config: BuildingConfig;
  quality: QualityTier;
  onInteract: (id: StationId) => void;
  playerDistance: number;
}

const INTERACT_DISTANCE = 6;

function GlbModel({ path, offset, scale = 1, rotY = 0 }: {
  path: string; offset: [number, number, number]; scale?: number; rotY?: number;
}) {
  const { scene } = useGLTF(path);
  return (
    <Clone
      object={scene}
      position={offset}
      scale={[scale, scale, scale]}
      rotation={[0, rotY, 0]}
    />
  );
}

export function Building({ config, quality, onInteract, playerDistance }: BuildingProps) {
  const { id, label, position, rotation = 0, color, models, props = [] } = config;
  const runeRef = useRef<THREE.Mesh>(null);
  const canInteract = playerDistance < INTERACT_DISTANCE;

  useFrame(({ clock }) => {
    if (!runeRef.current) return;
    const mat = runeRef.current.material as THREE.MeshStandardMaterial;
    const t = clock.getElapsedTime();
    mat.emissiveIntensity = canInteract
      ? 1.5 + Math.sin(t * 3) * 0.5
      : 0.5 + Math.sin(t * 1.2) * 0.2;
  });

  const handleClick = useCallback(() => {
    if (canInteract) onInteract(id);
  }, [canInteract, id, onInteract]);

  return (
    <group position={position} rotation={[0, rotation, 0]}>
      {models.map((m, i) => (
        <GlbModel key={i} {...m} />
      ))}
      {props.map((p, i) => (
        <GlbModel key={`p${i}`} {...p} />
      ))}

      {/* Glowing rune — clickable */}
      <mesh ref={runeRef} position={[0, 2, 2]} onClick={handleClick}>
        <octahedronGeometry args={[0.3, 0]} />
        <meshStandardMaterial
          color={0x0a0400}
          emissive={color}
          emissiveIntensity={0.8}
          metalness={0.5}
          roughness={0.3}
        />
      </mesh>

      {quality !== "classic" && (
        <pointLight
          position={[0, 2, 2]}
          intensity={canInteract ? 0.6 : 0.25}
          color={color}
          distance={5}
          decay={2}
        />
      )}

      <Html position={[0, 5, 0]} center distanceFactor={15}
        style={{ pointerEvents: "none", userSelect: "none" }}>
        <div style={{
          fontFamily: "'Press Start 2P', monospace",
          fontSize: "10px", color: "#dcecf5",
          letterSpacing: "0.2em", textTransform: "uppercase",
          whiteSpace: "nowrap", opacity: 0.7,
        }}>{label}</div>
      </Html>

      {canInteract && (
        <Html position={[0, 1, 3]} center style={{ pointerEvents: "auto" }}>
          <button onClick={handleClick} style={{
            fontFamily: "'Press Start 2P', monospace",
            fontSize: "11px", color: "#dcecf5",
            background: "rgba(5,2,2,0.85)",
            border: "1px solid rgba(220,236,245,0.3)",
            padding: "10px 24px", cursor: "pointer",
            letterSpacing: "0.15em", textTransform: "uppercase",
            minWidth: "44px", minHeight: "44px",
          }}>{"[ INTERACT ]"}</button>
        </Html>
      )}
    </group>
  );
}
