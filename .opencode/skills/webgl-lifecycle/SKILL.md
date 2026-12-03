---
name: WebGL Lifecycle
description: Handoff, spaced teardown, context loss, quality tiers for the FluidType-to-world transition.
---
# WebGL Lifecycle

## Principle

Two WebGL contexts must never coexist on low-tier devices. The lifecycle manager enforces sequential handoff.

## Handoff sequence (capable devices)

1. FluidType is running (context A).
2. World canvas created with render loop OFF.
3. Shaders compiled, textures uploaded behind FluidType.
4. Crossfade transition.
5. FluidType context released (WEBGL_lose_context).
6. Release happens in a **separate event-loop turn** from unmount.
7. World render loop starts.

## Handoff sequence (low-tier devices)

1. FluidType context released first.
2. Plain loading state shown.
3. World canvas created and initialised.
4. World render loop starts.

## Context release rules

- Always use the `WEBGL_lose_context` extension.
- Call `loseContext()` before removing the canvas from the DOM.
- Wait one `requestAnimationFrame` or `setTimeout(0)` before unmount.
- WebKit bug: contexts may persist in memory in tight create/release loops. Never loop context creation in tests without delays.

## Context loss recovery

Both canvases listen for `webglcontextlost` and `webglcontextrestored`:
- FluidType: falls back to still poster.
- World: attempts rebuild from cached asset bytes.
- If restore does not arrive within timeout [U — measure in P0]: fall back to Classic view.

## Quality tier detection

| Signal | Tier |
|--------|------|
| No WebGL | Classic |
| WebGL but low GPU/memory indicators | Reduced |
| WebGL with adequate GPU | Full |

Detection runs once at startup. Manual override via UI toggle.

## Disposal

On teardown, explicitly dispose:
- Geometries, materials, textures
- Render targets
- The renderer itself
- Verify via renderer.info that counts return to zero.
