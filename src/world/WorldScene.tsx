/**
 * src/world/WorldScene.tsx
 * Software House interior Ã¢â‚¬â€ modern lobby with 6 rooms.
 * Third-person character walks through the hallway.
 */
import { Suspense, useCallback, useEffect, useRef, useMemo } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import type { QualityTier } from "../contracts/types";
import type { StationId } from "../app/views";
import { detectQualityTier } from "../lifecycle/QualityTier";
import { Character } from "./Character";
import { Office } from "./Office";
import { ThirdPersonCamera } from "./ThirdPersonCamera";

/* Ã¢â€â‚¬Ã¢â€â‚¬ Props Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ */
interface WorldSceneProps {
  quality: QualityTier;
  activeStation: StationId | null;
  onStationSelect: (id: StationId) => void;
  onReady: () => void;
  onQualityDetected: (tier: QualityTier) => void;
}

export function WorldScene({
  quality,
  activeStation,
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
    return null;
  }

  return (
    <Canvas
      camera={{ position: [0, 3, 14], fov: 55, near: 0.1, far: 100 }}
      dpr={qualityInfo.pixelRatio}
      shadows={qualityInfo.shadows}
      gl={{ antialias: qualityInfo.antialias, alpha: false }}
      onCreated={handleCreated}
      style={{ background: "#1a1a1a" }}
      role="img"
      aria-label="Interactive 3D software house portfolio. Use WASD to explore rooms."
      tabIndex={-1}
    >
      <Suspense fallback={null}>
        <SceneContent
          quality={quality}
          activeStation={activeStation}
          onStationSelect={onStationSelect}
        />
      </Suspense>
    </Canvas>
  );
}

/* Ã¢â€â‚¬Ã¢â€â‚¬ SceneContent Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ */

function SceneContent({
  quality,
  activeStation,
  onStationSelect,
}: {
  quality: QualityTier;
  activeStation: StationId | null;
  onStationSelect: (id: StationId) => void;
}) {
  const keysRef = useRef<Set<string>>(new Set());
  const charPositionRef = useRef(new THREE.Vector3(0, 0, 40));

  /* Ã¢â€â‚¬Ã¢â€â‚¬ Key tracking Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ */
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      keysRef.current.add(e.code);
    };
    const onUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };
    const onBlur = () => keysRef.current.clear();

    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onBlur);

    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onBlur);
    };
  }, []);

  const isSuspended = activeStation !== null;

  return (
    <>
      {/* The office interior Ã¢â‚¬â€ hallway, rooms, lights, everything */}
      <Office
        quality={quality}
        onRoomSelect={onStationSelect}
        playerPosition={charPositionRef.current}
      />

      {/* Player character */}
      <Character
        quality={quality}
        keysRef={keysRef}
        isSuspended={isSuspended}
        positionRef={charPositionRef}
      />

      {/* Third-person camera Ã¢â‚¬â€ tighter for indoor */}
      <ThirdPersonCamera
        targetRef={charPositionRef}
        offset={[0, 4, 8]}
        smoothing={0.08}
      />
    </>
  );
}

