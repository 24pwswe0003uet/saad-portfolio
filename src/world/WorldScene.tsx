import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import type { StationId } from "../app/views";
import type { QualityTier, WorldIntent } from "../contracts/types";
import { STATION_POSITIONS } from "../contracts/types";
import { emitEvent, subscribeIntent } from "../input/actionBus";
import { detectQualityTier } from "../lifecycle/QualityTier";
import { CameraRig } from "./CameraRig";
import { HubPlatform } from "./HubPlatform";
import { Station } from "./Station";

/* ── helpers ─────────────────────────────────────────────────── */

function readIntent(detail: unknown): WorldIntent | null {
  if (detail === null || typeof detail !== "object") return null;
  const candidate = detail as { type?: unknown };
  if (typeof candidate.type !== "string") return null;
  return detail as WorldIntent;
}

function isStationId(value: unknown): value is StationId {
  return (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(STATION_POSITIONS, value)
  );
}

/* ── props ───────────────────────────────────────────────────── */

interface WorldSceneProps {
  quality: QualityTier;
  activeStation: StationId | null;
  onStationHover: (id: StationId | null) => void;
  onStationSelect: (id: StationId) => void;
  onReady: () => void;
  onQualityDetected: (tier: QualityTier) => void;
}

/* ── WorldScene (outer) ──────────────────────────────────────── */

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
    return null;
  }

  return (
    <Canvas
      camera={{ position: [0, 1.7, 8], fov: 60, near: 0.1, far: 100 }}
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

/* ── Physics tuning ──────────────────────────────────────────── */

/** How fast velocity builds up — higher = snappier response */
const ACCEL = 32;
/** Top movement speed (units/sec) */
const MAX_SPEED = 12;
/**
 * Friction per second. Each frame, velocity is multiplied by FRICTION^dt.
 * 0.08 means after 1 second of coasting, velocity is 8% of its peak.
 * This gives a smooth ~0.3 s deceleration curve — no jitter, no ice-skating.
 */
const FRICTION = 0.08;
/** Beyond this radius, movement starts resisting */
const SOFT_RADIUS = 12;
/** Absolute maximum distance from origin — S key can pull back this far */
const HARD_RADIUS = 18;
/** Locked eye height */
const EYE_HEIGHT = 1.7;

/* ── Reusable vectors (allocated once, zero GC pressure) ───── */
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

/* ── SceneContent ────────────────────────────────────────────── */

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
  const keysRef = useRef<Set<string>>(new Set());
  const velXRef = useRef(0);
  const velZRef = useRef(0);
  const { camera } = useThree();

  /* ── Direct key tracking for continuous held-key reading ──── */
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
    const onBlur = () => {
      keysRef.current.clear();
      velXRef.current = 0;
      velZRef.current = 0;
    };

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

  const isSuspended = destination !== null || activeStation !== null;

  /* ── Per-frame physics ─────────────────────────────────────── */
  useFrame((_state, rawDelta) => {
    if (isSuspended) {
      velXRef.current = 0;
      velZRef.current = 0;
      return;
    }

    // Clamp delta — prevents teleporting after alt-tab
    const dt = Math.min(rawDelta, 0.1);

    const keys = keysRef.current;

    /* 1. Read input from held keys */
    let inputX = 0;
    let inputZ = 0;
    if (keys.has("KeyW") || keys.has("ArrowUp")) inputZ = -1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) inputZ = 1;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) inputX = -1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) inputX = 1;

    // Normalize diagonal
    const inputLen = Math.sqrt(inputX * inputX + inputZ * inputZ);
    if (inputLen > 1) {
      inputX /= inputLen;
      inputZ /= inputLen;
    }

    const hasInput = inputLen > 0;

    /* 2. Camera forward/right projected onto XZ ground plane */
    camera.getWorldDirection(_fwd);
    _fwd.y = 0;
    _fwd.normalize();
    _right.crossVectors(_fwd, _up).normalize();

    /* 3. Accelerate or decelerate */
    if (hasInput) {
      // Convert heading-relative input to world-space direction
      const worldX = _right.x * inputX + _fwd.x * (-inputZ);
      const worldZ = _right.z * inputX + _fwd.z * (-inputZ);

      // Accelerate
      velXRef.current += worldX * ACCEL * dt;
      velZRef.current += worldZ * ACCEL * dt;

      // Clamp to max speed
      const speed = Math.sqrt(
        velXRef.current * velXRef.current +
        velZRef.current * velZRef.current,
      );
      if (speed > MAX_SPEED) {
        const scale = MAX_SPEED / speed;
        velXRef.current *= scale;
        velZRef.current *= scale;
      }
    } else {
      // No input → exponential friction (frame-rate independent)
      const dampFactor = Math.pow(FRICTION, dt);
      velXRef.current *= dampFactor;
      velZRef.current *= dampFactor;

      // Kill micro-drift
      const residual = Math.abs(velXRef.current) + Math.abs(velZRef.current);
      if (residual < 0.01) {
        velXRef.current = 0;
        velZRef.current = 0;
        return;
      }
    }

    /* 4. Integrate position */
    let newX = camera.position.x + velXRef.current * dt;
    let newZ = camera.position.z + velZRef.current * dt;

    /* 5. Soft boundary — progressive resistance */
    const dist = Math.sqrt(newX * newX + newZ * newZ);
    if (dist > SOFT_RADIUS && dist > 0) {
      // How far into the boundary zone (0 at soft edge, 1 at hard edge)
      const t = Math.min((dist - SOFT_RADIUS) / (HARD_RADIUS - SOFT_RADIUS), 1);

      // Check if velocity is pointing outward
      const nx = newX / dist;
      const nz = newZ / dist;
      const outward = velXRef.current * nx + velZRef.current * nz;

      if (outward > 0) {
        // Reduce only the outward component — lateral movement stays free
        const reduction = outward * t * 0.85;
        velXRef.current -= nx * reduction;
        velZRef.current -= nz * reduction;

        // Recompute position with dampened velocity
        newX = camera.position.x + velXRef.current * dt;
        newZ = camera.position.z + velZRef.current * dt;
      }
    }

    // Hard clamp — never exceed hard radius
    const clampDist = Math.sqrt(newX * newX + newZ * newZ);
    if (clampDist > HARD_RADIUS) {
      const s = HARD_RADIUS / clampDist;
      newX *= s;
      newZ *= s;
      // Kill outward velocity component
      const nx = newX / HARD_RADIUS;
      const nz = newZ / HARD_RADIUS;
      const outward = velXRef.current * nx + velZRef.current * nz;
      if (outward > 0) {
        velXRef.current -= nx * outward;
        velZRef.current -= nz * outward;
      }
    }

    /* 6. Apply */
    camera.position.x = newX;
    camera.position.z = newZ;
    camera.position.y = EYE_HEIGHT;
  });

  /* ── Scene graph ───────────────────────────────────────────── */
  return (
    <>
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
      <fog attach="fog" args={[0x0a0a0a, 10, 30]} />
      <HubPlatform quality={quality} />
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
        ),
      )}
      <CameraRig
        station={destination}
        onArrived={onArrived}
        onTransitionEnd={onTransitionEnd}
      />
    </>
  );
}
