# Input Mapping

Reference: Blueprint Part 3.3

## Desktop

| Input | Action |
|-------|--------|
| WASD / Arrows | moveIntent relative to camera heading |
| Mouse move | lookIntent (hover highlights hotspots) |
| Click / E / Enter | activate focused hotspot |
| Esc | closePanel or back |
| M | toggleMenu |
| ? | showControls |

- Keys read by `event.code` (layout-independent).
- Key state clears on blur and visibilitychange.
- Movement suspended while panel open or field focused.
- Acceleration and damping on movement.

## Mobile

| Input | Action |
|-------|--------|
| Vertical scroll | scrollProgress along guided path |
| Tap object/label | activate |
| Swipe in panel | Switch project cards |
| Bottom nav button | goToStation |
| Horizontal drag | lookIntent (best-effort) |

- Canvas uses `touch-action: pan-y` (browser owns vertical scroll).
- No preventDefault on scroll paths.
- Touch listeners are passive.
- Tap threshold: ~10px movement, ~300ms release.
- Gesture state resets on pointerup, pointercancel, blur, visibilitychange, watchdog timer.
