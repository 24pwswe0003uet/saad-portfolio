import type { QualityTier } from "../contracts/types";

interface QualityInfo {
  tier: QualityTier;
  pixelRatio: number;
  shadows: boolean;
  antialias: boolean;
  reason: string;
}

/** Detect rendering quality tier based on device capabilities */
export function detectQualityTier(): QualityInfo {
  // Check for reduced motion preference
  if (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return {
      tier: "reduced",
      pixelRatio: 1,
      shadows: false,
      antialias: false,
      reason: "prefers-reduced-motion",
    };
  }

  // Check WebGL support
  const canvas = document.createElement("canvas");
  const gl =
    canvas.getContext("webgl2") || canvas.getContext("webgl");

  if (!gl) {
    return {
      tier: "classic",
      pixelRatio: 1,
      shadows: false,
      antialias: false,
      reason: "no-webgl",
    };
  }

  // Check GPU capabilities
  const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
  const renderer = debugInfo
    ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)
    : "unknown";

  // Mobile detection (rough heuristic)
  const isMobile =
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (window.innerWidth < 768 && "ontouchstart" in window);

  // Max texture size as a capability signal
  const maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);

  // Clean up test canvas
  const loseContext = gl.getExtension("WEBGL_lose_context");
  if (loseContext) loseContext.loseContext();

  if (isMobile || maxTextureSize < 8192) {
    return {
      tier: "reduced",
      pixelRatio: Math.min(window.devicePixelRatio, 1.5),
      shadows: false,
      antialias: false,
      reason: `mobile or limited GPU: ${renderer}`,
    };
  }

  return {
    tier: "full",
    pixelRatio: Math.min(window.devicePixelRatio, 2),
    shadows: true,
    antialias: true,
    reason: `desktop GPU: ${renderer}`,
  };
}
