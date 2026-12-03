# Renderer Lifecycle

Reference: Blueprint Part 3.4

## Sequence

1. HTML intro shell paints. FluidType mounts lazily.
2. After FluidType's first frame, 3D code chunk loads at idle priority.
3. During intro, only bytes preloaded. KTX2 transcoding waits for world renderer (detectSupport needs renderer).
4. On Enter/Skip: capable devices create world canvas (loop off), compile shaders behind intro, then crossfade. Low-tier devices tear down FluidType first (plain loading state).
5. FluidType context released via WEBGL_lose_context before unmount, in its own event-loop turn.
6. Both canvases listen for context loss/restore. FluidType falls back to still poster. World rebuilds from cached bytes; falls back to Classic if restore timeout exceeded.

## Critical rules

- Two WebGL contexts must never coexist on low-tier devices.
- Context release must be in a separate microtask/macrotask from unmount.
- WebKit bug: contexts may stay in memory after release in tight loops.
- Context-loss restore timeout: measured in P0 device probe [U].
