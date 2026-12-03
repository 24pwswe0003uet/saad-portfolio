---
name: Viewport Layout
description: Rules for lvh, svh, safe areas, and the resize pipeline.
---
# Viewport Layout

## Viewport unit rules

| Use case | Unit | Reason |
|----------|------|--------|
| Canvas container height | lvh | Toolbar motion never triggers resize |
| Navigation/panels | svh + env(safe-area-inset-*) | Anchored to visible area |
| **Never** for renderer | dvh | Updates throttled, causes repeated resizes |

## Safe areas

Use `env(safe-area-inset-top)`, `env(safe-area-inset-bottom)`, etc. for:
- Bottom navigation bar
- Panel positioning
- Menu overlay

Set `viewport-fit=cover` in the viewport meta tag (already in index.html).

## Resize pipeline

1. Single `ResizeObserver` on the canvas container.
2. Feeds a viewport store.
3. Store updates coalesced per frame (requestAnimationFrame).
4. Renderer resizes only on actual dimension or orientation change.
5. Nothing blurs an input on resize.

## Breakpoints

Starting values (finalise in P1):
- Mobile: < 768px
- Tablet: 768px – 1024px
- Desktop: > 1024px
