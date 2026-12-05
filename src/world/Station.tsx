import { useRef, useState } from "react";
import { type Mesh } from "three";
import { Html } from "@react-three/drei";
import type { StationId } from "../app/views";
import { STATIONS } from "../app/views";
import { STATION_LABELS } from "../contracts/types";
import type { QualityTier } from "../contracts/types";

interface StationProps {
  id: StationId;
  position: [number, number, number];
  quality: QualityTier;
  isActive: boolean;
  onHover: (id: StationId | null) => void;
  onSelect: (id: StationId) => void;
}

const STATION_COLORS: Record<StationId, number> = {
  about: 0x0a45ff,
  skills: 0x22d3ee,
  projects: 0xd4a843,
  contact: 0x0a45ff,
};

/** Individual station in the Orbital Hub */
export function Station({
  id,
  position,
  quality,
  isActive,
  onHover,
  onSelect,
}: StationProps) {
  const meshRef = useRef<Mesh>(null);
  const [hovered, setHovered] = useState(false);

  const color = STATION_COLORS[id];
  const station = STATIONS.find((s) => s.id === id);
  const segments = quality === "full" ? 32 : 16;

  return (
    <group position={position}>
      {/* Station platform */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]}>
        <circleGeometry args={[1.5, segments]} />
        <meshStandardMaterial
          color={0x141414}
          metalness={0.8}
          roughness={0.3}
        />
      </mesh>

      {/* Station object */}
      <mesh
        ref={meshRef}
        onPointerOver={() => {
          setHovered(true);
          onHover(id);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHovered(false);
          onHover(null);
          document.body.style.cursor = "default";
        }}
        onClick={() => onSelect(id)}
        scale={hovered || isActive ? 1.1 : 1}
      >
        <octahedronGeometry args={[0.6, quality === "full" ? 2 : 1]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={hovered || isActive ? 0.6 : 0.2}
          metalness={0.6}
          roughness={0.2}
          transparent
          opacity={0.9}
        />
      </mesh>

      {/* Light bridge connection line to hub center */}
      <LightBridge from={[0, -0.4, 0]} to={[-position[0], -0.4, -position[2]]} color={color} />

      {/* Floating HTML label */}
      <Html
        position={[0, 1.5, 0]}
        center
        style={{
          pointerEvents: "none",
          whiteSpace: "nowrap",
          opacity: hovered || isActive ? 1 : 0.5,
          transition: "opacity 150ms",
        }}
      >
        <div
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "10px",
            letterSpacing: "var(--font-mono-letter-spacing)",
            color: "var(--color-text-muted)",
            textAlign: "center",
          }}
        >
          <div>{station?.number} / {station?.label}</div>
          <div
            style={{
              fontSize: "8px",
              color: "var(--color-text-muted)",
              opacity: hovered ? 1 : 0,
              transition: "opacity 150ms",
            }}
          >
            {STATION_LABELS[id]}
          </div>
        </div>
      </Html>
    </group>
  );
}

/** Thin light bridge connecting station to hub */
/** Thin light bridge connecting station to hub */
function LightBridge({
  from,
  to,
  color,
}: {
  from: [number, number, number];
  to: [number, number, number];
  color: number;
}) {
  return (
    <group>
      <mesh position={[(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2]}>
        <boxGeometry args={[
          Math.abs(to[0] - from[0]) || 0.02,
          0.02,
          Math.abs(to[2] - from[2]) || 0.02,
        ]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.2}
          transparent
          opacity={0.3}
        />
      </mesh>
    </group>
  );
}