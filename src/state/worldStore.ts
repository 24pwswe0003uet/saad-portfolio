import { useState, useCallback } from "react";
import type { StationId } from "../app/views";
import type { QualityTier, WorldState } from "../contracts/types";

/**
 * The store intentionally omits `cameraTarget`. The camera pose is owned by the
 * world renderer (CameraRig), not by UI-facing navigation state, so keeping a
 * "target" here would be a dead field.
 */
type WorldStoreState = Omit<WorldState, "cameraTarget">;

/** Hook for world navigation state */
export function useWorldState() {
  const [state, setState] = useState<WorldStoreState>({
    activeStation: null,
    quality: "full",
    isTransitioning: false,
    isReady: false,
  });

  const goToStation = useCallback((stationId: StationId) => {
    setState((prev) => ({
      ...prev,
      activeStation: stationId,
      isTransitioning: true,
    }));
  }, []);

  const returnToHub = useCallback(() => {
    setState((prev) => ({
      ...prev,
      activeStation: null,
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
