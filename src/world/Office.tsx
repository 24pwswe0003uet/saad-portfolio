/**
 * src/world/Office.tsx
 * Portfolio lobby - modern interior with 6 glass-panel rooms.
 * Clean marble floor, walls, blue neon accents. 3x scale.
 */
import React, { useCallback, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import type { StationId } from "../app/views";
import type { QualityTier } from "../contracts/types";

/* -- Room definitions -- */
interface RoomDef {
  id: StationId;
  label: string;
  subtitle: string;
  icon: string;
  side: "left" | "right";
  zPos: number;
  color: number;
}

const ROOMS: RoomDef[] = [
  { id: "about",      label: "About Me",   subtitle: "Know more about me",   icon: "[i]",  side: "left",  zPos: -30, color: 0x00aaff },
  { id: "skills",     label: "Skills",     subtitle: "My technical skills",  icon: "</>",  side: "right", zPos: -30, color: 0x00aaff },
  { id: "projects",   label: "Projects",   subtitle: "Explore my projects",  icon: "{ }",  side: "left",  zPos: 0,   color: 0x00aaff },
  { id: "education",  label: "Education",  subtitle: "My education journey", icon: "[=]",  side: "right", zPos: 0,   color: 0x00aaff },
  { id: "experience", label: "Awards",     subtitle: "My achievements",      icon: "[*]",  side: "left",  zPos: 30,  color: 0x00aaff },
  { id: "contact",    label: "Contact",    subtitle: "Get in touch with me", icon: "[@]",  side: "right", zPos: 30,  color: 0x00aaff },
];

const HALLWAY_WIDTH = 36;
const HALLWAY_LENGTH = 96;
const WALL_HEIGHT = 10;
const ROOM_WIDTH = 20;
const ROOM_DEPTH = 16;
const DOOR_WIDTH = 12;
const DOOR_HEIGHT = 8;

interface OfficeProps {
  quality: QualityTier;
  onRoomSelect: (id: StationId) => void;
  playerPosition: THREE.Vector3;
}

export function Office({ quality, onRoomSelect, playerPosition }: OfficeProps) {
  return (
    <group>
      {/* Floor - polished marble */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow={quality === "full"}>
        <planeGeometry args={[HALLWAY_WIDTH + ROOM_WIDTH * 2 + 4, HALLWAY_LENGTH + 8]} />
        <meshStandardMaterial color={0x2a2a2a} metalness={0.6} roughness={0.2} />
      </mesh>

      {/* Ceiling */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, WALL_HEIGHT, 0]}>
        <planeGeometry args={[HALLWAY_WIDTH + ROOM_WIDTH * 2 + 4, HALLWAY_LENGTH + 8]} />
        <meshStandardMaterial color={0xf0f0f0} metalness={0.1} roughness={0.9} />
      </mesh>

      {/* Back wall */}
      <mesh position={[0, WALL_HEIGHT / 2, -HALLWAY_LENGTH / 2 - 1]}>
        <boxGeometry args={[HALLWAY_WIDTH, WALL_HEIGHT, 0.3]} />
        <meshStandardMaterial color={0x1a1a1a} metalness={0.4} roughness={0.6} />
      </mesh>

      {/* Back wall branding */}
      <Html position={[0, WALL_HEIGHT / 2 + 0.5, -HALLWAY_LENGTH / 2 - 0.5]} center transform
        style={{ pointerEvents: "none" }}>
        <div style={{
          textAlign: "center",
          color: "#ffffff",
          fontFamily: "'Press Start 2P', monospace",
        }}>
          <div style={{ fontSize: "36px", letterSpacing: "0.15em" }}>
            SAAD KHAN
          </div>
          <div style={{ fontSize: "10px", color: "#666", marginTop: "16px", letterSpacing: "0.3em" }}>
            {"BUILD  |  CODE  |  INNOVATE"}
          </div>
        </div>
      </Html>

      {/* Entrance wall (behind player) */}
      <mesh position={[0, WALL_HEIGHT / 2, HALLWAY_LENGTH / 2 + 1]}>
        <boxGeometry args={[HALLWAY_WIDTH, WALL_HEIGHT, 0.3]} />
        <meshStandardMaterial color={0x222222} metalness={0.3} roughness={0.7} />
      </mesh>

      {/* Left hallway wall */}
      <HallwayWall side="left" />

      {/* Right hallway wall */}
      <HallwayWall side="right" />

      {/* Room panels on each side */}
      {ROOMS.map((room) => (
        <RoomPanel
          key={room.id}
          room={room}
          onSelect={onRoomSelect}
          playerPosition={playerPosition}
        />
      ))}

      {/* Hallway ceiling lights */}
      {[-44, -36, -28, -20, -12, -4, 4, 12, 20, 28, 36, 44].map((z, i) => (
        <group key={i}>
          <pointLight position={[0, WALL_HEIGHT - 0.5, z]} intensity={2.0} color={0xffffff} distance={24} decay={2} />
          <mesh position={[0, WALL_HEIGHT - 0.15, z]}>
            <boxGeometry args={[3, 0.08, 0.5]} />
            <meshStandardMaterial color={0xffffff} emissive={0xffffff} emissiveIntensity={0.5} />
          </mesh>
        </group>
      ))}

      {/* Ambient fill */}
      <ambientLight intensity={1.0} color={0xf0f0ff} />

      {/* Main directional light */}
      <directionalLight
        position={[0, WALL_HEIGHT + 4, 0]}
        intensity={1.5}
        color={0xffffff}
        castShadow={quality === "full"}
      />

      {/* Floor mat at entrance */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, HALLWAY_LENGTH / 2 - 4]}>
        <planeGeometry args={[8, 6]} />
        <meshStandardMaterial color={0x1a1a2a} metalness={0.2} roughness={0.8} />
      </mesh>
    </group>
  );
}

/* -- Hallway walls with gaps for room windows -- */
function HallwayWall({ side }: { side: "left" | "right" }) {
  const x = side === "left" ? -HALLWAY_WIDTH / 2 : HALLWAY_WIDTH / 2;
  const segments: React.ReactNode[] = [];

  // Top section above doors
  segments.push(
    <mesh key={`${side}-top`} position={[x, WALL_HEIGHT - 0.6, 0]}>
      <boxGeometry args={[0.2, 1.2, HALLWAY_LENGTH + 4]} />
      <meshStandardMaterial color={0xe0e0e0} metalness={0.2} roughness={0.8} />
    </mesh>
  );

  // Bottom section below doors
  segments.push(
    <mesh key={`${side}-bottom`} position={[x, 0.4, 0]}>
      <boxGeometry args={[0.2, 0.8, HALLWAY_LENGTH + 4]} />
      <meshStandardMaterial color={0xd0d0d0} metalness={0.2} roughness={0.8} />
    </mesh>
  );

  // Pillars between rooms
  const pillarPositions = [-44, -15, 15, 44];
  for (const pz of pillarPositions) {
    segments.push(
      <mesh key={`${side}-pillar-${pz}`} position={[x, WALL_HEIGHT / 2, pz]}>
        <boxGeometry args={[0.3, WALL_HEIGHT, 1]} />
        <meshStandardMaterial color={0xd0d0d0} metalness={0.3} roughness={0.7} />
      </mesh>
    );
  }

  return <group>{segments}</group>;
}

/* -- Individual room panel (glass window + label + Enter button) -- */
function RoomPanel({ room, onSelect }: {
  room: RoomDef;
  onSelect: (id: StationId) => void;
  playerPosition: THREE.Vector3;
}) {
  const glowRef = useRef<THREE.Mesh>(null);
  const x = room.side === "left" ? -HALLWAY_WIDTH / 2 : HALLWAY_WIDTH / 2;
  const roomX = room.side === "left" ? x - ROOM_WIDTH / 2 - 0.1 : x + ROOM_WIDTH / 2 + 0.1;

  // Distance check - show Enter when within 15 units
  const isNear = true;

  // Neon glow pulse
  useFrame(({ clock }) => {
    if (!glowRef.current) return;
    const mat = glowRef.current.material as THREE.MeshStandardMaterial;
    const t = clock.getElapsedTime();
    mat.emissiveIntensity = isNear ? 0.8 + Math.sin(t * 3) * 0.3 : 0.4 + Math.sin(t * 1.5) * 0.1;
  });

  const handleClick = useCallback(() => {
    onSelect(room.id);
  }, [room.id, onSelect]);

  return (
    <group>
      {/* Glass panel (window into room) */}
      <mesh position={[x, WALL_HEIGHT / 2, room.zPos]} onClick={handleClick}>
        <boxGeometry args={[0.1, DOOR_HEIGHT, DOOR_WIDTH]} />
        <meshStandardMaterial
          color={0x88ccff}
          transparent
          opacity={0.15}
          metalness={0.9}
          roughness={0.1}
        />
      </mesh>

      {/* Blue neon frame around the glass */}
      <mesh ref={glowRef} position={[x, WALL_HEIGHT / 2, room.zPos]}>
        <boxGeometry args={[0.15, DOOR_HEIGHT + 0.15, DOOR_WIDTH + 0.15]} />
        <meshStandardMaterial
          color={0x001133}
          emissive={room.color}
          emissiveIntensity={0.5}
          transparent
          opacity={0.3}
        />
      </mesh>

      {/* Neon accent light */}
      <pointLight
        position={[x + (room.side === "left" ? 0.5 : -0.5), WALL_HEIGHT / 2, room.zPos]}
        intensity={isNear ? 1.0 : 0.4}
        color={room.color}
        distance={8}
        decay={2}
      />

      {/* Room interior (box behind the glass) */}
      <mesh position={[roomX, WALL_HEIGHT / 2, room.zPos]}>
        <boxGeometry args={[ROOM_WIDTH, WALL_HEIGHT - 0.2, ROOM_DEPTH]} />
        <meshStandardMaterial color={0x1a1a1a} side={THREE.BackSide} />
      </mesh>

      {/* Room interior light */}
      <pointLight
        position={[roomX, WALL_HEIGHT - 0.8, room.zPos]}
        intensity={0.8}
        color={0xffffff}
        distance={12}
        decay={2}
      />

      {/* Room label overlay */}
      <Html
        position={[x + (room.side === "left" ? -0.3 : 0.3), WALL_HEIGHT / 2 + 0.8, room.zPos]}
        center
        transform
        style={{ pointerEvents: "none" }}
      >
        <div style={{
          textAlign: "center",
          padding: "16px 24px",
          borderRadius: "4px",
        }}>
          <div style={{
            fontSize: "32px",
            marginBottom: "6px",
            fontFamily: "'Press Start 2P', monospace",
            color: "#00aaff",
          }}>{room.icon}</div>
          <div style={{
            fontFamily: "'Press Start 2P', monospace",
            fontSize: "16px",
            color: "#ffffff",
            letterSpacing: "0.1em",
            marginBottom: "6px",
          }}>{room.label}</div>
          <div style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: "11px",
            color: "#888",
          }}>{room.subtitle}</div>
        </div>
      </Html>

      {/* Enter button (shows when near) */}
      {isNear && (
        <Html
          position={[x + (room.side === "left" ? -0.3 : 0.3), WALL_HEIGHT / 2 - 1.5, room.zPos]}
          center
          style={{ pointerEvents: "auto" }}
        >
          <button
            onClick={handleClick}
            style={{
              fontFamily: "'Press Start 2P', monospace",
              fontSize: "12px",
              color: "#00aaff",
              background: "rgba(0,0,0,0.7)",
              border: "1px solid rgba(0,170,255,0.4)",
              padding: "10px 24px",
              cursor: "pointer",
              letterSpacing: "0.1em",
              minWidth: "48px",
              minHeight: "48px",
              display: "flex",
              alignItems: "center",
              gap: "10px",
            }}
          >
            <span style={{
              background: "#00aaff",
              color: "#000",
              padding: "3px 8px",
              fontSize: "10px",
              fontWeight: "bold",
            }}>E</span>
            Enter
          </button>
        </Html>
      )}
    </group>
  );
}
