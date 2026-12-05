import { useState, useCallback } from "react";
import type { StationId } from "../app/views";
import type { QualityTier, WorldState } from "../contracts/types";
import { STATION_POSITIONS } from "../contracts/types";

const HUB_CENTER: [number, number, number] = [0, 2, 8];

/** Hook for world navigation state */
export function useWorldState() {
  const [state, setState] = useState<WorldState>({
    activeStation: null,
    cameraTarget: HUB_CENTER,
    quality: "full",
    isTransitioning: false,
    isReady: false,
  });

  const goToStation = useCallback((stationId: StationId) => {
    const target = STATION_POSITIONS[stationId];
    // Camera looks at station from slightly elevated offset
    const cameraPos: [number, number, number] = [
      target[0] * 0.5,
      target[1] + 2,
      target[2] * 0.5 + 3,
    ];
    setState((prev) => ({
      ...prev,
      activeStation: stationId,
      cameraTarget: cameraPos,
      isTransitioning: true,
    }));
  }, []);

  const returnToHub = useCallback(() => {
    setState((prev) => ({
      ...prev,
      activeStation: null,
      cameraTarget: HUB_CENTER,
      isTransitioning: true,
    }));
  }, []);

  const setQuality = useCallback((quality: QualityTier) => {
    setState((prev) => ({ ...prev, quality }));
  }, []);

  const setReady = useCallback(() => {
    setState((prev) => ({ ...prev, isReady: true }));
  }, []);

  const setTransitionEnd = useCallback(() => {
    setState((prev) => ({ ...prev, isTransitioning: false }));
  }, []);

  return {
    state,
    goToStation,
    returnToHub,
    setQuality,
    setReady,
    setTransitionEnd,
  };
}
