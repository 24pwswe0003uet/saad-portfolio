import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import type { StationId } from "../app/views";
import type { QualityTier, WorldIntent } from "../contracts/types";
import { STATION_POSITIONS } from "../contracts/types";
import { emitEvent, subscribeIntent } from "../input/actionBus";
import { detectQualityTier } from "../lifecycle/QualityTier";
import { CameraRig } from "./CameraRig";
import { HubPlatform } from "./HubPlatform";
import { Station } from "./Station";

/** Validate an intent from the action bus, rejecting malformed payloads. */
function readIntent(detail: unknown): WorldIntent | null {
  if (detail === null || typeof detail !== "object") return null;
  const candidate = detail as { type?: unknown };
  if (typeof candidate.type !== "string") return null;
  return detail as WorldIntent;
}

/** Runtime guard so a malformed bus payload cannot index STATION_POSITIONS. */
function isStationId(value: unknown): value is StationId {
  return (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(STATION_POSITIONS, value)
  );
}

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

  // Intent-bus wiring. Adapters emit intents; the world owns the camera
  // response. We subscribe via the shared action bus module (single source of
  // truth for channel names and payload typing) rather than duplicating the
  // window event contract here. The world still only depends on the intent/event
  // contract shape, not on adapter implementations.
  const [intentStation, setIntentStation] = useState<StationId | null>(null);
  useEffect(() => {
    return subscribeIntent((detail) => {
      const intent = readIntent(detail);
      if (!intent) return;
      if (intent.type === "goToStation" && isStationId(intent.stationId)) {
        setIntentStation(intent.stationId);
      }
    });
  }, []);

  // When the UI drives navigation through the activeStation prop, that prop is
  // authoritative and clears any pending bus intent.
  useEffect(() => {
    setIntentStation(null);
  }, [activeStation]);

  const destination = intentStation ?? activeStation;

  const handleArrived = useCallback((stationId: StationId) => {
    emitEvent({ type: "station:arrived", id: stationId });
  }, []);

  const handleTransitionEnd = useCallback(() => {
    emitEvent({ type: "camera:transitionEnd" });
  }, []);

  if (qualityInfo.tier === "classic") {
    return null; // Classic view renders all content without a canvas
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
          destination={destination}
          onStationHover={onStationHover}
          onStationSelect={onStationSelect}
          onArrived={handleArrived}
          onTransitionEnd={handleTransitionEnd}
        />
      </Suspense>
    </Canvas>
  );
}

function SceneContent({
  quality,
  activeStation,
  destination,
  onStationHover,
  onStationSelect,
  onArrived,
  onTransitionEnd,
}: {
  quality: QualityTier;
  activeStation: StationId | null;
  destination: StationId | null;
  onStationHover: (id: StationId | null) => void;
  onStationSelect: (id: StationId) => void;
  onArrived: (stationId: StationId) => void;
  onTransitionEnd: () => void;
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

      {/* Camera: orbit when idle, fly a bezier to the active station */}
      <CameraRig
        station={destination}
        onArrived={onArrived}
        onTransitionEnd={onTransitionEnd}
      />
    </>
  );
}
