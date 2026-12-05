import type { StationId } from "../app/views";

/** Quality tiers for rendering */
export type QualityTier = "full" | "reduced" | "classic";

/** 2D vector for movement/look intents (no Three.js dependency). */
export type Vec2 = [number, number];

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
  | { type: "moveIntent"; direction: Vec2 }
  | { type: "lookIntent"; dx: number; dy: number }
  | { type: "scrollProgress"; progress: number }
  | { type: "goToStation"; stationId: StationId }
  | { type: "focusTarget"; id: StationId | null }
  | { type: "activate"; id: StationId }
  | { type: "openPanel"; id: StationId }
  | { type: "closePanel" }
  | { type: "back" }
  | { type: "toggleMenu" }
  | { type: "showControls" }
  | { type: "setView"; view: "world" | "classic" };

/** Events emitted by the world */
export type WorldEvent =
  | { type: "hotspot:hover"; id: StationId }
  | { type: "hotspot:select"; id: StationId }
  | { type: "station:arrived"; id: StationId }
  | { type: "camera:transitionEnd" }
  | { type: "quality:changed"; tier: QualityTier }
  | { type: "world:ready" }
  | { type: "world:error"; error: string };

/** Station layout in the hub */
export const STATION_POSITIONS: Record<StationId, [number, number, number]> = {
  about: [0, 0.5, -5],     // North
  skills: [5, 0.5, 0],     // East
  projects: [0, 0.5, 5],   // South
  contact: [-5, 0.5, 0],   // West
  education: [14, 1, 0],
  experience: [-14, 1, 6],
};

export const STATION_LABELS: Record<StationId, string> = {
  about: "PROFILE CORE",
  skills: "SKILL ARRAY",
  projects: "PROJECT VAULT",
  contact: "SIGNAL RELAY",
  education: "EDUCATION",
  experience: "AWARDS",
};
