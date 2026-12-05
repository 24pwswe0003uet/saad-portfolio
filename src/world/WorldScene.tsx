import { Suspense, useEffect, useMemo, useCallback } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { StationId } from "../app/views";
import type { QualityTier } from "../contracts/types";
import { STATION_POSITIONS } from "../contracts/types";
import { detectQualityTier } from "../lifecycle/QualityTier";
import { HubPlatform } from "./HubPlatform";
import { Station } from "./Station";

interface WorldSceneProps {
  quality: QualityTier;
  activeStation: StationId | null;
  onStationHover: (id: StationId | null) => void;
  onStationSelect: (id: StationId) => void;
  onReady: () => void;
  onQualityDetected: (tier: QualityTier) => void;
}

/** The Three.js scene rendered via React Three Fiber */
export function WorldScene({
  quality,
  activeStation,
  onStationHover,
  onStationSelect,
  onReady,
  onQualityDetected,
}: WorldSceneProps) {
  const qualityInfo = useMemo(() => detectQualityTier(), []);

  useEffect(() => {
    onQualityDetected(qualityInfo.tier);
  }, [qualityInfo.tier, onQualityDetected]);

  const handleCreated = useCallback(() => {
    onReady();
  }, [onReady]);

  if (qualityInfo.tier === "classic") {
    return null; // Classic view handles content ??? no canvas needed
  }

  return (
    <Canvas
      camera={{ position: [0, 2, 8], fov: 60, near: 0.1, far: 100 }}
      dpr={qualityInfo.pixelRatio}
      shadows={qualityInfo.shadows}
      gl={{ antialias: qualityInfo.antialias, alpha: false }}
      onCreated={handleCreated}
      style={{ background: "var(--color-surface)" }}
      role="img"
      aria-label="Interactive 3D portfolio environment. Use the menu or Classic View for full content access."
      tabIndex={-1}
    >
      <Suspense fallback={null}>
        <SceneContent
          quality={quality}
          activeStation={activeStation}
          onStationHover={onStationHover}
          onStationSelect={onStationSelect}
        />
      </Suspense>
    </Canvas>
  );
}

function SceneContent({
  quality,
  activeStation,
  onStationHover,
  onStationSelect,
}: {
  quality: QualityTier;
  activeStation: StationId | null;
  onStationHover: (id: StationId | null) => void;
  onStationSelect: (id: StationId) => void;
}) {
  return (
    <>
      {/* Lighting */}
      <ambientLight intensity={0.3} />
      <directionalLight
        position={[5, 8, 5]}
        intensity={0.8}
        castShadow={quality === "full"}
        shadow-mapSize={quality === "full" ? 1024 : 512}
      />
      <pointLight
        position={[0, 3, 0]}
        intensity={0.5}
        color={0xd4a843}
        distance={10}
        decay={2}
      />

      {/* Fog for depth */}
      <fog attach="fog" args={[0x0a0a0a, 10, 30]} />

      {/* Hub platform */}
      <HubPlatform quality={quality} />

      {/* Stations */}
      {(Object.entries(STATION_POSITIONS) as [StationId, [number, number, number]][]).map(
        ([id, position]) => (
          <Station
            key={id}
            id={id}
            position={position}
            quality={quality}
            isActive={activeStation === id}
            onHover={onStationHover}
            onSelect={onStationSelect}
          />
        )
      )}

      {/* Camera controls ??? basic orbit for P3, replaced with WASD in P4 */}
      <OrbitControls
        enableDamping
        dampingFactor={0.05}
        maxPolarAngle={Math.PI / 2.2}
        minDistance={3}
        maxDistance={15}
        target={[0, 0, 0]}
      />
    </>
  );
}
