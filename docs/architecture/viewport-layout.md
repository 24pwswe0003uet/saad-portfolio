# Viewport and Layout

Reference: Blueprint Part 3.5

## Rules

- Canvas container sized in `lvh` (toolbar motion never resizes it).
- Navigation and panels anchor to `svh` + `env(safe-area-inset-*)`.
- `dvh` is NOT used for renderer sizing (throttled updates cause repeated resizes).
- One ResizeObserver feeds a single viewport store, coalesced per frame.
- Renderer resizes only on real size or orientation change.
- Nothing blurs an input on resize.

## Breakpoints

Defined in P1 by design-lead. Starting values:
- Mobile: < 768px
- Tablet: 768px–1024px
- Desktop: > 1024px
