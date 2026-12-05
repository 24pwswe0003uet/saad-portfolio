import type { StationId } from "../app/views";

/** Quality tiers for rendering */
export type QualityTier = "full" | "reduced" | "classic";

/** Hotspot registration entry */
export interface Hotspot {
  id: StationId;
  label: string;
  position: [number, number, number];
}

/** World state managed by the navigation layer */
export interface WorldState {
  activeStation: StationId | null;
  cameraTarget: [number, number, number];
  quality: QualityTier;
  isTransitioning: boolean;
  isReady: boolean;
}

/** Intents emitted by input adapters (P4) */
export type WorldIntent =
  | { type: "goToStation"; stationId: StationId }
  | { type: "focusTarget"; id: StationId | null }
  | { type: "activate"; id: StationId }
  | { type: "closePanel" }
  | { type: "back" };

/** Events emitted by the world */
export type WorldEvent =
  | { type: "hotspot:hover"; id: StationId }
  | { type: "hotspot:select"; id: StationId }
  | { type: "station:arrived"; id: StationId }
  | { type: "world:ready" }
  | { type: "world:error"; error: string }
  | { type: "quality:changed"; tier: QualityTier };

/** Station layout in the hub */
export const STATION_POSITIONS: Record<StationId, [number, number, number]> = {
  about: [0, 0.5, -5],     // North
  skills: [5, 0.5, 0],     // East
  projects: [0, 0.5, 5],   // South
  contact: [-5, 0.5, 0],   // West
};

export const STATION_LABELS: Record<StationId, string> = {
  about: "PROFILE CORE",
  skills: "SKILL ARRAY",
  projects: "PROJECT VAULT",
  contact: "SIGNAL RELAY",
};
