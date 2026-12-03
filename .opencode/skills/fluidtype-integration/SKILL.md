---
name: FluidType Integration
description: Guard rails for integrating the FluidType component: ambient mode, context release, loss handling.
---
# FluidType Integration

## Component contract

FluidType is a WebGL2 canvas component used as the landing screen.

## Modes

- **Ambient:** Plays continuously until user action. No interaction required.
- **Active:** Responds to Enter / Skip.

## Lifecycle rules

1. Mount lazily (dynamic import at idle priority).
2. After first frame, begin preloading 3D code chunk.
3. On Enter/Skip, signal the lifecycle manager.
4. Release the WebGL context explicitly via `WEBGL_lose_context` extension.
5. Release MUST happen in a separate event-loop turn from React unmount.
6. On capable devices: world canvas created before FluidType tears down (crossfade).
7. On low-tier devices: FluidType tears down first, loading state shown, then world mounts.

## Context loss handling

- Listen for `webglcontextlost` event.
- On loss: replace canvas with a still poster (CSS background or static image).
- Do not attempt to restore FluidType context — let the lifecycle manager proceed.

## Skip behaviour

- Skip button visible immediately, not after a delay.
- Skip goes to the 3D world (or Classic view if WebGL unavailable).
- Classic view link also visible on the landing screen.

## Reduced motion

- If `prefers-reduced-motion: reduce`, show static state immediately.
- Skip/Enter and Classic view links still visible.
